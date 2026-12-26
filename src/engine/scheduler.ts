import type {
  AppState,
  DayStatus,
  MonthlyRoster,
  RosterEntry,
} from '../types/roster';
import { rosterEntryKey } from '../types/roster';
import {
  getDayOfWeek,
  getDaysInMonth,
  getHolidayMap,
  getMonthWeeks,
  getRequiredStaffForDay,
  isDateInRange,
  isProcessOperatingDay,
} from './calendar';

interface GenerateOptions {
  preserveManual?: boolean;
  existingRoster?: MonthlyRoster;
}

/**
 * Deterministic constraint-aware monthly roster generator.
 *
 * Priority order (Hard constraints > Preferences > Fairness):
 * 1. Lock approved leaves (PLANNED_LEAVE, COMP_OFF, SICK_LEAVE).
 * 2. Preserve manual overrides (if preserveManual is true).
 * 3. On public holidays, grant PUBLIC_HOLIDAY ONLY when NONE of the employee's
 *    assigned brand-processes require coverage on that date.
 * 4. For each week, assign weekly offs per employee:
 *    - Prefer days that cause ZERO coverage violations across all assigned brands/processes.
 *    - Among safe days, prefer the employee's fixed/preferred weekly-off day.
 *    - Stagger weekly offs for employees sharing a brand/process.
 *    - If NO day is completely violation-free (e.g. a 365-day single-resource brand),
 *      still assign a weekly off on the lowest-impact day so labor fairness is visible,
 *      and let the validator clearly flag the conflict for the operations manager.
 */
export function generateMonthlyRoster(
  state: AppState,
  month: string,
  options: GenerateOptions = {}
): MonthlyRoster {
  const days = getDaysInMonth(month);
  const weeks = getMonthWeeks(days);
  const holidayMap = getHolidayMap(state.holidays);
  const brandMap = new Map(state.brands.map((b) => [b.id, b]));

  // Pre-index allocations by employee and by brand+process
  const allocsByEmp = new Map<string, Array<{ brandId: string; processId: string }>>();
  const empsByBrandProcess = new Map<string, string[]>();

  for (const a of state.allocations) {
    if (!allocsByEmp.has(a.employeeId)) allocsByEmp.set(a.employeeId, []);
    allocsByEmp.get(a.employeeId)!.push({ brandId: a.brandId, processId: a.processId });

    const bpKey = `${a.brandId}__${a.processId}`;
    if (!empsByBrandProcess.has(bpKey)) empsByBrandProcess.set(bpKey, []);
    const list = empsByBrandProcess.get(bpKey)!;
    if (!list.includes(a.employeeId)) list.push(a.employeeId);
  }

  const ruleMap = new Map(
    state.brandProcessRules.map((r) => [`${r.brandId}__${r.processId}`, r])
  );

  // Initialize everyone to WORK
  const entries: Record<string, RosterEntry> = {};
  for (const emp of state.employees) {
    for (const date of days) {
      entries[rosterEntryKey(emp.id, date)] = {
        employeeId: emp.id,
        date,
        status: 'WORK',
        source: 'AUTO',
      };
    }
  }

  // Step 1: Lock approved leaves
  const approvedLeaves = state.leaves.filter((l) => l.status === 'APPROVED');
  for (const emp of state.employees) {
    const empLeaves = approvedLeaves.filter((l) => l.employeeId === emp.id);
    for (const date of days) {
      const match = empLeaves.find((l) => isDateInRange(date, l.startDate, l.endDate));
      if (match) {
        entries[rosterEntryKey(emp.id, date)] = {
          employeeId: emp.id,
          date,
          status: match.type,
          source: 'LEAVE',
          note: match.reason,
        };
      }
    }
  }

  // Step 2: Preserve manual overrides if requested
  if (options.preserveManual && options.existingRoster) {
    for (const [key, entry] of Object.entries(options.existingRoster.entries)) {
      if (entry.source === 'MANUAL' && entries[key] && entries[key].source !== 'LEAVE') {
        entries[key] = { ...entry };
      }
    }
  }

  // Step 3: Assign PUBLIC_HOLIDAY when none of the employee's assigned processes operate on that holiday
  for (const emp of state.employees) {
    const empAllocs = allocsByEmp.get(emp.id) || [];
    for (const date of days) {
      const key = rosterEntryKey(emp.id, date);
      if (entries[key].source === 'LEAVE' || entries[key].source === 'MANUAL') continue;
      if (!holidayMap.has(date)) continue;

      const mustWorkOnHoliday = empAllocs.some((a) => {
        const rule = ruleMap.get(`${a.brandId}__${a.processId}`);
        const brand = brandMap.get(a.brandId);
        return isProcessOperatingDay(rule, brand, date, holidayMap);
      });

      if (!mustWorkOnHoliday) {
        entries[key] = {
          employeeId: emp.id,
          date,
          status: 'PUBLIC_HOLIDAY',
          source: 'HOLIDAY',
          note: holidayMap.get(date)?.name,
        };
      }
    }
  }

  // Helper: evaluate the coverage cost of making `empId` OFF on `date`
  const evaluateOffCost = (empId: string, date: string, empIdx: number, weekIdx: number): number => {
    const emp = state.employees[empIdx];
    const dow = getDayOfWeek(date);
    const empAllocs = allocsByEmp.get(empId) || [];
    let hardViolations = 0;

    for (const a of empAllocs) {
      const rule = ruleMap.get(`${a.brandId}__${a.processId}`);
      const brand = brandMap.get(a.brandId);
      if (!rule || !isProcessOperatingDay(rule, brand, date, holidayMap)) continue;

      const required = getRequiredStaffForDay(rule, date);
      const team = empsByBrandProcess.get(`${a.brandId}__${a.processId}`) || [];
      const remainingWorking = team.filter((id) => {
        if (id === empId) return false;
        return entries[rosterEntryKey(id, date)]?.status === 'WORK';
      }).length;

      if (remainingWorking < required) {
        hardViolations += remainingWorking === 0 ? 1000 : 600;
      }
    }

    // Preference & fairness score (lower cost is better)
    let prefPenalty = 0;
    const isFixedPreferred =
      emp.weeklyOffPattern === 'FIXED' && emp.fixedWeeklyOffDays.includes(dow);
    const isPreferred = emp.preferredWeeklyOffDays.includes(dow);

    if (isFixedPreferred) {
      prefPenalty -= 50;
    } else if (isPreferred) {
      prefPenalty -= 30;
    } else {
      prefPenalty += 10;
    }

    // Avoid Saturday/Friday crowding if rotating and no preference
    if (emp.weeklyOffPattern === 'ROTATING') {
      const targetDow = (empIdx + weekIdx) % 7;
      if (dow === targetDow && !isPreferred) {
        prefPenalty -= 15;
      }
    }

    // Avoid giving weekly off right next to a public holiday if another day is free
    const isHoliday = holidayMap.has(date);
    if (isHoliday) prefPenalty += 500;

    // Avoid making a pod lead off when too many people in their pod are off
    if (emp.role === 'POD_LEAD') {
      const podOffCount = state.employees.filter(
        (e) =>
          e.podId === emp.podId &&
          e.id !== emp.id &&
          entries[rosterEntryKey(e.id, date)]?.status !== 'WORK'
      ).length;
      prefPenalty += podOffCount * 4;
    }

    return hardViolations + prefPenalty;
  };

  // Step 4: Assign weekly offs week by week
  // Process multi-employee brand staff first so they stagger cleanly, then single-resource staff
  const orderedIndices = state.employees
    .map((emp, idx) => ({ emp, idx }))
    .sort((a, b) => {
      const aAllocs = allocsByEmp.get(a.emp.id) || [];
      const bAllocs = allocsByEmp.get(b.emp.id) || [];
      const aShared = aAllocs.some(
        (al) => (empsByBrandProcess.get(`${al.brandId}__${al.processId}`)?.length || 0) > 1
      );
      const bShared = bAllocs.some(
        (al) => (empsByBrandProcess.get(`${al.brandId}__${al.processId}`)?.length || 0) > 1
      );
      if (aShared && !bShared) return -1;
      if (!aShared && bShared) return 1;
      return a.idx - b.idx;
    });

  for (let wIdx = 0; wIdx < weeks.length; wIdx++) {
    const weekDays = weeks[wIdx];
    // Skip tiny edge weeks (< 3 days) unless employee has no leave/holiday
    if (weekDays.length < 3) continue;

    for (const { emp, idx } of orderedIndices) {
      // Count existing non-work days in this week (leaves, holidays, manual offs)
      const alreadyOff = weekDays.filter((d) => {
        const st: DayStatus = entries[rosterEntryKey(emp.id, d)]?.status ?? 'WORK';
        return st !== 'WORK';
      }).length;

      const neededOffs = emp.weeklyOffCount - alreadyOff;
      if (neededOffs <= 0) continue;

      for (let k = 0; k < neededOffs; k++) {
        const candidateDays = weekDays.filter((d) => {
          const entry = entries[rosterEntryKey(emp.id, d)];
          return entry && entry.status === 'WORK' && entry.source === 'AUTO';
        });

        if (candidateDays.length === 0) break;

        let bestDay = candidateDays[0];
        let bestCost = Infinity;

        for (const d of candidateDays) {
          const cost = evaluateOffCost(emp.id, d, idx, wIdx);
          if (cost < bestCost) {
            bestCost = cost;
            bestDay = d;
          }
        }

        // Assign the weekly off on the lowest-cost day.
        // If bestCost >= 600, the validator will explicitly flag it as a HARD conflict
        // so the ops manager can approve backup cover or negotiate client rules.
        entries[rosterEntryKey(emp.id, bestDay)] = {
          employeeId: emp.id,
          date: bestDay,
          status: 'WEEKLY_OFF',
          source: 'AUTO',
          note:
            bestCost >= 600
              ? 'Assigned lowest-impact WO (coverage conflict flagged)'
              : emp.preferredWeeklyOffDays.includes(getDayOfWeek(bestDay))
                ? 'Matches employee preference'
                : 'Rotated to preserve client coverage',
        };
      }
    }
  }

  return {
    month,
    generatedAt: new Date().toISOString(),
    status: 'DRAFT',
    entries,
    backupOverrides: options.preserveManual && options.existingRoster
      ? [...options.existingRoster.backupOverrides]
      : [],
    changeEvents: [
      {
        id: `evt-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'GENERATED',
        summary: options.preserveManual
          ? `Regenerated ${month} roster (preserved manual edits & backups)`
          : `Generated fresh ${month} roster for ${state.employees.length} employees`,
      },
      ...(options.existingRoster?.changeEvents || []).slice(0, 19),
    ],
  };
}

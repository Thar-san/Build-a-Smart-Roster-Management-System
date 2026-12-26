import type {
  AppState,
  BackupSuggestion,
  CellCoverageSummary,
  DayStatus,
  MonthlyRoster,
  RosterConflict,
  ValidationResult,
} from '../types/roster';
import { coverageKey, rosterEntryKey } from '../types/roster';
import {
  DAY_NAMES_SHORT,
  formatDayShort,
  getDayOfWeek,
  getDaysInMonth,
  getHolidayMap,
  getRequiredStaffForDay,
  isProcessOperatingDay,
} from './calendar';

export function isWorkingStatus(status: DayStatus): boolean {
  return status === 'WORK';
}

export function getEmployeeBrandIds(state: AppState, employeeId: string): string[] {
  const set = new Set<string>();
  for (const a of state.allocations) {
    if (a.employeeId === employeeId) set.add(a.brandId);
  }
  return Array.from(set);
}

export function getBrandAssignedEmployeeIds(state: AppState, brandId: string): string[] {
  const set = new Set<string>();
  for (const a of state.allocations) {
    if (a.brandId === brandId) set.add(a.employeeId);
  }
  return Array.from(set);
}

export function isSingleResourceBrand(state: AppState, brandId: string): boolean {
  return getBrandAssignedEmployeeIds(state, brandId).length === 1;
}

export function rankBackupSuggestions(
  state: AppState,
  roster: MonthlyRoster,
  date: string,
  brandId: string,
  processId: string,
  excludeEmployeeIds: Set<string>,
  limit = 4
): BackupSuggestion[] {
  const brand = state.brands.find((b) => b.id === brandId);
  if (!brand) return [];

  const assignedCountByEmp = new Map<string, number>();
  for (const e of state.employees) {
    assignedCountByEmp.set(e.id, getEmployeeBrandIds(state, e.id).length);
  }

  // Employees already providing backup on this date
  const backupCountOnDate = new Map<string, number>();
  for (const ov of roster.backupOverrides) {
    if (ov.date === date) {
      backupCountOnDate.set(ov.employeeId, (backupCountOnDate.get(ov.employeeId) || 0) + 1);
    }
  }

  const candidates: BackupSuggestion[] = [];
  for (const emp of state.employees) {
    if (excludeEmployeeIds.has(emp.id)) continue;

    const entry = roster.entries[rosterEntryKey(emp.id, date)];
    const status: DayStatus = entry?.status ?? 'WORK';
    // Only suggest employees who are available to work or on weekly off (can swap) — not on approved leave
    if (status === 'PLANNED_LEAVE' || status === 'SICK_LEAVE' || status === 'COMP_OFF') {
      continue;
    }

    const samePod = emp.podId === brand.podId;
    const hasSkill = emp.skills.includes(processId);
    const currentBrandCount = assignedCountByEmp.get(emp.id) || 0;
    const alreadyBackingUp = backupCountOnDate.get(emp.id) || 0;

    let score = 0;
    const reasons: string[] = [];

    if (status === 'WORK') {
      score += 40;
      reasons.push('On duty');
    } else if (status === 'WEEKLY_OFF' || status === 'PUBLIC_HOLIDAY') {
      score += 10;
      reasons.push(`On ${status === 'WEEKLY_OFF' ? 'WO' : 'PH'} (swap req.)`);
    }

    if (emp.role === 'POD_LEAD' && samePod) {
      score += 32;
      reasons.push('Pod Lead');
    } else if (samePod) {
      score += 24;
      reasons.push('Same pod');
    }

    if (hasSkill) {
      score += 25;
      reasons.push('Cross-trained');
    }

    // Prefer employees with lighter brand load
    if (currentBrandCount === 0) {
      score += 12;
      reasons.push('Unassigned buffer');
    } else if (currentBrandCount === 1) {
      score += 8;
    } else {
      score -= (currentBrandCount - 1) * 6;
    }

    score -= alreadyBackingUp * 15;

    candidates.push({
      employeeId: emp.id,
      employeeName: emp.name,
      podId: emp.podId,
      samePod,
      hasSkill,
      currentStatus: status,
      currentBrandCount,
      score,
      reason: reasons.join(' · '),
    });
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function validateRoster(state: AppState, roster: MonthlyRoster): ValidationResult {
  const days = getDaysInMonth(roster.month);
  const holidayMap = getHolidayMap(state.holidays);

  const brandMap = new Map(state.brands.map((b) => [b.id, b]));
  const processMap = new Map(state.processes.map((p) => [p.id, p]));
  const employeeMap = new Map(state.employees.map((e) => [e.id, e]));

  // Pre-index allocations by brandId+processId
  const allocByBrandProcess = new Map<string, string[]>();
  for (const a of state.allocations) {
    const key = `${a.brandId}__${a.processId}`;
    if (!allocByBrandProcess.has(key)) allocByBrandProcess.set(key, []);
    const list = allocByBrandProcess.get(key)!;
    if (!list.includes(a.employeeId)) list.push(a.employeeId);
  }

  // Pre-index backup overrides by brandId+processId+date
  const backupsByKey = new Map<string, string[]>();
  for (const ov of roster.backupOverrides) {
    const key = coverageKey(ov.brandId, ov.processId, ov.date);
    if (!backupsByKey.has(key)) backupsByKey.set(key, []);
    const list = backupsByKey.get(key)!;
    if (!list.includes(ov.employeeId)) list.push(ov.employeeId);
  }

  const conflicts: RosterConflict[] = [];
  const coverageByKey: Record<string, CellCoverageSummary> = {};

  let totalRequiredSlots = 0;
  let coveredSlots = 0;
  let gapSlots = 0;
  let understaffedSlots = 0;

  // Track multi-brand impact per (employeeId, date)
  const impactedBrandsByEmpDate = new Map<string, Set<string>>();

  // 1. Validate every brand-process-day coverage requirement
  for (const rule of state.brandProcessRules) {
    const brand = brandMap.get(rule.brandId);
    const proc = processMap.get(rule.processId);
    if (!brand || !proc || !brand.active) continue;

    const assignedIds = allocByBrandProcess.get(`${rule.brandId}__${rule.processId}`) || [];
    const singleResource = isSingleResourceBrand(state, rule.brandId);

    for (const date of days) {
      const operating = isProcessOperatingDay(rule, brand, date, holidayMap);
      const cKey = coverageKey(rule.brandId, rule.processId, date);

      if (!operating) {
        coverageByKey[cKey] = {
          date,
          brandId: rule.brandId,
          processId: rule.processId,
          operating: false,
          required: 0,
          assignedEmployeeIds: assignedIds,
          workingAssignedIds: [],
          backupEmployeeIds: [],
          availableCount: 0,
          status: 'NOT_OPERATING',
        };
        continue;
      }

      const required = getRequiredStaffForDay(rule, date);
      const workingAssignedIds = assignedIds.filter((empId) => {
        const entry = roster.entries[rosterEntryKey(empId, date)];
        return entry ? isWorkingStatus(entry.status) : false;
      });
      const backupEmployeeIds = (backupsByKey.get(cKey) || []).filter((empId) => {
        const entry = roster.entries[rosterEntryKey(empId, date)];
        return !entry || isWorkingStatus(entry.status);
      });

      // Deduplicate in case a backup is also assigned
      const availableSet = new Set([...workingAssignedIds, ...backupEmployeeIds]);
      const availableCount = availableSet.size;

      totalRequiredSlots += 1;
      let status: CellCoverageSummary['status'] = 'OK';

      if (availableCount === 0 && required > 0) {
        status = 'GAP';
        gapSlots += 1;
      } else if (availableCount < required) {
        status = 'UNDERSTAFFED';
        understaffedSlots += 1;
      } else {
        coveredSlots += 1;
      }

      coverageByKey[cKey] = {
        date,
        brandId: rule.brandId,
        processId: rule.processId,
        operating: true,
        required,
        assignedEmployeeIds: assignedIds,
        workingAssignedIds,
        backupEmployeeIds,
        availableCount,
        status,
      };

      if (status === 'GAP' || status === 'UNDERSTAFFED') {
        const offAssigned = assignedIds.filter((id) => !workingAssignedIds.includes(id));
        const offDetails = offAssigned.map((id) => {
          const e = employeeMap.get(id);
          const entry = roster.entries[rosterEntryKey(id, date)];
          const st = entry?.status ?? 'OFF';
          return `${e?.name ?? id} (${st.replace('_', ' ')})`;
        });

        for (const id of offAssigned) {
          const edKey = `${id}__${date}`;
          if (!impactedBrandsByEmpDate.has(edKey)) {
            impactedBrandsByEmpDate.set(edKey, new Set());
          }
          impactedBrandsByEmpDate.get(edKey)!.add(rule.brandId);
        }

        const excludeSet = new Set([...assignedIds, ...backupEmployeeIds]);
        const suggestions = rankBackupSuggestions(
          state,
          roster,
          date,
          rule.brandId,
          rule.processId,
          excludeSet
        );

        const isHoliday = holidayMap.get(date);
        const conflictType =
          status === 'GAP'
            ? singleResource
              ? 'SINGLE_RESOURCE_EXPOSED'
              : 'COVERAGE_GAP'
            : 'UNDERSTAFFED';

        const headline =
          status === 'GAP'
            ? `${brand.name} · ${proc.code} has NO coverage on ${formatDayShort(date)}`
            : `${brand.name} · ${proc.code} understaffed (${availableCount}/${required}) on ${formatDayShort(date)}`;

        const explanationParts: string[] = [];
        if (assignedIds.length === 0) {
          explanationParts.push('No employees are assigned to this brand-process.');
        } else if (singleResource) {
          explanationParts.push(
            `Single-resource brand: ${offDetails.join(', ')} handles all processes for ${brand.name}.`
          );
        } else if (offDetails.length > 0) {
          explanationParts.push(`Unavailable assigned staff: ${offDetails.join(', ')}.`);
        }
        if (isHoliday) {
          explanationParts.push(
            `Client rule (${rule.calendar.replace(/_/g, ' ')}) requires operating on ${isHoliday.name}.`
          );
        }
        if (suggestions.length > 0) {
          explanationParts.push(
            `Top backup: ${suggestions[0].employeeName} (${suggestions[0].reason}).`
          );
        }

        conflicts.push({
          id: `cf-${rule.brandId}-${rule.processId}-${date}`,
          severity: 'HARD',
          type: conflictType,
          date,
          brandId: rule.brandId,
          processId: rule.processId,
          employeeId: offAssigned[0],
          requiredCount: required,
          availableCount,
          message: headline,
          explanation: explanationParts.join(' '),
          suggestions,
        });
      }
    }
  }

  // 2. Flag multi-brand blast radius when one off employee impacts >= 2 brands on the same day
  for (const [edKey, brandSet] of impactedBrandsByEmpDate.entries()) {
    if (brandSet.size >= 2) {
      const [empId, date] = edKey.split('__');
      const emp = employeeMap.get(empId);
      const brandNames = Array.from(brandSet)
        .map((bid) => brandMap.get(bid)?.name || bid)
        .join(', ');
      conflicts.push({
        id: `mb-${empId}-${date}`,
        severity: 'HARD',
        type: 'MULTI_BRAND_IMPACT',
        date,
        employeeId: empId,
        affectedBrandIds: Array.from(brandSet),
        message: `${emp?.name ?? empId}'s absence impacts ${brandSet.size} brands on ${formatDayShort(date)}`,
        explanation: `Unavailability cascades across: ${brandNames}. Assign backup coverage per brand or reschedule.`,
        suggestions: [],
      });
    }
  }

  // 3. Employee-level stats & SOFT preference / fatigue constraints
  const employeeStats: ValidationResult['employeeStats'] = {};

  for (const emp of state.employees) {
    let workDays = 0;
    let weeklyOffs = 0;
    let publicHolidays = 0;
    let plannedLeaves = 0;
    let compOffs = 0;
    let sickLeaves = 0;
    let sundayOffs = 0;
    let preferenceMatches = 0;
    let currentStreak = 0;
    let maxConsecutiveWork = 0;

    for (const date of days) {
      const entry = roster.entries[rosterEntryKey(emp.id, date)];
      const status: DayStatus = entry?.status ?? 'WORK';
      const dow = getDayOfWeek(date);

      if (status === 'WORK') {
        workDays++;
        currentStreak++;
        if (currentStreak > maxConsecutiveWork) maxConsecutiveWork = currentStreak;
      } else {
        currentStreak = 0;
        if (status === 'WEEKLY_OFF') {
          weeklyOffs++;
          if (dow === 0) sundayOffs++;
          if (emp.preferredWeeklyOffDays.includes(dow)) preferenceMatches++;
        } else if (status === 'PUBLIC_HOLIDAY') {
          publicHolidays++;
        } else if (status === 'PLANNED_LEAVE') {
          plannedLeaves++;
        } else if (status === 'COMP_OFF') {
          compOffs++;
        } else if (status === 'SICK_LEAVE') {
          sickLeaves++;
        }
      }
    }

    employeeStats[emp.id] = {
      workDays,
      weeklyOffs,
      publicHolidays,
      plannedLeaves,
      compOffs,
      sickLeaves,
      sundayOffs,
      preferenceMatches,
      maxConsecutiveWork,
    };

    // Soft constraint: Preferred weekly off never granted during the month
    const expectedOffs = emp.weeklyOffCount * 4;
    if (emp.preferredWeeklyOffDays.length > 0 && weeklyOffs > 0 && preferenceMatches === 0) {
      const prefLabels = emp.preferredWeeklyOffDays.map((d) => DAY_NAMES_SHORT[d]).join('/');
      conflicts.push({
        id: `pref-${emp.id}-${roster.month}`,
        severity: 'SOFT',
        type: 'PREFERENCE_VIOLATION',
        date: days[0],
        employeeId: emp.id,
        message: `${emp.name} did not get preferred ${prefLabels} weekly off this month`,
        explanation: `Client coverage rules (mandatory) took priority over ${emp.name}'s preferred weekly off day (${prefLabels}).`,
        suggestions: [],
      });
    }

    // Soft constraint: Worked > 6 consecutive days
    if (maxConsecutiveWork > 6) {
      conflicts.push({
        id: `streak-${emp.id}-${roster.month}`,
        severity: 'SOFT',
        type: 'CONSECUTIVE_WORKDAYS',
        date: days[0],
        employeeId: emp.id,
        message: `${emp.name} has ${maxConsecutiveWork} consecutive working days`,
        explanation: `Exceeds the recommended 6-day consecutive work threshold. Consider adding a weekly off or rotating backup.`,
        suggestions: [],
      });
    }

    // Soft constraint: Fewer weekly offs than configured target (when not on full leave)
    if (weeklyOffs < Math.max(1, expectedOffs - 1) && plannedLeaves + sickLeaves < 7) {
      conflicts.push({
        id: `wo-low-${emp.id}-${roster.month}`,
        severity: 'SOFT',
        type: 'UNEVEN_WEEKLY_OFFS',
        date: days[0],
        employeeId: emp.id,
        message: `${emp.name} has only ${weeklyOffs} weekly off(s) scheduled (target: ${expectedOffs})`,
        explanation: `High coverage pressure (e.g. 365-day single-resource brand) prevented assigning full weekly offs. Review comp-off or backup rotation.`,
        suggestions: [],
      });
    }
  }

  const hardCount = conflicts.filter((c) => c.severity === 'HARD').length;
  const softCount = conflicts.filter((c) => c.severity === 'SOFT').length;
  const coverageRate =
    totalRequiredSlots === 0 ? 100 : Math.round((coveredSlots / totalRequiredSlots) * 1000) / 10;

  return {
    conflicts,
    hardCount,
    softCount,
    totalRequiredSlots,
    coveredSlots,
    gapSlots,
    understaffedSlots,
    coverageRate,
    coverageByKey,
    employeeStats,
  };
}

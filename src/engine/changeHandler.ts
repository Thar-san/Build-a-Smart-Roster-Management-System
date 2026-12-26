import type {
  AppState,
  DayStatus,
  LeaveType,
  MonthlyRoster,
  RosterConflict,
  ValidationResult,
} from '../types/roster';
import { rosterEntryKey } from '../types/roster';
import { getDaysInMonth, isDateInRange } from './calendar';
import { validateRoster } from './validator';

export interface ChangeImpactReport {
  before: ValidationResult;
  after: ValidationResult;
  newHardConflicts: RosterConflict[];
  resolvedHardConflicts: RosterConflict[];
  affectedDates: string[];
  simulatedRoster: MonthlyRoster;
}

export function simulateLeaveChange(
  state: AppState,
  currentRoster: MonthlyRoster,
  employeeId: string,
  startDate: string,
  endDate: string,
  leaveType: LeaveType,
  reason: string
): ChangeImpactReport {
  const before = validateRoster(state, currentRoster);
  const days = getDaysInMonth(currentRoster.month);
  const affectedDates = days.filter((d) => isDateInRange(d, startDate, endDate));

  const nextEntries = { ...currentRoster.entries };
  for (const date of affectedDates) {
    nextEntries[rosterEntryKey(employeeId, date)] = {
      employeeId,
      date,
      status: leaveType,
      source: 'LEAVE',
      note: reason || `Simulated ${leaveType.replace('_', ' ')}`,
    };
  }

  const simulatedRoster: MonthlyRoster = {
    ...currentRoster,
    entries: nextEntries,
  };

  const after = validateRoster(state, simulatedRoster);

  const beforeHardIds = new Set(
    before.conflicts.filter((c) => c.severity === 'HARD').map((c) => c.id)
  );
  const afterHardIds = new Set(
    after.conflicts.filter((c) => c.severity === 'HARD').map((c) => c.id)
  );

  const newHardConflicts = after.conflicts.filter(
    (c) => c.severity === 'HARD' && !beforeHardIds.has(c.id)
  );
  const resolvedHardConflicts = before.conflicts.filter(
    (c) => c.severity === 'HARD' && !afterHardIds.has(c.id)
  );

  return {
    before,
    after,
    newHardConflicts,
    resolvedHardConflicts,
    affectedDates,
    simulatedRoster,
  };
}

export function simulateCellEdit(
  state: AppState,
  currentRoster: MonthlyRoster,
  employeeId: string,
  date: string,
  newStatus: DayStatus
): ChangeImpactReport {
  const before = validateRoster(state, currentRoster);
  const nextEntries = {
    ...currentRoster.entries,
    [rosterEntryKey(employeeId, date)]: {
      employeeId,
      date,
      status: newStatus,
      source: 'MANUAL' as const,
      note: 'Manual override',
    },
  };

  const simulatedRoster: MonthlyRoster = {
    ...currentRoster,
    entries: nextEntries,
  };

  const after = validateRoster(state, simulatedRoster);
  const beforeHardIds = new Set(
    before.conflicts.filter((c) => c.severity === 'HARD').map((c) => c.id)
  );
  const afterHardIds = new Set(
    after.conflicts.filter((c) => c.severity === 'HARD').map((c) => c.id)
  );

  return {
    before,
    after,
    newHardConflicts: after.conflicts.filter(
      (c) => c.severity === 'HARD' && !beforeHardIds.has(c.id)
    ),
    resolvedHardConflicts: before.conflicts.filter(
      (c) => c.severity === 'HARD' && !afterHardIds.has(c.id)
    ),
    affectedDates: [date],
    simulatedRoster,
  };
}

export function exportRosterToCsv(state: AppState, roster: MonthlyRoster): void {
  const days = getDaysInMonth(roster.month);
  const podMap = new Map(state.pods.map((p) => [p.id, p.name]));
  const brandMap = new Map(state.brands.map((b) => [b.id, b.name]));

  const header = ['Employee', 'Role', 'Pod', 'Assigned Brands', ...days];
  const rows = state.employees.map((emp) => {
    const empBrands = Array.from(
      new Set(
        state.allocations
          .filter((a) => a.employeeId === emp.id)
          .map((a) => brandMap.get(a.brandId) || a.brandId)
      )
    ).join('; ');

    const dayCells = days.map((d) => {
      const st = roster.entries[rosterEntryKey(emp.id, d)]?.status ?? 'WORK';
      switch (st) {
        case 'WORK':
          return 'W';
        case 'WEEKLY_OFF':
          return 'WO';
        case 'PUBLIC_HOLIDAY':
          return 'PH';
        case 'PLANNED_LEAVE':
          return 'PL';
        case 'COMP_OFF':
          return 'CO';
        case 'SICK_LEAVE':
          return 'SL';
      }
    });

    return [emp.name, emp.role, podMap.get(emp.podId) || emp.podId, empBrands, ...dayCells];
  });

  const csvContent = [header, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `roster-${roster.month}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export type OperatingCalendar =
  | '365_DAYS'
  | 'NO_PUBLIC_HOLIDAYS'
  | 'NO_SUN_NO_HOLIDAYS';

export type DayStatus =
  | 'WORK'
  | 'WEEKLY_OFF'
  | 'PUBLIC_HOLIDAY'
  | 'PLANNED_LEAVE'
  | 'COMP_OFF'
  | 'SICK_LEAVE';

export type WeeklyOffPattern = 'FIXED' | 'ROTATING';

export type LeaveType = 'PLANNED_LEAVE' | 'COMP_OFF' | 'SICK_LEAVE';
export type LeaveStatus = 'APPROVED' | 'PENDING' | 'REJECTED';

export interface Pod {
  id: string;
  name: string;
  leadId: string;
  color: string;
  description: string;
}

export interface ProcessType {
  id: string;
  code: string;
  name: string;
  description: string;
  color: string;
}

export interface Brand {
  id: string;
  name: string;
  podId: string;
  defaultCalendar: OperatingCalendar;
  tier: 'STANDARD' | 'FLAGSHIP';
  active: boolean;
}

export interface BrandProcessRule {
  id: string;
  brandId: string;
  processId: string;
  calendar: OperatingCalendar;
  minStaffDefault: number;
  /** Optional day-of-week override (0=Sun, 1=Mon ... 6=Sat) */
  minStaffByDayOfWeek?: Partial<Record<number, number>>;
  required: boolean;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: 'AGENT' | 'POD_LEAD';
  podId: string;
  weeklyOffCount: number; // e.g., 1 per week
  preferredWeeklyOffDays: number[]; // 0=Sun..6=Sat
  weeklyOffPattern: WeeklyOffPattern;
  fixedWeeklyOffDays: number[]; // used when FIXED
  skills: string[]; // processIds cross-trained in
  maxBrands: number;
}

export interface Allocation {
  id: string;
  employeeId: string;
  brandId: string;
  processId: string;
  isPrimary: boolean;
}

export interface PublicHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  type: LeaveType;
  status: LeaveStatus;
  reason: string;
}

export interface BackupOverride {
  id: string;
  date: string; // YYYY-MM-DD
  brandId: string;
  processId: string;
  employeeId: string; // employee providing temporary cover
  coveringForEmployeeId?: string;
  note?: string;
}

export interface RosterEntry {
  employeeId: string;
  date: string;
  status: DayStatus;
  source: 'AUTO' | 'MANUAL' | 'LEAVE' | 'HOLIDAY';
  note?: string;
}

export interface ChangeEvent {
  id: string;
  timestamp: string;
  summary: string;
  type: 'GENERATED' | 'MANUAL_EDIT' | 'LEAVE_APPLIED' | 'BACKUP_ASSIGNED' | 'PUBLISHED' | 'RULE_CHANGE';
}

export interface MonthlyRoster {
  month: string; // YYYY-MM
  generatedAt: string;
  status: 'DRAFT' | 'PUBLISHED';
  entries: Record<string, RosterEntry>; // key: `${employeeId}__${date}`
  backupOverrides: BackupOverride[];
  changeEvents: ChangeEvent[];
}

export type ConflictSeverity = 'HARD' | 'SOFT';

export type ConflictType =
  | 'COVERAGE_GAP'
  | 'UNDERSTAFFED'
  | 'SINGLE_RESOURCE_EXPOSED'
  | 'MULTI_BRAND_IMPACT'
  | 'PREFERENCE_VIOLATION'
  | 'CONSECUTIVE_WORKDAYS'
  | 'UNEVEN_WEEKLY_OFFS'
  | 'WEEKLY_OFF_CONFLICT';

export interface BackupSuggestion {
  employeeId: string;
  employeeName: string;
  podId: string;
  samePod: boolean;
  hasSkill: boolean;
  currentStatus: DayStatus;
  currentBrandCount: number;
  score: number;
  reason: string;
}

export interface RosterConflict {
  id: string;
  severity: ConflictSeverity;
  type: ConflictType;
  date: string;
  brandId?: string;
  processId?: string;
  employeeId?: string;
  affectedBrandIds?: string[];
  requiredCount?: number;
  availableCount?: number;
  message: string;
  explanation: string;
  suggestions: BackupSuggestion[];
}

export interface CellCoverageSummary {
  date: string;
  brandId: string;
  processId: string;
  operating: boolean;
  required: number;
  assignedEmployeeIds: string[];
  workingAssignedIds: string[];
  backupEmployeeIds: string[];
  availableCount: number;
  status: 'NOT_OPERATING' | 'OK' | 'UNDERSTAFFED' | 'GAP';
}

export interface ValidationResult {
  conflicts: RosterConflict[];
  hardCount: number;
  softCount: number;
  totalRequiredSlots: number;
  coveredSlots: number;
  gapSlots: number;
  understaffedSlots: number;
  coverageRate: number; // 0..100
  coverageByKey: Record<string, CellCoverageSummary>; // `${brandId}__${processId}__${date}`
  employeeStats: Record<
    string,
    {
      workDays: number;
      weeklyOffs: number;
      publicHolidays: number;
      plannedLeaves: number;
      compOffs: number;
      sickLeaves: number;
      sundayOffs: number;
      preferenceMatches: number;
      maxConsecutiveWork: number;
    }
  >;
}

export interface AppState {
  pods: Pod[];
  processes: ProcessType[];
  brands: Brand[];
  brandProcessRules: BrandProcessRule[];
  employees: Employee[];
  allocations: Allocation[];
  holidays: PublicHoliday[];
  leaves: LeaveRequest[];
  rosters: Record<string, MonthlyRoster>; // keyed by YYYY-MM
}

export type RosterViewMode = 'COMPANY' | 'POD' | 'BRAND' | 'PROCESS' | 'EMPLOYEE';
export type NavSection = 'DASHBOARD' | 'ROSTER' | 'SIMULATOR' | 'MANAGE';

export function rosterEntryKey(employeeId: string, date: string): string {
  return `${employeeId}__${date}`;
}

export function coverageKey(brandId: string, processId: string, date: string): string {
  return `${brandId}__${processId}__${date}`;
}

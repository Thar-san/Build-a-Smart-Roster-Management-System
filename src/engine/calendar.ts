import type { Brand, BrandProcessRule, OperatingCalendar, PublicHoliday } from '../types/roster';

export const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const DAY_NAMES_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const CALENDAR_LABELS: Record<OperatingCalendar, string> = {
  '365_DAYS': '365 Days (Incl. Sun & PH)',
  NO_PUBLIC_HOLIDAYS: 'Daily (Excl. Public Holidays)',
  NO_SUN_NO_HOLIDAYS: 'Mon–Sat (Excl. Sun & PH)',
};

export const CALENDAR_BADGE: Record<OperatingCalendar, string> = {
  '365_DAYS': '365d',
  NO_PUBLIC_HOLIDAYS: 'No PH',
  NO_SUN_NO_HOLIDAYS: 'No Sun/PH',
};

export function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDayOfWeek(dateStr: string): number {
  return parseDate(dateStr).getDay(); // 0=Sun..6=Sat
}

export function getDaysInMonth(month: string): string[] {
  const [y, m] = month.split('-').map(Number);
  const count = new Date(y, m, 0).getDate();
  const days: string[] = [];
  for (let d = 1; d <= count; d++) {
    days.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return days;
}

export function formatMonthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatDayShort(dateStr: string): string {
  const d = parseDate(dateStr);
  return `${d.getDate()} ${DAY_NAMES_SHORT[d.getDay()]}`;
}

export function isDateInRange(dateStr: string, startDate: string, endDate: string): boolean {
  return dateStr >= startDate && dateStr <= endDate;
}

export function getHolidayMap(holidays: PublicHoliday[]): Map<string, PublicHoliday> {
  const map = new Map<string, PublicHoliday>();
  for (const h of holidays) {
    map.set(h.date, h);
  }
  return map;
}

export function isProcessOperatingDay(
  rule: BrandProcessRule | undefined,
  brand: Brand | undefined,
  dateStr: string,
  holidayMap: Map<string, PublicHoliday>
): boolean {
  if (!rule || !rule.required) return false;
  if (brand && !brand.active) return false;

  const calendar = rule.calendar || brand?.defaultCalendar || 'NO_SUN_NO_HOLIDAYS';
  const dow = getDayOfWeek(dateStr);
  const isSunday = dow === 0;
  const isHoliday = holidayMap.has(dateStr);

  switch (calendar) {
    case '365_DAYS':
      return true;
    case 'NO_PUBLIC_HOLIDAYS':
      return !isHoliday;
    case 'NO_SUN_NO_HOLIDAYS':
      return !isSunday && !isHoliday;
    default:
      return !isSunday && !isHoliday;
  }
}

export function getRequiredStaffForDay(
  rule: BrandProcessRule,
  dateStr: string
): number {
  const dow = getDayOfWeek(dateStr);
  const override = rule.minStaffByDayOfWeek?.[dow];
  return typeof override === 'number' ? override : rule.minStaffDefault;
}

/** Group month days into ISO-ish calendar weeks (Mon-Sun) or Sun-Sat blocks for weekly-off fairness */
export function getWeekIndex(dateStr: string): number {
  const d = parseDate(dateStr);
  const startOfYear = new Date(d.getFullYear(), 0, 1);
  const diffDays = Math.floor((d.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24));
  return Math.floor((diffDays + startOfYear.getDay()) / 7);
}

export function getMonthWeeks(days: string[]): string[][] {
  const weeks = new Map<number, string[]>();
  for (const d of days) {
    const w = getWeekIndex(d);
    if (!weeks.has(w)) weeks.set(w, []);
    weeks.get(w)!.push(d);
  }
  return Array.from(weeks.values());
}

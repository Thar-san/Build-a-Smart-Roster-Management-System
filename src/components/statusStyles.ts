import type { DayStatus } from '../types/roster';

export const STATUS_META: Record<
  DayStatus,
  { code: string; label: string; bg: string; text: string; border: string; cell: string }
> = {
  WORK: {
    code: 'W',
    label: 'Working',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    cell: 'bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100',
  },
  WEEKLY_OFF: {
    code: 'WO',
    label: 'Weekly Off',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-300',
    cell: 'bg-slate-200/80 text-slate-600 hover:bg-slate-300/80',
  },
  PUBLIC_HOLIDAY: {
    code: 'PH',
    label: 'Public Holiday',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    cell: 'bg-sky-100 text-sky-800 hover:bg-sky-200',
  },
  PLANNED_LEAVE: {
    code: 'PL',
    label: 'Planned Leave',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    cell: 'bg-amber-100 text-amber-900 hover:bg-amber-200',
  },
  COMP_OFF: {
    code: 'CO',
    label: 'Comp-Off',
    bg: 'bg-violet-50',
    text: 'text-violet-700',
    border: 'border-violet-200',
    cell: 'bg-violet-100 text-violet-800 hover:bg-violet-200',
  },
  SICK_LEAVE: {
    code: 'SL',
    label: 'Sick / Emergency',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    cell: 'bg-rose-100 text-rose-800 hover:bg-rose-200',
  },
};

export const STATUS_OPTIONS: DayStatus[] = [
  'WORK',
  'WEEKLY_OFF',
  'PUBLIC_HOLIDAY',
  'PLANNED_LEAVE',
  'COMP_OFF',
  'SICK_LEAVE',
];

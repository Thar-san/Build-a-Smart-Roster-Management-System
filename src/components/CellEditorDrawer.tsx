import React, { useMemo, useState } from 'react';
import { X, AlertTriangle, CheckCircle2, UserCheck, ShieldAlert } from 'lucide-react';
import type {
  AppState,
  DayStatus,
  MonthlyRoster,
} from '../types/roster';
import { rosterEntryKey } from '../types/roster';
import { formatDayShort, getHolidayMap } from '../engine/calendar';
import { simulateCellEdit } from '../engine/changeHandler';
import { STATUS_META, STATUS_OPTIONS } from './statusStyles';

interface CellEditorDrawerProps {
  state: AppState;
  roster: MonthlyRoster;
  employeeId: string;
  date: string;
  onClose: () => void;
  onSaveStatus: (employeeId: string, date: string, newStatus: DayStatus, note: string) => void;
  onAssignBackup: (
    date: string,
    brandId: string,
    processId: string,
    backupEmployeeId: string,
    coveringForId?: string
  ) => void;
}

export const CellEditorDrawer: React.FC<CellEditorDrawerProps> = ({
  state,
  roster,
  employeeId,
  date,
  onClose,
  onSaveStatus,
  onAssignBackup,
}) => {
  const employee = state.employees.find((e) => e.id === employeeId);
  const currentEntry = roster.entries[rosterEntryKey(employeeId, date)];
  const currentStatus: DayStatus = currentEntry?.status ?? 'WORK';

  const [selectedStatus, setSelectedStatus] = useState<DayStatus>(currentStatus);
  const [note, setNote] = useState<string>(currentEntry?.note ?? '');

  const holidayMap = useMemo(() => getHolidayMap(state.holidays), [state.holidays]);
  const holiday = holidayMap.get(date);

  const empAllocations = useMemo(() => {
    const brandMap = new Map(state.brands.map((b) => [b.id, b]));
    const procMap = new Map(state.processes.map((p) => [p.id, p]));
    return state.allocations
      .filter((a) => a.employeeId === employeeId)
      .map((a) => ({
        ...a,
        brandName: brandMap.get(a.brandId)?.name || a.brandId,
        processCode: procMap.get(a.processId)?.code || a.processId,
      }));
  }, [state, employeeId]);

  const impact = useMemo(() => {
    if (selectedStatus === currentStatus) return null;
    return simulateCellEdit(state, roster, employeeId, date, selectedStatus);
  }, [state, roster, employeeId, date, selectedStatus, currentStatus]);

  if (!employee) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
              Edit Schedule Cell
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900">{employee.name}</h2>
            <p className="text-xs text-slate-500">
              {formatDayShort(date)} · {date}
              {holiday ? ` · 🎉 ${holiday.name}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 roster-scroll">
          {/* Assigned Responsibilities */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Assigned Brands & Processes
            </h3>
            {empAllocations.length === 0 ? (
              <p className="mt-1.5 text-xs text-slate-500">
                No direct brand allocation (pod lead / escalation buffer).
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {empAllocations.map((a) => (
                  <span
                    key={a.id}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700"
                  >
                    {a.brandName} · <span className="text-indigo-600">{a.processCode}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Status Selector */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Day Status
            </h3>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((st) => {
                const meta = STATUS_META[st];
                const active = selectedStatus === st;
                return (
                  <button
                    key={st}
                    onClick={() => setSelectedStatus(st)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                      active
                        ? `${meta.bg} ${meta.text} ${meta.border} ring-2 ring-indigo-500/30`
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="inline-flex h-5 w-7 items-center justify-center rounded bg-white/80 text-[10px] font-bold">
                      {meta.code}
                    </span>
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Manager Note
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional reason or handover note..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Live Impact Preview */}
          {impact && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  Live Validation Impact Preview
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  Coverage: {impact.before.coverageRate}% →{' '}
                  <strong
                    className={
                      impact.after.coverageRate < impact.before.coverageRate
                        ? 'text-rose-600'
                        : 'text-emerald-600'
                    }
                  >
                    {impact.after.coverageRate}%
                  </strong>
                </span>
              </div>

              {impact.newHardConflicts.length === 0 && impact.resolvedHardConflicts.length === 0 && (
                <div className="flex items-center gap-2 text-xs text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  No new mandatory coverage conflicts introduced.
                </div>
              )}

              {impact.resolvedHardConflicts.length > 0 && (
                <div className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">
                  <strong>Resolves {impact.resolvedHardConflicts.length} conflict(s):</strong>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {impact.resolvedHardConflicts.slice(0, 4).map((c) => (
                      <li key={c.id}>{c.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {impact.newHardConflicts.length > 0 && (
                <div className="space-y-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-900">
                  <div className="flex items-center gap-1.5 font-semibold text-rose-700">
                    <ShieldAlert className="h-4 w-4" />
                    Creates {impact.newHardConflicts.length} NEW hard conflict(s):
                  </div>
                  {impact.newHardConflicts.map((c) => (
                    <div key={c.id} className="space-y-1 border-t border-rose-200/70 pt-1.5">
                      <p className="font-medium">{c.message}</p>
                      <p className="text-[11px] text-rose-700">{c.explanation}</p>
                      {c.brandId && c.processId && c.suggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {c.suggestions.slice(0, 2).map((s) => (
                            <button
                              key={s.employeeId}
                              onClick={() => {
                                onSaveStatus(employeeId, date, selectedStatus, note);
                                onAssignBackup(
                                  date,
                                  c.brandId!,
                                  c.processId!,
                                  s.employeeId,
                                  employeeId
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-200 hover:bg-indigo-50"
                            >
                              <UserCheck className="h-3 w-3" />
                              Save + Backup: {s.employeeName}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentEntry?.source === 'MANUAL' && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              This cell currently has a manual override (preserved on soft regeneration).
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSaveStatus(employeeId, date, selectedStatus, note);
              onClose();
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {impact && impact.newHardConflicts.length > 0
              ? 'Save Anyway (Flag Conflict)'
              : 'Save Change'}
          </button>
        </div>
      </div>
    </div>
  );
};

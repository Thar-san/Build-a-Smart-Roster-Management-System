import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  ShieldAlert,
  UserCheck,
  Zap,
} from 'lucide-react';
import type {
  AppState,
  LeaveType,
  MonthlyRoster,
} from '../types/roster';
import { getDaysInMonth } from '../engine/calendar';
import { simulateLeaveChange } from '../engine/changeHandler';

interface ChangeSimulatorViewProps {
  state: AppState;
  roster: MonthlyRoster;
  onApplyLeave: (
    employeeId: string,
    startDate: string,
    endDate: string,
    leaveType: LeaveType,
    reason: string
  ) => void;
  onAssignBackup: (
    date: string,
    brandId: string,
    processId: string,
    backupEmployeeId: string,
    coveringForId?: string
  ) => void;
}

export const ChangeSimulatorView: React.FC<ChangeSimulatorViewProps> = ({
  state,
  roster,
  onApplyLeave,
  onAssignBackup,
}) => {
  const days = useMemo(() => getDaysInMonth(roster.month), [roster.month]);
  const defaultStart = days[13] || days[0];
  const defaultEnd = days[14] || days[0];

  const [employeeId, setEmployeeId] = useState<string>(state.employees[3]?.id || state.employees[0]?.id);
  const [startDate, setStartDate] = useState<string>(defaultStart);
  const [endDate, setEndDate] = useState<string>(defaultEnd);
  const [leaveType, setLeaveType] = useState<LeaveType>('SICK_LEAVE');
  const [reason, setReason] = useState<string>('Emergency medical leave');
  const [appliedBanner, setAppliedBanner] = useState<string>('');

  const impact = useMemo(() => {
    if (!employeeId || !startDate || !endDate || startDate > endDate) return null;
    return simulateLeaveChange(state, roster, employeeId, startDate, endDate, leaveType, reason);
  }, [state, roster, employeeId, startDate, endDate, leaveType, reason]);

  const applyPreset = (preset: 'SINGLE' | 'MULTI_3' | 'MULTI_BRAND') => {
    setAppliedBanner('');
    if (preset === 'SINGLE') {
      // emp-4 handles Velvet Glow (single-resource, 365d CS!)
      setEmployeeId('emp-4');
      setStartDate(`${roster.month}-14`);
      setEndDate(`${roster.month}-15`);
      setLeaveType('SICK_LEAVE');
      setReason('Single-resource brand employee emergency leave');
    } else if (preset === 'MULTI_3') {
      // emp-28 is 1 of 3 on NovaTech Flagship
      setEmployeeId('emp-28');
      setStartDate(`${roster.month}-17`);
      setEndDate(`${roster.month}-18`);
      setLeaveType('PLANNED_LEAVE');
      setReason('1 of 3 flagship brand employees takes leave');
    } else {
      // emp-34 handles BOTH CraftDesk and Prism Home
      setEmployeeId('emp-34');
      setStartDate(`${roster.month}-21`);
      setEndDate(`${roster.month}-22`);
      setLeaveType('COMP_OFF');
      setReason('Multi-brand employee requests comp-off');
    }
  };

  const empMap = useMemo(() => new Map(state.employees.map((e) => [e.id, e])), [state.employees]);
  const selectedEmp = empMap.get(employeeId);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600">
              <FlaskConical className="h-5 w-5" />
              <h2 className="text-base font-semibold text-slate-900">
                Post-Generation Change Impact Simulator
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Test leave requests or sudden unavailability without rebuilding the entire roster.
              See exact blast radius across single-resource, multi-resource, and multi-brand accounts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => applyPreset('SINGLE')}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              <Zap className="h-3.5 w-3.5" />
              Single-Resource Brand
            </button>
            <button
              onClick={() => applyPreset('MULTI_3')}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
            >
              <Zap className="h-3.5 w-3.5" />
              1 of 3 on Flagship Brand
            </button>
            <button
              onClick={() => applyPreset('MULTI_BRAND')}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-medium text-violet-800 hover:bg-violet-100"
            >
              <Zap className="h-3.5 w-3.5" />
              Multi-Brand Employee
            </button>
          </div>
        </div>

        {/* Inputs */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Employee
            </label>
            <select
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value);
                setAppliedBanner('');
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              {state.employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.role === 'POD_LEAD' ? 'Lead' : 'Agent'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              min={days[0]}
              max={days[days.length - 1]}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              max={days[days.length - 1]}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Leave Type
            </label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as LeaveType)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="SICK_LEAVE">Sick / Emergency</option>
              <option value="PLANNED_LEAVE">Planned Leave</option>
              <option value="COMP_OFF">Comp-Off</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for leave change..."
            className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
          <button
            onClick={() => {
              onApplyLeave(employeeId, startDate, endDate, leaveType, reason);
              setAppliedBanner(
                `Applied ${leaveType.replace('_', ' ')} for ${selectedEmp?.name} (${startDate} to ${endDate}). Existing roster preserved!`
              );
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
          >
            Apply Change to Active Roster
          </button>
        </div>

        {appliedBanner && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {appliedBanner}
          </div>
        )}
      </div>

      {/* Before / After Diff */}
      {impact && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Coverage Rate Impact
            </span>
            <div className="mt-2 flex items-center gap-3">
              <span className="text-2xl font-bold text-slate-700">
                {impact.before.coverageRate}%
              </span>
              <ArrowRight className="h-5 w-5 text-slate-400" />
              <span
                className={`text-2xl font-bold ${
                  impact.after.coverageRate < impact.before.coverageRate
                    ? 'text-rose-600'
                    : 'text-emerald-600'
                }`}
              >
                {impact.after.coverageRate}%
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Evaluated across {impact.affectedDates.length} day(s)
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Hard Conflicts Delta
            </span>
            <div className="mt-2 flex items-center gap-3">
              <span className="text-2xl font-bold text-slate-700">
                {impact.before.hardCount}
              </span>
              <ArrowRight className="h-5 w-5 text-slate-400" />
              <span
                className={`text-2xl font-bold ${
                  impact.newHardConflicts.length > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {impact.after.hardCount}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              +{impact.newHardConflicts.length} new mandatory conflict(s)
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Gap Slots Delta
            </span>
            <div className="mt-2 flex items-center gap-3">
              <span className="text-2xl font-bold text-slate-700">
                {impact.before.gapSlots}
              </span>
              <ArrowRight className="h-5 w-5 text-slate-400" />
              <span
                className={`text-2xl font-bold ${
                  impact.after.gapSlots > impact.before.gapSlots
                    ? 'text-rose-600'
                    : 'text-emerald-600'
                }`}
              >
                {impact.after.gapSlots}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Understaffed slots: {impact.before.understaffedSlots} →{' '}
              {impact.after.understaffedSlots}
            </p>
          </div>
        </div>
      )}

      {/* Newly Introduced Conflicts List */}
      {impact && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">
              {impact.newHardConflicts.length > 0
                ? `Blast Radius: ${impact.newHardConflicts.length} New Mandatory Conflict(s) Identified`
                : 'No New Coverage Gaps Introduced'}
            </h3>
          </div>
          {impact.newHardConflicts.length === 0 ? (
            <div className="flex items-center gap-3 px-5 py-8 text-sm text-emerald-700">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <div>
                <p className="font-semibold">Safe to approve without backup!</p>
                <p className="text-xs text-slate-600">
                  Remaining team members (or non-operating days) absorb {selectedEmp?.name}'s
                  absence cleanly.
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {impact.newHardConflicts.map((c) => (
                <div key={c.id} className="px-5 py-3.5">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium text-slate-900">{c.message}</p>
                      <p className="text-xs text-slate-600">{c.explanation}</p>
                      {c.brandId && c.processId && c.suggestions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                            Recommended backup:
                          </span>
                          {c.suggestions.slice(0, 3).map((s) => (
                            <button
                              key={s.employeeId}
                              onClick={() => {
                                onAssignBackup(
                                  c.date,
                                  c.brandId!,
                                  c.processId!,
                                  s.employeeId,
                                  employeeId
                                );
                                setAppliedBanner(
                                  `Assigned ${s.employeeName} to cover ${c.date} without rebuilding roster.`
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                            >
                              + {s.employeeName} ({s.reason})
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Why targeted backup cover?</strong> When a single-resource brand owner goes on
          emergency leave after a roster is published, regenerating the whole month would disrupt
          33 other employees' confirmed plans. RosterFlow flags the exact gap and lets the ops
          manager patch it with a ranked cross-trained backup in one click.
        </p>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Building2,
  Cpu,
  Layers,
  User,
  Users,
  Search,
  AlertCircle,
  CheckCircle2,
  UserPlus,
} from 'lucide-react';
import type {
  AppState,
  DayStatus,
  MonthlyRoster,
  RosterViewMode,
  ValidationResult,
} from '../types/roster';
import { coverageKey, rosterEntryKey } from '../types/roster';
import {
  CALENDAR_BADGE,
  DAY_NAMES_SHORT,
  getDayOfWeek,
  getDaysInMonth,
  getHolidayMap,
} from '../engine/calendar';
import { isSingleResourceBrand } from '../engine/validator';
import { STATUS_META } from './statusStyles';

interface RosterWorkspaceProps {
  state: AppState;
  roster: MonthlyRoster;
  validation: ValidationResult;
  viewMode: RosterViewMode;
  onChangeViewMode: (mode: RosterViewMode) => void;
  selectedBrandId: string;
  onSelectBrandId: (id: string) => void;
  onEditCell: (employeeId: string, date: string) => void;
  onRemoveBackup: (overrideId: string) => void;
}

export const RosterWorkspace: React.FC<RosterWorkspaceProps> = ({
  state,
  roster,
  validation,
  viewMode,
  onChangeViewMode,
  selectedBrandId,
  onSelectBrandId,
  onEditCell,
  onRemoveBackup,
}) => {
  const [search, setSearch] = useState('');
  const [selectedPodId, setSelectedPodId] = useState<string>(state.pods[0]?.id ?? '');
  const [selectedProcessId, setSelectedProcessId] = useState<string>(state.processes[0]?.id ?? '');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(state.employees[0]?.id ?? '');

  const days = useMemo(() => getDaysInMonth(roster.month), [roster.month]);
  const holidayMap = useMemo(() => getHolidayMap(state.holidays), [state.holidays]);
  const brandMap = useMemo(() => new Map(state.brands.map((b) => [b.id, b])), [state.brands]);
  const procMap = useMemo(() => new Map(state.processes.map((p) => [p.id, p])), [state.processes]);
  const empMap = useMemo(() => new Map(state.employees.map((e) => [e.id, e])), [state.employees]);

  const effectiveBrandId = selectedBrandId || state.brands[0]?.id || '';

  const tabs: Array<{ id: RosterViewMode; label: string; icon: React.ReactNode }> = [
    { id: 'COMPANY', label: 'Company-wide', icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'POD', label: 'Pod-wise', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'BRAND', label: 'Brand-wise', icon: <Building2 className="h-3.5 w-3.5" /> },
    { id: 'PROCESS', label: 'Process-wise', icon: <Cpu className="h-3.5 w-3.5" /> },
    { id: 'EMPLOYEE', label: 'Employee-wise', icon: <User className="h-3.5 w-3.5" /> },
  ];

  // Quick lookup for backup overrides per employee+date
  const backupsByEmpDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const ov of roster.backupOverrides) {
      const k = rosterEntryKey(ov.employeeId, ov.date);
      map.set(k, (map.get(k) || 0) + 1);
    }
    return map;
  }, [roster.backupOverrides]);

  const renderEmployeeGrid = (employees: typeof state.employees, groupByPod = false) => {
    const filtered = employees.filter((e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.role.toLowerCase().includes(search.toLowerCase())
    );

    const groups = groupByPod
      ? state.pods
          .map((pod) => ({
            pod,
            members: filtered.filter((e) => e.podId === pod.id),
          }))
          .filter((g) => g.members.length > 0)
      : [{ pod: null, members: filtered }];

    return (
      <div className="overflow-x-auto roster-scroll rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-max min-w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 text-slate-600">
              <th className="sticky left-0 z-20 min-w-[210px] border-b border-r border-slate-200 bg-slate-50 px-3 py-2 text-left font-semibold">
                Employee & Brands
              </th>
              <th className="sticky left-[210px] z-20 min-w-[68px] border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-center font-semibold">
                W / WO
              </th>
              {days.map((d) => {
                const dow = getDayOfWeek(d);
                const isSun = dow === 0;
                const hol = holidayMap.get(d);
                const dayNum = Number(d.slice(-2));
                return (
                  <th
                    key={d}
                    title={hol ? `${d} — ${hol.name}` : d}
                    className={`min-w-[34px] border-b border-r border-slate-200 px-1 py-1.5 text-center font-medium ${
                      hol
                        ? 'bg-sky-100 text-sky-800'
                        : isSun
                          ? 'bg-slate-100 text-slate-700'
                          : ''
                    }`}
                  >
                    <div className="text-[10px] leading-tight text-slate-400">
                      {DAY_NAMES_SHORT[dow].slice(0, 2)}
                    </div>
                    <div className="font-semibold leading-tight">{dayNum}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <React.Fragment key={group.pod?.id || 'all'}>
                {group.pod && (
                  <tr className="bg-slate-100/80">
                    <td
                      colSpan={days.length + 2}
                      className="sticky left-0 border-b border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700"
                    >
                      <span
                        className="mr-2 inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: group.pod.color }}
                      />
                      {group.pod.name} — {group.pod.description} ({group.members.length} employees)
                    </td>
                  </tr>
                )}
                {group.members.map((emp) => {
                  const stats = validation.employeeStats[emp.id];
                  const empBrandNames = Array.from(
                    new Set(
                      state.allocations
                        .filter((a) => a.employeeId === emp.id)
                        .map((a) => brandMap.get(a.brandId)?.name || a.brandId)
                    )
                  );
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/60">
                      <td className="sticky left-0 z-10 border-b border-r border-slate-200 bg-white px-3 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedEmployeeId(emp.id);
                              onChangeViewMode('EMPLOYEE');
                            }}
                            className="font-medium text-slate-900 hover:text-indigo-600 text-left"
                          >
                            {emp.name}
                          </button>
                          {emp.role === 'POD_LEAD' && (
                            <span className="rounded bg-indigo-100 px-1 py-0.5 text-[9px] font-bold text-indigo-700">
                              LEAD
                            </span>
                          )}
                        </div>
                        <p className="truncate max-w-[190px] text-[10px] text-slate-400">
                          {empBrandNames.length > 0 ? empBrandNames.join(', ') : 'Pod escalation buffer'}
                        </p>
                      </td>
                      <td className="sticky left-[210px] z-10 border-b border-r border-slate-200 bg-white px-2 py-1.5 text-center text-[10px] font-medium text-slate-600">
                        {stats ? `${stats.workDays}/${stats.weeklyOffs}` : '-'}
                      </td>
                      {days.map((d) => {
                        const entry = roster.entries[rosterEntryKey(emp.id, d)];
                        const status: DayStatus = entry?.status ?? 'WORK';
                        const meta = STATUS_META[status];
                        const hasBackup = backupsByEmpDate.has(rosterEntryKey(emp.id, d));
                        const isManual = entry?.source === 'MANUAL';
                        return (
                          <td
                            key={d}
                            onClick={() => onEditCell(emp.id, d)}
                            title={`${emp.name} · ${d}: ${meta.label}${entry?.note ? ` (${entry.note})` : ''}${hasBackup ? ' [Covering backup]' : ''}${isManual ? ' [Manual edit]' : ''}`}
                            className={`relative cursor-pointer border-b border-r border-slate-200/80 p-0 text-center transition ${meta.cell}`}
                          >
                            <div className="flex h-8 w-full items-center justify-center text-[10px] font-semibold">
                              {meta.code}
                            </div>
                            {hasBackup && (
                              <span
                                className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-indigo-600"
                                title="Providing temporary backup cover"
                              />
                            )}
                            {isManual && (
                              <span
                                className="absolute bottom-0.5 right-0.5 h-1 w-1 rounded-full bg-amber-600"
                                title="Manually edited"
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // --- Brand-wise view ---
  const renderBrandView = () => {
    const brand = brandMap.get(effectiveBrandId);
    if (!brand) return null;
    const isSingle = isSingleResourceBrand(state, brand.id);
    const rules = state.brandProcessRules.filter((r) => r.brandId === brand.id);
    const assignedEmpIds = Array.from(
      new Set(state.allocations.filter((a) => a.brandId === brand.id).map((a) => a.employeeId))
    );
    const brandBackups = roster.backupOverrides.filter((ov) => ov.brandId === brand.id);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={effectiveBrandId}
              onChange={(e) => onSelectBrandId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900"
            >
              {state.brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({isSingleResourceBrand(state, b.id) ? 'Single-Resource' : 'Multi-Resource'})
                </option>
              ))}
            </select>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isSingle ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-700'
              }`}
            >
              {isSingle ? 'Single-Resource (1 employee)' : `Multi-Resource (${assignedEmpIds.length} employees)`}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
              {state.pods.find((p) => p.id === brand.podId)?.name}
            </span>
          </div>
          <div className="text-xs text-slate-500">
            Click any employee cell to edit schedule & preview live brand impact.
          </div>
        </div>

        {/* Process Coverage Matrix */}
        <div className="overflow-x-auto roster-scroll rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700">
            Daily Process Coverage Matrix (Available / Required)
          </div>
          <table className="w-max min-w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600">
                <th className="sticky left-0 z-10 min-w-[210px] border-b border-r border-slate-200 bg-slate-50 px-3 py-2 text-left font-semibold">
                  Process & Calendar Rule
                </th>
                {days.map((d) => {
                  const dow = getDayOfWeek(d);
                  const hol = holidayMap.get(d);
                  return (
                    <th
                      key={d}
                      className={`min-w-[36px] border-b border-r border-slate-200 px-1 py-1 text-center ${
                        hol ? 'bg-sky-100 text-sky-800' : dow === 0 ? 'bg-slate-100' : ''
                      }`}
                    >
                      <div className="text-[9px] text-slate-400">{DAY_NAMES_SHORT[dow].slice(0, 2)}</div>
                      <div className="font-semibold">{Number(d.slice(-2))}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => {
                const proc = procMap.get(r.processId);
                return (
                  <tr key={r.id}>
                    <td className="sticky left-0 z-10 border-b border-r border-slate-200 bg-white px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: proc?.color || '#64748b' }}
                        />
                        <span className="font-semibold text-slate-900">{proc?.code}</span>
                        <span className="text-slate-500">{proc?.name}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium">
                          {CALENDAR_BADGE[r.calendar]}
                        </span>
                        <span>Min {r.minStaffDefault}/day</span>
                        {r.minStaffByDayOfWeek && (
                          <span className="text-indigo-600">(+ weekday boost)</span>
                        )}
                      </div>
                    </td>
                    {days.map((d) => {
                      const cov = validation.coverageByKey[coverageKey(brand.id, r.processId, d)];
                      if (!cov || !cov.operating) {
                        return (
                          <td
                            key={d}
                            className="border-b border-r border-slate-200 bg-slate-50 text-center text-[10px] text-slate-300"
                            title="Not operating"
                          >
                            —
                          </td>
                        );
                      }
                      const cellClass =
                        cov.status === 'OK'
                          ? 'bg-emerald-50 text-emerald-700'
                          : cov.status === 'UNDERSTAFFED'
                            ? 'bg-amber-100 text-amber-900 font-bold'
                            : 'bg-rose-100 text-rose-800 font-bold';
                      return (
                        <td
                          key={d}
                          title={`${proc?.code} on ${d}: ${cov.availableCount}/${cov.required} available${cov.backupEmployeeIds.length ? ` (incl. ${cov.backupEmployeeIds.length} backup)` : ''}`}
                          className={`border-b border-r border-slate-200 text-center text-[10px] ${cellClass}`}
                        >
                          {cov.availableCount}/{cov.required}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Assigned Employees Table */}
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Assigned Team Schedules for {brand.name}
          </h3>
          {renderEmployeeGrid(
            state.employees.filter((e) => assignedEmpIds.includes(e.id)),
            false
          )}
        </div>

        {/* Active Backup Overrides for this Brand */}
        {brandBackups.length > 0 && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
              <UserPlus className="h-3.5 w-3.5" />
              Active Temporary Backup Overrides ({brandBackups.length})
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {brandBackups.map((ov) => (
                <div
                  key={ov.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs"
                >
                  <span className="font-medium text-slate-900">
                    {empMap.get(ov.employeeId)?.name}
                  </span>
                  <span className="text-slate-500">
                    covers {procMap.get(ov.processId)?.code} on {ov.date}
                  </span>
                  <button
                    onClick={() => onRemoveBackup(ov.id)}
                    className="text-rose-600 hover:text-rose-800 font-semibold"
                    title="Remove backup override"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- Process-wise view ---
  const renderProcessView = () => {
    const proc = procMap.get(selectedProcessId) || state.processes[0];
    const rules = state.brandProcessRules.filter((r) => r.processId === proc.id);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
          {state.processes.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedProcessId(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                proc.id === p.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {p.code} — {p.name}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto roster-scroll rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-max min-w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600">
                <th className="sticky left-0 z-10 min-w-[210px] border-b border-r border-slate-200 bg-slate-50 px-3 py-2 text-left font-semibold">
                  Brand ({rules.length} active)
                </th>
                <th className="min-w-[85px] border-b border-r border-slate-200 px-2 py-2 text-center font-semibold">
                  Rule
                </th>
                {days.map((d) => (
                  <th
                    key={d}
                    className={`min-w-[34px] border-b border-r border-slate-200 px-1 py-1 text-center ${
                      holidayMap.has(d)
                        ? 'bg-sky-100 text-sky-800'
                        : getDayOfWeek(d) === 0
                          ? 'bg-slate-100'
                          : ''
                    }`}
                  >
                    <div className="text-[9px] text-slate-400">
                      {DAY_NAMES_SHORT[getDayOfWeek(d)].slice(0, 2)}
                    </div>
                    <div className="font-semibold">{Number(d.slice(-2))}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => {
                const brand = brandMap.get(r.brandId);
                if (!brand) return null;
                return (
                  <tr key={r.id} className="hover:bg-slate-50/50">
                    <td className="sticky left-0 z-10 border-b border-r border-slate-200 bg-white px-3 py-1.5">
                      <button
                        onClick={() => {
                          onSelectBrandId(brand.id);
                          onChangeViewMode('BRAND');
                        }}
                        className="font-medium text-slate-900 hover:text-indigo-600 text-left"
                      >
                        {brand.name}
                      </button>
                      <div className="text-[10px] text-slate-400">
                        {isSingleResourceBrand(state, brand.id) ? 'Single-resource' : 'Multi-resource'}
                      </div>
                    </td>
                    <td className="border-b border-r border-slate-200 px-2 py-1 text-center text-[10px] font-medium text-slate-600">
                      {CALENDAR_BADGE[r.calendar]}
                    </td>
                    {days.map((d) => {
                      const cov = validation.coverageByKey[coverageKey(brand.id, proc.id, d)];
                      if (!cov || !cov.operating) {
                        return (
                          <td
                            key={d}
                            className="border-b border-r border-slate-200 bg-slate-50 text-center text-[10px] text-slate-300"
                          >
                            —
                          </td>
                        );
                      }
                      const cls =
                        cov.status === 'OK'
                          ? 'bg-emerald-50 text-emerald-700'
                          : cov.status === 'UNDERSTAFFED'
                            ? 'bg-amber-100 text-amber-900 font-bold'
                            : 'bg-rose-100 text-rose-800 font-bold';
                      return (
                        <td
                          key={d}
                          className={`border-b border-r border-slate-200 text-center text-[10px] ${cls}`}
                        >
                          {cov.availableCount}/{cov.required}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // --- Employee-wise view ---
  const renderEmployeeView = () => {
    const emp = empMap.get(selectedEmployeeId) || state.employees[0];
    const stats = validation.employeeStats[emp.id];
    const pod = state.pods.find((p) => p.id === emp.podId);
    const allocs = state.allocations.filter((a) => a.employeeId === emp.id);
    const empConflicts = validation.conflicts.filter((c) => c.employeeId === emp.id);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={emp.id}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900"
            >
              {state.employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.role === 'POD_LEAD' ? 'Pod Lead' : 'Specialist'})
                </option>
              ))}
            </select>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">
              {pod?.name}
            </span>
            <span className="text-xs text-slate-500">
              Pattern: <strong>{emp.weeklyOffPattern}</strong> · Prefers:{' '}
              <strong>
                {emp.preferredWeeklyOffDays.map((d) => DAY_NAMES_SHORT[d]).join(', ') || 'None'}
              </strong>
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allocs.map((a) => (
              <span
                key={a.id}
                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
              >
                {brandMap.get(a.brandId)?.name} ·{' '}
                <span className="text-indigo-600">{procMap.get(a.processId)?.code}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Employee KPI Strip */}
        {stats && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
            {[
              { label: 'Working Days', val: stats.workDays, color: 'text-emerald-700' },
              { label: 'Weekly Offs', val: stats.weeklyOffs, color: 'text-slate-700' },
              { label: 'Public Holidays', val: stats.publicHolidays, color: 'text-sky-700' },
              { label: 'Planned Leaves', val: stats.plannedLeaves, color: 'text-amber-700' },
              { label: 'Comp-Offs', val: stats.compOffs, color: 'text-violet-700' },
              { label: 'Max Streak', val: `${stats.maxConsecutiveWork}d`, color: stats.maxConsecutiveWork > 6 ? 'text-rose-600' : 'text-slate-700' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center shadow-xs"
              >
                <div className={`text-lg font-bold ${item.color}`}>{item.val}</div>
                <div className="text-[11px] text-slate-500">{item.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Calendar Grid */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-slate-500">
            {DAY_NAMES_SHORT.map((dn) => (
              <div key={dn}>{dn}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: getDayOfWeek(days[0]) }).map((_, i) => (
              <div key={`pad-${i}`} className="h-16 rounded-lg bg-slate-50/50" />
            ))}
            {days.map((d) => {
              const entry = roster.entries[rosterEntryKey(emp.id, d)];
              const st: DayStatus = entry?.status ?? 'WORK';
              const meta = STATUS_META[st];
              const hol = holidayMap.get(d);
              return (
                <button
                  key={d}
                  onClick={() => onEditCell(emp.id, d)}
                  className={`flex h-16 flex-col justify-between rounded-lg border p-2 text-left transition hover:ring-2 hover:ring-indigo-400 ${meta.bg} ${meta.border}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{Number(d.slice(-2))}</span>
                    <span className={`text-[10px] font-bold ${meta.text}`}>{meta.code}</span>
                  </div>
                  <div className="truncate text-[10px] text-slate-600">
                    {hol ? hol.name : meta.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Employee-specific notices */}
        {empConflicts.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              Schedule Flags Involving {emp.name}
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
              {empConflicts.map((c) => (
                <li key={c.id} className="flex items-start gap-2">
                  <span
                    className={`mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      c.severity === 'HARD'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.severity}
                  </span>
                  <span>
                    <strong>{c.message}</strong> — {c.explanation}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* View Switcher + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => onChangeViewMode(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {(viewMode === 'COMPANY' || viewMode === 'POD') && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter employees..."
                className="rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
        {(['WORK', 'WEEKLY_OFF', 'PUBLIC_HOLIDAY', 'PLANNED_LEAVE', 'COMP_OFF', 'SICK_LEAVE'] as DayStatus[]).map(
          (st) => {
            const m = STATUS_META[st];
            return (
              <span key={st} className="inline-flex items-center gap-1">
                <span className={`inline-flex h-4 w-6 items-center justify-center rounded border text-[9px] font-bold ${m.bg} ${m.text} ${m.border}`}>
                  {m.code}
                </span>
                {m.label}
              </span>
            );
          }
        )}
        <span className="ml-auto inline-flex items-center gap-1 text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Click any cell to edit with live impact check
        </span>
      </div>

      {/* Active View Body */}
      {viewMode === 'COMPANY' && renderEmployeeGrid(state.employees, true)}
      {viewMode === 'POD' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {state.pods.map((p) => {
              const lead = empMap.get(p.leadId);
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPodId(p.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    selectedPodId === p.id
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {p.name} {lead ? `(${lead.name.split(' ')[0]})` : ''}
                </button>
              );
            })}
          </div>
          {renderEmployeeGrid(
            state.employees.filter((e) => e.podId === selectedPodId),
            false
          )}
        </div>
      )}
      {viewMode === 'BRAND' && renderBrandView()}
      {viewMode === 'PROCESS' && renderProcessView()}
      {viewMode === 'EMPLOYEE' && renderEmployeeView()}
    </div>
  );
};

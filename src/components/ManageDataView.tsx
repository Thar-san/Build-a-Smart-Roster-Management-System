import React, { useState } from 'react';
import {
  Building2,
  CalendarDays,
  Link2,
  Plus,
  Trash2,
  Users,
  Check,
  X,
} from 'lucide-react';
import type {
  AppState,
  Brand,
  BrandProcessRule,
  Employee,
  LeaveRequest,
  OperatingCalendar,
  PublicHoliday,
} from '../types/roster';
import { CALENDAR_LABELS, DAY_NAMES_SHORT } from '../engine/calendar';
import { isSingleResourceBrand } from '../engine/validator';

interface ManageDataViewProps {
  state: AppState;
  onAddEmployee: (emp: Employee) => void;
  onRemoveEmployee: (empId: string) => void;
  onAddBrand: (brand: Brand, defaultRules: BrandProcessRule[]) => void;
  onUpdateRule: (rule: BrandProcessRule) => void;
  onAddAllocation: (employeeId: string, brandId: string, processId: string) => void;
  onRemoveAllocation: (allocId: string) => void;
  onAddHoliday: (h: PublicHoliday) => void;
  onRemoveHoliday: (id: string) => void;
  onAddLeave: (l: LeaveRequest) => void;
  onUpdateLeaveStatus: (id: string, status: LeaveRequest['status']) => void;
  onRemoveLeave: (id: string) => void;
}

type ManageTab = 'EMPLOYEES' | 'BRANDS' | 'ALLOCATIONS' | 'HOLIDAYS_LEAVES';

export const ManageDataView: React.FC<ManageDataViewProps> = ({
  state,
  onAddEmployee,
  onRemoveEmployee,
  onAddBrand,
  onUpdateRule,
  onAddAllocation,
  onRemoveAllocation,
  onAddHoliday,
  onRemoveHoliday,
  onAddLeave,
  onUpdateLeaveStatus,
  onRemoveLeave,
}) => {
  const [tab, setTab] = useState<ManageTab>('EMPLOYEES');

  // New employee form state
  const [empName, setEmpName] = useState('');
  const [empPod, setEmpPod] = useState(state.pods[0]?.id ?? '');
  const [empRole, setEmpRole] = useState<'AGENT' | 'POD_LEAD'>('AGENT');
  const [empPrefDay, setEmpPrefDay] = useState(0);

  // New brand form state
  const [brandName, setBrandName] = useState('');
  const [brandPod, setBrandPod] = useState(state.pods[0]?.id ?? '');
  const [brandCal, setBrandCal] = useState<OperatingCalendar>('NO_SUN_NO_HOLIDAYS');

  // New allocation form state
  const [allocEmp, setAllocEmp] = useState(state.employees[0]?.id ?? '');
  const [allocBrand, setAllocBrand] = useState(state.brands[0]?.id ?? '');
  const [allocProc, setAllocProc] = useState(state.processes[0]?.id ?? '');

  // Holiday form state
  const [holDate, setHolDate] = useState('2026-12-31');
  const [holName, setHolName] = useState('');

  // Leave form state
  const [lvEmp, setLvEmp] = useState(state.employees[0]?.id ?? '');
  const [lvStart, setLvStart] = useState('2026-12-15');
  const [lvEnd, setLvEnd] = useState('2026-12-15');
  const [lvType, setLvType] = useState<LeaveRequest['type']>('PLANNED_LEAVE');
  const [lvReason, setLvReason] = useState('');

  const tabs: Array<{ id: ManageTab; label: string; icon: React.ReactNode }> = [
    { id: 'EMPLOYEES', label: `Employees (${state.employees.length})`, icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'BRANDS', label: `Brands & Rules (${state.brands.length})`, icon: <Building2 className="h-3.5 w-3.5" /> },
    { id: 'ALLOCATIONS', label: `Allocations (${state.allocations.length})`, icon: <Link2 className="h-3.5 w-3.5" /> },
    { id: 'HOLIDAYS_LEAVES', label: `Holidays & Leaves`, icon: <CalendarDays className="h-3.5 w-3.5" /> },
  ];

  const empMap = new Map(state.employees.map((e) => [e.id, e]));
  const brandMap = new Map(state.brands.map((b) => [b.id, b]));
  const procMap = new Map(state.processes.map((p) => [p.id, p]));
  const podMap = new Map(state.pods.map((p) => [p.id, p]));

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Employees Tab */}
      {tab === 'EMPLOYEES' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Name</label>
              <input
                type="text"
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                placeholder="e.g. Kabir Malhotra"
                className="mt-1 block w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Pod</label>
              <select
                value={empPod}
                onChange={(e) => setEmpPod(e.target.value)}
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {state.pods.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Role</label>
              <select
                value={empRole}
                onChange={(e) => setEmpRole(e.target.value as 'AGENT' | 'POD_LEAD')}
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                <option value="AGENT">Specialist</option>
                <option value="POD_LEAD">Pod Lead</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Pref. Weekly Off</label>
              <select
                value={empPrefDay}
                onChange={(e) => setEmpPrefDay(Number(e.target.value))}
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {DAY_NAMES_SHORT.map((dn, i) => (
                  <option key={dn} value={i}>{dn}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => {
                if (!empName.trim()) return;
                onAddEmployee({
                  id: `emp-${Date.now()}`,
                  name: empName.trim(),
                  email: `${empName.trim().toLowerCase().replace(/\s+/g, '.')}@datastraw.demo`,
                  role: empRole,
                  podId: empPod,
                  weeklyOffCount: 1,
                  preferredWeeklyOffDays: [empPrefDay],
                  weeklyOffPattern: 'ROTATING',
                  fixedWeeklyOffDays: [empPrefDay],
                  skills: ['cs', 'acc', 'ndr'],
                  maxBrands: 2,
                });
                setEmpName('');
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add Employee
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Employee</th>
                  <th className="px-4 py-2.5 font-semibold">Pod</th>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold">WO Pattern & Pref</th>
                  <th className="px-4 py-2.5 font-semibold">Assigned Brands</th>
                  <th className="px-4 py-2.5 font-semibold">Skills</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.employees.map((e) => {
                  const brandCount = new Set(
                    state.allocations.filter((a) => a.employeeId === e.id).map((a) => a.brandId)
                  ).size;
                  return (
                    <tr key={e.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 font-medium text-slate-900">{e.name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{podMap.get(e.podId)?.name}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            e.role === 'POD_LEAD'
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {e.role === 'POD_LEAD' ? 'POD LEAD' : 'AGENT'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {e.weeklyOffPattern} ·{' '}
                        {e.preferredWeeklyOffDays.map((d) => DAY_NAMES_SHORT[d]).join('/')}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{brandCount}</td>
                      <td className="px-4 py-2.5 text-[10px] uppercase text-slate-500">
                        {e.skills.join(', ')}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => onRemoveEmployee(e.id)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Remove employee"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Brands & Rules Tab */}
      {tab === 'BRANDS' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Brand Name</label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. Solstice Care"
                className="mt-1 block w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Pod</label>
              <select
                value={brandPod}
                onChange={(e) => setBrandPod(e.target.value)}
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {state.pods.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Default Calendar</label>
              <select
                value={brandCal}
                onChange={(e) => setBrandCal(e.target.value as OperatingCalendar)}
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {(Object.keys(CALENDAR_LABELS) as OperatingCalendar[]).map((c) => (
                  <option key={c} value={c}>{CALENDAR_LABELS[c]}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => {
                if (!brandName.trim()) return;
                const bid = `brand-${Date.now()}`;
                onAddBrand(
                  {
                    id: bid,
                    name: brandName.trim(),
                    podId: brandPod,
                    defaultCalendar: brandCal,
                    tier: 'STANDARD',
                    active: true,
                  },
                  [
                    {
                      id: `rule-${Date.now()}-cs`,
                      brandId: bid,
                      processId: 'cs',
                      calendar: brandCal,
                      minStaffDefault: 1,
                      required: true,
                    },
                    {
                      id: `rule-${Date.now()}-acc`,
                      brandId: bid,
                      processId: 'acc',
                      calendar: 'NO_SUN_NO_HOLIDAYS',
                      minStaffDefault: 1,
                      required: true,
                    },
                  ]
                );
                setBrandName('');
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add Brand
            </button>
          </div>

          <div className="space-y-3">
            {state.brands.map((b) => {
              const rules = state.brandProcessRules.filter((r) => r.brandId === b.id);
              const single = isSingleResourceBrand(state, b.id);
              return (
                <div key={b.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{b.name}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {podMap.get(b.podId)?.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          single ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {single ? 'Single-Resource' : 'Multi-Resource'}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {rules.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-slate-800">
                          {procMap.get(r.processId)?.code}
                        </span>
                        <select
                          value={r.calendar}
                          onChange={(e) =>
                            onUpdateRule({ ...r, calendar: e.target.value as OperatingCalendar })
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px]"
                        >
                          <option value="365_DAYS">365 Days</option>
                          <option value="NO_PUBLIC_HOLIDAYS">No PH</option>
                          <option value="NO_SUN_NO_HOLIDAYS">No Sun/PH</option>
                        </select>
                        <label className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                          Min
                          <input
                            type="number"
                            min={1}
                            max={5}
                            value={r.minStaffDefault}
                            onChange={(e) =>
                              onUpdateRule({ ...r, minStaffDefault: Math.max(1, Number(e.target.value)) })
                            }
                            className="w-10 rounded border border-slate-200 bg-white px-1 py-0.5 text-center text-[11px]"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Allocations Tab */}
      {tab === 'ALLOCATIONS' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Employee</label>
              <select
                value={allocEmp}
                onChange={(e) => setAllocEmp(e.target.value)}
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {state.employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Brand</label>
              <select
                value={allocBrand}
                onChange={(e) => setAllocBrand(e.target.value)}
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {state.brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Process</label>
              <select
                value={allocProc}
                onChange={(e) => setAllocProc(e.target.value)}
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {state.processes.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => onAddAllocation(allocEmp, allocBrand, allocProc)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" /> Assign
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2 font-semibold">Brand</th>
                  <th className="px-4 py-2 font-semibold">Process</th>
                  <th className="px-4 py-2 font-semibold">Assigned Employee</th>
                  <th className="px-4 py-2 text-right font-semibold">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.allocations.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2 font-medium text-slate-900">
                      {brandMap.get(a.brandId)?.name || a.brandId}
                    </td>
                    <td className="px-4 py-2">
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                        {procMap.get(a.processId)?.code || a.processId}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-slate-700">
                      {empMap.get(a.employeeId)?.name || a.employeeId}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        onClick={() => onRemoveAllocation(a.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Holidays & Leaves Tab */}
      {tab === 'HOLIDAYS_LEAVES' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Public Holidays */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">Public Holidays</h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="date"
                value={holDate}
                onChange={(e) => setHolDate(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={holName}
                onChange={(e) => setHolName(e.target.value)}
                placeholder="Holiday name..."
                className="flex-1 min-w-[140px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <button
                onClick={() => {
                  if (!holName.trim() || !holDate) return;
                  onAddHoliday({ id: `hol-${Date.now()}`, date: holDate, name: holName.trim() });
                  setHolName('');
                }}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Add
              </button>
            </div>
            <ul className="divide-y divide-slate-100 text-xs">
              {state.holidays
                .slice()
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((h) => (
                  <li key={h.id} className="flex items-center justify-between py-2">
                    <span>
                      <strong className="text-slate-900">{h.name}</strong>{' '}
                      <span className="text-slate-500">({h.date})</span>
                    </span>
                    <button
                      onClick={() => onRemoveHoliday(h.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          {/* Leaves & Comp-Offs */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">Planned Leaves & Comp-Offs</h3>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={lvEmp}
                onChange={(e) => setLvEmp(e.target.value)}
                className="col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {state.employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
              <input
                type="date"
                value={lvStart}
                onChange={(e) => setLvStart(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <input
                type="date"
                value={lvEnd}
                min={lvStart}
                onChange={(e) => setLvEnd(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <select
                value={lvType}
                onChange={(e) => setLvType(e.target.value as LeaveRequest['type'])}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="PLANNED_LEAVE">Planned Leave</option>
                <option value="COMP_OFF">Comp-Off</option>
                <option value="SICK_LEAVE">Sick Leave</option>
              </select>
              <input
                type="text"
                value={lvReason}
                onChange={(e) => setLvReason(e.target.value)}
                placeholder="Reason..."
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <button
              onClick={() => {
                onAddLeave({
                  id: `leave-${Date.now()}`,
                  employeeId: lvEmp,
                  startDate: lvStart,
                  endDate: lvEnd,
                  type: lvType,
                  status: 'APPROVED',
                  reason: lvReason || 'Added by ops manager',
                });
                setLvReason('');
              }}
              className="w-full rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Add Approved Leave
            </button>

            <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto text-xs roster-scroll">
              {state.leaves.map((l) => (
                <li key={l.id} className="flex items-start justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-medium text-slate-900">
                      {empMap.get(l.employeeId)?.name || l.employeeId}{' '}
                      <span
                        className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          l.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : l.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {l.status}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {l.startDate} to {l.endDate} · {l.type.replace('_', ' ')} — {l.reason}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {l.status === 'PENDING' && (
                      <>
                        <button
                          onClick={() => onUpdateLeaveStatus(l.id, 'APPROVED')}
                          className="rounded bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100"
                          title="Approve"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onUpdateLeaveStatus(l.id, 'REJECTED')}
                          className="rounded bg-rose-50 p-1 text-rose-700 hover:bg-rose-100"
                          title="Reject"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => onRemoveLeave(l.id)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  Layers,
  Building2,
} from 'lucide-react';
import type {
  AppState,
  MonthlyRoster,
  RosterConflict,
  ValidationResult,
} from '../types/roster';
import { formatDayShort } from '../engine/calendar';
import { isSingleResourceBrand } from '../engine/validator';

interface DashboardViewProps {
  state: AppState;
  roster: MonthlyRoster;
  validation: ValidationResult;
  onAssignBackup: (
    date: string,
    brandId: string,
    processId: string,
    backupEmployeeId: string,
    coveringForId?: string
  ) => void;
  onJumpToBrand: (brandId: string) => void;
  onJumpToSimulator: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  roster,
  validation,
  onAssignBackup,
  onJumpToBrand,
  onJumpToSimulator,
}) => {
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'HARD' | 'SOFT'>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const singleResourceCount = useMemo(
    () => state.brands.filter((b) => isSingleResourceBrand(state, b.id)).length,
    [state]
  );
  const multiResourceCount = state.brands.length - singleResourceCount;
  const singlePct = state.brands.length
    ? Math.round((singleResourceCount / state.brands.length) * 100)
    : 0;

  const filteredConflicts = useMemo(() => {
    return validation.conflicts.filter((c) => {
      if (severityFilter !== 'ALL' && c.severity !== severityFilter) return false;
      if (typeFilter !== 'ALL' && c.type !== typeFilter) return false;
      return true;
    });
  }, [validation.conflicts, severityFilter, typeFilter]);

  const conflictBadge = (c: RosterConflict) => {
    if (c.severity === 'HARD') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
          <ShieldAlert className="h-3 w-3" />
          MANDATORY
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
        <Info className="h-3 w-3" />
        PREFERENCE
      </span>
    );
  };

  const brandMap = useMemo(() => new Map(state.brands.map((b) => [b.id, b])), [state.brands]);
  const podMap = useMemo(() => new Map(state.pods.map((p) => [p.id, p])), [state.pods]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Coverage Rate
            </span>
            <CheckCircle2
              className={`h-4 w-4 ${
                validation.coverageRate >= 98 ? 'text-emerald-600' : 'text-amber-500'
              }`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{validation.coverageRate}%</span>
            <span className="text-xs text-slate-500">
              {validation.coveredSlots}/{validation.totalRequiredSlots} slots
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                validation.coverageRate >= 98
                  ? 'bg-emerald-500'
                  : validation.coverageRate >= 92
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
              }`}
              style={{ width: `${validation.coverageRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Hard Conflicts
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${validation.hardCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold ${
                validation.hardCount > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {validation.hardCount}
            </span>
            <span className="text-xs text-slate-500">
              {validation.gapSlots} gaps · {validation.understaffedSlots} understaffed
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">Must resolve or acknowledge before publish</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Team & Pods
            </span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{state.employees.length}</span>
            <span className="text-xs text-slate-500">
              across {state.pods.length} pods
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {validation.softCount} soft preference/fatigue notices
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Brand Staffing Mix
            </span>
            <Building2 className="h-4 w-4 text-violet-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{state.brands.length}</span>
            <span className="text-xs text-slate-500">
              {singleResourceCount} single ({singlePct}%) · {multiResourceCount} multi
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {state.brandProcessRules.length} active brand-process rules
          </p>
        </div>
      </div>

      {/* Main Split: Conflict Center + Side Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Conflict Center */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Conflict Detection & Resolution Center
              </h2>
              <p className="text-xs text-slate-500">
                Distinguishes mandatory client coverage constraints from employee preferences.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                {(['ALL', 'HARD', 'SOFT'] as const).map((sev) => (
                  <button
                    key={sev}
                    onClick={() => setSeverityFilter(sev)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      severityFilter === sev
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sev === 'ALL'
                      ? `All (${validation.conflicts.length})`
                      : sev === 'HARD'
                        ? `Hard (${validation.hardCount})`
                        : `Soft (${validation.softCount})`}
                  </button>
                ))}
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option value="ALL">All Types</option>
                <option value="SINGLE_RESOURCE_EXPOSED">Single-Resource Exposed</option>
                <option value="COVERAGE_GAP">Coverage Gap</option>
                <option value="UNDERSTAFFED">Understaffed</option>
                <option value="MULTI_BRAND_IMPACT">Multi-Brand Impact</option>
                <option value="PREFERENCE_VIOLATION">Preference Violation</option>
                <option value="CONSECUTIVE_WORKDAYS">Consecutive Workdays</option>
              </select>
            </div>
          </div>

          <div className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto roster-scroll">
            {filteredConflicts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                <p className="mt-2 text-sm font-medium text-slate-900">
                  No conflicts match the current filter
                </p>
                <p className="text-xs text-slate-500">
                  All required coverage constraints in this view are satisfied.
                </p>
              </div>
            ) : (
              filteredConflicts.map((c) => {
                const brand = c.brandId ? brandMap.get(c.brandId) : undefined;
                const pod = brand ? podMap.get(brand.podId) : undefined;
                return (
                  <div key={c.id} className="px-5 py-3.5 hover:bg-slate-50/70 transition">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {conflictBadge(c)}
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                            {c.type.replace(/_/g, ' ')}
                          </span>
                          {pod && (
                            <span className="text-[11px] text-slate-500">{pod.name}</span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-900">{c.message}</p>
                        <p className="text-xs text-slate-600">{c.explanation}</p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        {c.brandId && (
                          <button
                            onClick={() => onJumpToBrand(c.brandId!)}
                            className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                          >
                            View Brand →
                          </button>
                        )}
                      </div>
                    </div>

                    {/* One-click Backup Recommendations */}
                    {c.severity === 'HARD' &&
                      c.brandId &&
                      c.processId &&
                      c.suggestions.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                            Assign backup for {formatDayShort(c.date)}:
                          </span>
                          {c.suggestions.slice(0, 3).map((s) => (
                            <button
                              key={s.employeeId}
                              onClick={() =>
                                onAssignBackup(
                                  c.date,
                                  c.brandId!,
                                  c.processId!,
                                  s.employeeId,
                                  c.employeeId
                                )
                              }
                              title={s.reason}
                              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 transition"
                            >
                              + {s.employeeName}
                              {s.samePod && (
                                <span className="text-[10px] text-indigo-500">(Pod)</span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Pod Health + Change Simulator CTA + Audit Log */}
        <div className="space-y-4">
          <div className="rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-indigo-800">
              <Sparkles className="h-4 w-4" />
              <h3 className="text-sm font-semibold">Test Post-Generation Changes</h3>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Simulate emergency leave, planned leave changes, or single-resource absences to see
              exact multi-brand blast radius and apply targeted backup covers without rebuilding the
              entire roster.
            </p>
            <button
              onClick={onJumpToSimulator}
              className="mt-3 w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
            >
              Open Change Impact Simulator →
            </button>
          </div>

          {/* Pod Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Layers className="h-4 w-4 text-slate-500" />
              Operational Pods Summary
            </h3>
            <div className="mt-3 space-y-2.5">
              {state.pods.map((pod) => {
                const podEmpCount = state.employees.filter((e) => e.podId === pod.id).length;
                const podBrands = state.brands.filter((b) => b.podId === pod.id);
                const podBrandIds = new Set(podBrands.map((b) => b.id));
                const podHard = validation.conflicts.filter(
                  (c) => c.severity === 'HARD' && c.brandId && podBrandIds.has(c.brandId)
                ).length;
                const lead = state.employees.find((e) => e.id === pod.leadId);
                return (
                  <div
                    key={pod.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: pod.color }}
                        />
                        <span className="text-xs font-semibold text-slate-900">{pod.name}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Lead: {lead?.name || 'Unassigned'} · {podEmpCount} staff · {podBrands.length} brands
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        podHard === 0
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {podHard === 0 ? 'Healthy' : `${podHard} hard`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Audit Log */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-slate-500" />
              Recent Roster Activity
            </h3>
            <div className="mt-3 max-h-48 space-y-2 overflow-y-auto roster-scroll">
              {roster.changeEvents.length === 0 ? (
                <p className="text-xs text-slate-500">No events logged yet.</p>
              ) : (
                roster.changeEvents.slice(0, 8).map((ev) => (
                  <div key={ev.id} className="border-l-2 border-slate-200 pl-2.5 py-0.5">
                    <p className="text-xs text-slate-800">{ev.summary}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(ev.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · {ev.type.replace('_', ' ')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

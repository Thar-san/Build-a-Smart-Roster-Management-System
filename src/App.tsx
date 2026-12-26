import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Database,
  Download,
  FlaskConical,
  LayoutDashboard,
  RefreshCw,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import type {
  AppState,
  Brand,
  BrandProcessRule,
  DayStatus,
  Employee,
  LeaveRequest,
  LeaveType,
  MonthlyRoster,
  NavSection,
  PublicHoliday,
  RosterViewMode,
} from './types/roster';
import { rosterEntryKey } from './types/roster';
import { buildSeedData, DEFAULT_MONTH } from './data/seed';
import { formatMonthLabel, getDaysInMonth, isDateInRange } from './engine/calendar';
import { generateMonthlyRoster } from './engine/scheduler';
import { validateRoster } from './engine/validator';
import { exportRosterToCsv } from './engine/changeHandler';
import { DashboardView } from './components/DashboardView';
import { RosterWorkspace } from './components/RosterWorkspace';
import { ChangeSimulatorView } from './components/ChangeSimulatorView';
import { ManageDataView } from './components/ManageDataView';
import { CellEditorDrawer } from './components/CellEditorDrawer';

const STORAGE_KEY = 'rosterflow_state_v1';

const AVAILABLE_MONTHS = ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03'];

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.employees) && parsed.employees.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const seed = buildSeedData();
  seed.rosters[DEFAULT_MONTH] = generateMonthlyRoster(seed, DEFAULT_MONTH);
  return seed;
}

export function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [month, setMonth] = useState<string>(DEFAULT_MONTH);
  const [nav, setNav] = useState<NavSection>('DASHBOARD');
  const [viewMode, setViewMode] = useState<RosterViewMode>('COMPANY');
  const [selectedBrandId, setSelectedBrandId] = useState<string>('brand-1');
  const [editingCell, setEditingCell] = useState<{ employeeId: string; date: string } | null>(null);
  const [toast, setToast] = useState<string>('');

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  // Ensure active month always has a generated roster
  const activeRoster: MonthlyRoster = useMemo(() => {
    return state.rosters[month] || generateMonthlyRoster(state, month);
  }, [state, month]);

  const validation = useMemo(() => validateRoster(state, activeRoster), [state, activeRoster]);

  const updateActiveRoster = (updater: (prev: MonthlyRoster) => MonthlyRoster) => {
    setState((prev) => {
      const current = prev.rosters[month] || generateMonthlyRoster(prev, month);
      return {
        ...prev,
        rosters: {
          ...prev.rosters,
          [month]: updater(current),
        },
      };
    });
  };

  const handleGenerate = (preserveManual: boolean) => {
    setState((prev) => {
      const nextRoster = generateMonthlyRoster(prev, month, {
        preserveManual,
        existingRoster: prev.rosters[month],
      });
      return {
        ...prev,
        rosters: {
          ...prev.rosters,
          [month]: nextRoster,
        },
      };
    });
    showToast(
      preserveManual
        ? `Regenerated ${formatMonthLabel(month)} (manual edits preserved)`
        : `Generated fresh ${formatMonthLabel(month)} roster`
    );
  };

  const handleTogglePublish = () => {
    updateActiveRoster((prev) => {
      const nextStatus = prev.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
      return {
        ...prev,
        status: nextStatus,
        changeEvents: [
          {
            id: `evt-${Date.now()}`,
            timestamp: new Date().toISOString(),
            type: 'PUBLISHED',
            summary:
              nextStatus === 'PUBLISHED'
                ? `Published ${formatMonthLabel(month)} roster (${validation.hardCount} hard conflicts remaining)`
                : `Reverted ${formatMonthLabel(month)} roster to DRAFT`,
          },
          ...prev.changeEvents,
        ],
      };
    });
    showToast(
      activeRoster.status === 'PUBLISHED'
        ? 'Roster reverted to Draft'
        : 'Roster Published!'
    );
  };

  const handleSaveCellStatus = (
    employeeId: string,
    date: string,
    newStatus: DayStatus,
    note: string
  ) => {
    const empName = state.employees.find((e) => e.id === employeeId)?.name || employeeId;
    updateActiveRoster((prev) => ({
      ...prev,
      entries: {
        ...prev.entries,
        [rosterEntryKey(employeeId, date)]: {
          employeeId,
          date,
          status: newStatus,
          source: 'MANUAL',
          note: note || undefined,
        },
      },
      changeEvents: [
        {
          id: `evt-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'MANUAL_EDIT',
          summary: `Edited ${empName} on ${date} → ${newStatus.replace('_', ' ')}`,
        },
        ...prev.changeEvents,
      ],
    }));
    showToast(`Updated ${empName} on ${date}`);
  };

  const handleAssignBackup = (
    date: string,
    brandId: string,
    processId: string,
    backupEmployeeId: string,
    coveringForId?: string
  ) => {
    const empName = state.employees.find((e) => e.id === backupEmployeeId)?.name || backupEmployeeId;
    const brandName = state.brands.find((b) => b.id === brandId)?.name || brandId;
    const procCode = state.processes.find((p) => p.id === processId)?.code || processId;

    updateActiveRoster((prev) => {
      // Ensure backup employee is marked WORK on that date if they were on WO/PH
      const key = rosterEntryKey(backupEmployeeId, date);
      const existingEntry = prev.entries[key];
      const nextEntries = { ...prev.entries };
      if (
        existingEntry &&
        (existingEntry.status === 'WEEKLY_OFF' || existingEntry.status === 'PUBLIC_HOLIDAY')
      ) {
        nextEntries[key] = {
          employeeId: backupEmployeeId,
          date,
          status: 'WORK',
          source: 'MANUAL',
          note: `Swapped in to backup ${brandName} (${procCode})`,
        };
      }

      return {
        ...prev,
        entries: nextEntries,
        backupOverrides: [
          ...prev.backupOverrides,
          {
            id: `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            date,
            brandId,
            processId,
            employeeId: backupEmployeeId,
            coveringForEmployeeId: coveringForId,
          },
        ],
        changeEvents: [
          {
            id: `evt-${Date.now()}`,
            timestamp: new Date().toISOString(),
            type: 'BACKUP_ASSIGNED',
            summary: `Assigned ${empName} as backup for ${brandName} · ${procCode} on ${date}`,
          },
          ...prev.changeEvents,
        ],
      };
    });
    showToast(`Backup assigned: ${empName} → ${brandName} (${procCode})`);
  };

  const handleRemoveBackup = (overrideId: string) => {
    updateActiveRoster((prev) => ({
      ...prev,
      backupOverrides: prev.backupOverrides.filter((ov) => ov.id !== overrideId),
    }));
  };

  const handleApplyLeaveChange = (
    employeeId: string,
    startDate: string,
    endDate: string,
    leaveType: LeaveType,
    reason: string
  ) => {
    const empName = state.employees.find((e) => e.id === employeeId)?.name || employeeId;
    const days = getDaysInMonth(month).filter((d) => isDateInRange(d, startDate, endDate));

    setState((prev) => {
      const current = prev.rosters[month] || generateMonthlyRoster(prev, month);
      const nextEntries = { ...current.entries };
      for (const d of days) {
        nextEntries[rosterEntryKey(employeeId, d)] = {
          employeeId,
          date: d,
          status: leaveType,
          source: 'LEAVE',
          note: reason,
        };
      }
      return {
        ...prev,
        leaves: [
          {
            id: `leave-${Date.now()}`,
            employeeId,
            startDate,
            endDate,
            type: leaveType,
            status: 'APPROVED',
            reason,
          },
          ...prev.leaves,
        ],
        rosters: {
          ...prev.rosters,
          [month]: {
            ...current,
            entries: nextEntries,
            changeEvents: [
              {
                id: `evt-${Date.now()}`,
                timestamp: new Date().toISOString(),
                type: 'LEAVE_APPLIED',
                summary: `Applied ${leaveType.replace('_', ' ')} for ${empName} (${startDate} to ${endDate}) without full rebuild`,
              },
              ...current.changeEvents,
            ],
          },
        },
      };
    });
    showToast(`Leave applied for ${empName}`);
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    const seed = buildSeedData();
    seed.rosters[DEFAULT_MONTH] = generateMonthlyRoster(seed, DEFAULT_MONTH);
    setState(seed);
    setMonth(DEFAULT_MONTH);
    showToast('Reset to default demo dataset (34 employees, 25 brands)');
  };

  const navItems: Array<{ id: NavSection; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: 'DASHBOARD',
      label: 'Overview & Conflicts',
      icon: <LayoutDashboard className="h-4 w-4" />,
      badge: validation.hardCount > 0 ? validation.hardCount : undefined,
    },
    { id: 'ROSTER', label: 'Roster Views', icon: <Calendar className="h-4 w-4" /> },
    { id: 'SIMULATOR', label: 'Change Simulator', icon: <FlaskConical className="h-4 w-4" /> },
    { id: 'MANAGE', label: 'Team, Brands & Rules', icon: <Database className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">RosterFlow</h1>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    activeRoster.status === 'PUBLISHED'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {activeRoster.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Smart Roster Management · {state.employees.length} Staff · {state.brands.length} Brands · {state.pods.length} Pods
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              {AVAILABLE_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>

            <button
              onClick={() => handleGenerate(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
              title="Re-run scheduler while preserving manual cell edits & backups"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Generate
            </button>

            <button
              onClick={handleTogglePublish}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeRoster.status === 'PUBLISHED'
                  ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {activeRoster.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
            </button>

            <button
              onClick={() => {
                exportRosterToCsv(state, activeRoster);
                showToast(`Exported roster-${month}.csv`);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="Export CSV"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>

            <button
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              title="Reset Demo Data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
          <nav className="flex gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setNav(item.id)}
                className={`relative inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition whitespace-nowrap ${
                  nav === item.id
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.icon}
                {item.label}
                {item.badge !== undefined && (
                  <span className="ml-0.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
        {nav === 'DASHBOARD' && (
          <DashboardView
            state={state}
            roster={activeRoster}
            validation={validation}
            onAssignBackup={handleAssignBackup}
            onJumpToBrand={(brandId) => {
              setSelectedBrandId(brandId);
              setViewMode('BRAND');
              setNav('ROSTER');
            }}
            onJumpToSimulator={() => setNav('SIMULATOR')}
          />
        )}

        {nav === 'ROSTER' && (
          <RosterWorkspace
            state={state}
            roster={activeRoster}
            validation={validation}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            selectedBrandId={selectedBrandId}
            onSelectBrandId={setSelectedBrandId}
            onEditCell={(empId, date) => setEditingCell({ employeeId: empId, date })}
            onRemoveBackup={handleRemoveBackup}
          />
        )}

        {nav === 'SIMULATOR' && (
          <ChangeSimulatorView
            state={state}
            roster={activeRoster}
            onApplyLeave={handleApplyLeaveChange}
            onAssignBackup={handleAssignBackup}
          />
        )}

        {nav === 'MANAGE' && (
          <ManageDataView
            state={state}
            onAddEmployee={(emp: Employee) => {
              setState((prev) => ({ ...prev, employees: [...prev.employees, emp] }));
              showToast(`Added ${emp.name}`);
            }}
            onRemoveEmployee={(empId) => {
              setState((prev) => ({
                ...prev,
                employees: prev.employees.filter((e) => e.id !== empId),
                allocations: prev.allocations.filter((a) => a.employeeId !== empId),
              }));
              showToast('Removed employee');
            }}
            onAddBrand={(brand: Brand, defaultRules: BrandProcessRule[]) => {
              setState((prev) => ({
                ...prev,
                brands: [...prev.brands, brand],
                brandProcessRules: [...prev.brandProcessRules, ...defaultRules],
              }));
              showToast(`Added brand ${brand.name}`);
            }}
            onUpdateRule={(rule: BrandProcessRule) => {
              setState((prev) => ({
                ...prev,
                brandProcessRules: prev.brandProcessRules.map((r) => (r.id === rule.id ? rule : r)),
              }));
              showToast('Updated process rule');
            }}
            onAddAllocation={(employeeId, brandId, processId) => {
              setState((prev) => {
                const exists = prev.allocations.some(
                  (a) =>
                    a.employeeId === employeeId &&
                    a.brandId === brandId &&
                    a.processId === processId
                );
                if (exists) return prev;
                return {
                  ...prev,
                  allocations: [
                    ...prev.allocations,
                    {
                      id: `alloc-${Date.now()}`,
                      employeeId,
                      brandId,
                      processId,
                      isPrimary: true,
                    },
                  ],
                };
              });
              showToast('Added allocation');
            }}
            onRemoveAllocation={(allocId) => {
              setState((prev) => ({
                ...prev,
                allocations: prev.allocations.filter((a) => a.id !== allocId),
              }));
            }}
            onAddHoliday={(h: PublicHoliday) => {
              setState((prev) => ({ ...prev, holidays: [...prev.holidays, h] }));
              showToast(`Added holiday: ${h.name}`);
            }}
            onRemoveHoliday={(id) => {
              setState((prev) => ({
                ...prev,
                holidays: prev.holidays.filter((h) => h.id !== id),
              }));
            }}
            onAddLeave={(l: LeaveRequest) => {
              setState((prev) => ({ ...prev, leaves: [l, ...prev.leaves] }));
              showToast('Added leave request (click Generate to apply)');
            }}
            onUpdateLeaveStatus={(id, status) => {
              setState((prev) => ({
                ...prev,
                leaves: prev.leaves.map((l) => (l.id === id ? { ...l, status } : l)),
              }));
              showToast(`Leave ${status.toLowerCase()}`);
            }}
            onRemoveLeave={(id) => {
              setState((prev) => ({
                ...prev,
                leaves: prev.leaves.filter((l) => l.id !== id),
              }));
            }}
          />
        )}
      </main>

      {/* Cell Editor Side Drawer */}
      {editingCell && (
        <CellEditorDrawer
          state={state}
          roster={activeRoster}
          employeeId={editingCell.employeeId}
          date={editingCell.date}
          onClose={() => setEditingCell(null)}
          onSaveStatus={handleSaveCellStatus}
          onAssignBackup={handleAssignBackup}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;

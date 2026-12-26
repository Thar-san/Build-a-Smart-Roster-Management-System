import type {
  Allocation,
  AppState,
  Brand,
  BrandProcessRule,
  Employee,
  LeaveRequest,
  OperatingCalendar,
  Pod,
  ProcessType,
  PublicHoliday,
} from '../types/roster';

export const DEFAULT_MONTH = '2026-12';

export function buildSeedData(): AppState {
  const processes: ProcessType[] = [
    {
      id: 'cs',
      code: 'CS',
      name: 'Customer Support',
      description: 'Inbound chat, email, voice & social order queries',
      color: '#2563eb',
    },
    {
      id: 'acc',
      code: 'ACC',
      name: 'Abandoned Cart Conversions',
      description: 'Proactive outreach to recover abandoned checkouts',
      color: '#7c3aed',
    },
    {
      id: 'ret',
      code: 'RET',
      name: 'Retention',
      description: 'Repeat order campaigns, win-backs & loyalty outreach',
      color: '#0d9488',
    },
    {
      id: 'ndr',
      code: 'NDR',
      name: 'Non-Delivery Report Mgmt',
      description: 'Failed delivery verification, courier follow-up & RTO reduction',
      color: '#d97706',
    },
    {
      id: 'ops',
      code: 'OPS',
      name: 'Order Operations',
      description: 'Escalations, COD confirmation & fulfillment coordination',
      color: '#4f46e5',
    },
    {
      id: 'vip',
      code: 'VIP',
      name: 'VIP Concierge',
      description: 'High-value customer support & white-glove order tracking',
      color: '#be185d',
    },
  ];

  const pods: Pod[] = [
    {
      id: 'pod-alpha',
      name: 'Pod Alpha',
      leadId: 'emp-1',
      color: '#2563eb',
      description: 'Beauty, skincare & personal care brands',
    },
    {
      id: 'pod-beta',
      name: 'Pod Beta',
      leadId: 'emp-10',
      color: '#7c3aed',
      description: 'Apparel, footwear & lifestyle brands',
    },
    {
      id: 'pod-gamma',
      name: 'Pod Gamma',
      leadId: 'emp-19',
      color: '#0d9488',
      description: 'Wellness, nutrition & gourmet D2C brands',
    },
    {
      id: 'pod-delta',
      name: 'Pod Delta',
      leadId: 'emp-27',
      color: '#d97706',
      description: 'Home, electronics & flagship accounts',
    },
  ];

  // 34 Employees (4 Pod Leads + 30 Operations Specialists)
  const employees: Employee[] = [
    // Pod Alpha (9)
    { id: 'emp-1', name: 'Ananya Sharma', email: 'ananya.sharma@datastraw.demo', role: 'POD_LEAD', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret', 'ndr', 'ops', 'vip'], maxBrands: 4 },
    { id: 'emp-2', name: 'Rohan Mehta', email: 'rohan.mehta@datastraw.demo', role: 'AGENT', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ndr'], maxBrands: 2 },
    { id: 'emp-3', name: 'Priya Nair', email: 'priya.nair@datastraw.demo', role: 'AGENT', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret'], maxBrands: 2 },
    { id: 'emp-4', name: 'Vikram Patel', email: 'vikram.patel@datastraw.demo', role: 'AGENT', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [6], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [6], skills: ['cs', 'ndr', 'ops'], maxBrands: 2 },
    { id: 'emp-5', name: 'Meera Iyer', email: 'meera.iyer@datastraw.demo', role: 'AGENT', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ndr'], maxBrands: 2 },
    { id: 'emp-6', name: 'Arjun Kapoor', email: 'arjun.kapoor@datastraw.demo', role: 'AGENT', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [2], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [2], skills: ['cs', 'acc'], maxBrands: 2 },
    { id: 'emp-7', name: 'Sneha Reddy', email: 'sneha.reddy@datastraw.demo', role: 'AGENT', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['acc', 'ret'], maxBrands: 2 },
    { id: 'emp-8', name: 'Karan Verma', email: 'karan.verma@datastraw.demo', role: 'AGENT', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [3], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [3], skills: ['ndr', 'ops', 'cs'], maxBrands: 2 },
    { id: 'emp-9', name: 'Divya Joshi', email: 'divya.joshi@datastraw.demo', role: 'AGENT', podId: 'pod-alpha', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'ret', 'ndr'], maxBrands: 2 },

    // Pod Beta (9)
    { id: 'emp-10', name: 'Siddharth Rao', email: 'siddharth.rao@datastraw.demo', role: 'POD_LEAD', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret', 'ndr', 'ops', 'vip'], maxBrands: 4 },
    { id: 'emp-11', name: 'Neha Kulkarni', email: 'neha.kulkarni@datastraw.demo', role: 'AGENT', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ndr'], maxBrands: 2 },
    { id: 'emp-12', name: 'Aditya Singh', email: 'aditya.singh@datastraw.demo', role: 'AGENT', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [1], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [1], skills: ['cs', 'ops', 'ndr'], maxBrands: 2 },
    { id: 'emp-13', name: 'Pooja Deshmukh', email: 'pooja.deshmukh@datastraw.demo', role: 'AGENT', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret'], maxBrands: 2 },
    { id: 'emp-14', name: 'Rahul Bansal', email: 'rahul.bansal@datastraw.demo', role: 'AGENT', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [4], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [4], skills: ['cs', 'acc'], maxBrands: 2 },
    { id: 'emp-15', name: 'Ishita Menon', email: 'ishita.menon@datastraw.demo', role: 'AGENT', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ndr'], maxBrands: 2 },
    { id: 'emp-16', name: 'Nikhil Gupta', email: 'nikhil.gupta@datastraw.demo', role: 'AGENT', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [5], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [5], skills: ['acc', 'ndr', 'ret'], maxBrands: 2 },
    { id: 'emp-17', name: 'Ritu Malhotra', email: 'ritu.malhotra@datastraw.demo', role: 'AGENT', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret'], maxBrands: 2 },
    { id: 'emp-18', name: 'Varun Chopra', email: 'varun.chopra@datastraw.demo', role: 'AGENT', podId: 'pod-beta', weeklyOffCount: 1, preferredWeeklyOffDays: [6], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [6], skills: ['cs', 'ndr', 'ops'], maxBrands: 2 },

    // Pod Gamma (8)
    { id: 'emp-19', name: 'Kavya Krishnan', email: 'kavya.krishnan@datastraw.demo', role: 'POD_LEAD', podId: 'pod-gamma', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret', 'ndr', 'ops', 'vip'], maxBrands: 4 },
    { id: 'emp-20', name: 'Harshvardhan Joshi', email: 'harsh.joshi@datastraw.demo', role: 'AGENT', podId: 'pod-gamma', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ndr'], maxBrands: 2 },
    { id: 'emp-21', name: 'Tanvi Shah', email: 'tanvi.shah@datastraw.demo', role: 'AGENT', podId: 'pod-gamma', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'ret', 'acc'], maxBrands: 2 },
    { id: 'emp-22', name: 'Manish Tiwari', email: 'manish.tiwari@datastraw.demo', role: 'AGENT', podId: 'pod-gamma', weeklyOffCount: 1, preferredWeeklyOffDays: [2], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [2], skills: ['cs', 'ndr', 'ops'], maxBrands: 2 },
    { id: 'emp-23', name: 'Shruti Agarwal', email: 'shruti.agarwal@datastraw.demo', role: 'AGENT', podId: 'pod-gamma', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'ret'], maxBrands: 2 },
    { id: 'emp-24', name: 'Deepak Mishra', email: 'deepak.mishra@datastraw.demo', role: 'AGENT', podId: 'pod-gamma', weeklyOffCount: 1, preferredWeeklyOffDays: [4], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [4], skills: ['acc', 'ndr'], maxBrands: 2 },
    { id: 'emp-25', name: 'Aditi Saxena', email: 'aditi.saxena@datastraw.demo', role: 'AGENT', podId: 'pod-gamma', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ndr'], maxBrands: 2 },
    { id: 'emp-26', name: 'Saurabh Jain', email: 'saurabh.jain@datastraw.demo', role: 'AGENT', podId: 'pod-gamma', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret', 'ndr'], maxBrands: 2 },

    // Pod Delta (8)
    { id: 'emp-27', name: 'Gaurav Khanna', email: 'gaurav.khanna@datastraw.demo', role: 'POD_LEAD', podId: 'pod-delta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret', 'ndr', 'ops', 'vip'], maxBrands: 4 },
    { id: 'emp-28', name: 'Nandini Bose', email: 'nandini.bose@datastraw.demo', role: 'AGENT', podId: 'pod-delta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'vip'], maxBrands: 2 },
    { id: 'emp-29', name: 'Akash Pandey', email: 'akash.pandey@datastraw.demo', role: 'AGENT', podId: 'pod-delta', weeklyOffCount: 1, preferredWeeklyOffDays: [3], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [3], skills: ['cs', 'vip', 'ops'], maxBrands: 2 },
    { id: 'emp-30', name: 'Simran Kaur', email: 'simran.kaur@datastraw.demo', role: 'AGENT', podId: 'pod-delta', weeklyOffCount: 1, preferredWeeklyOffDays: [5], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [5], skills: ['acc', 'ret', 'ndr'], maxBrands: 2 },
    { id: 'emp-31', name: 'Pranav Gokhale', email: 'pranav.gokhale@datastraw.demo', role: 'AGENT', podId: 'pod-delta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'FIXED', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ndr'], maxBrands: 2 },
    { id: 'emp-32', name: 'Bhavna Chatterjee', email: 'bhavna.chatterjee@datastraw.demo', role: 'AGENT', podId: 'pod-delta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ops'], maxBrands: 2 },
    { id: 'emp-33', name: 'Tushar Kulkarni', email: 'tushar.kulkarni@datastraw.demo', role: 'AGENT', podId: 'pod-delta', weeklyOffCount: 1, preferredWeeklyOffDays: [1], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [1], skills: ['cs', 'ndr', 'ret'], maxBrands: 2 },
    { id: 'emp-34', name: 'Zoya Merchant', email: 'zoya.merchant@datastraw.demo', role: 'AGENT', podId: 'pod-delta', weeklyOffCount: 1, preferredWeeklyOffDays: [0], weeklyOffPattern: 'ROTATING', fixedWeeklyOffDays: [0], skills: ['cs', 'acc', 'ret', 'ndr'], maxBrands: 2 },
  ];

  // 25 Brands: 20 Single-Resource (80%) + 5 Multi-Resource (20%)
  const brands: Brand[] = [
    // Pod Alpha: 5 single + 1 multi (brand-6)
    { id: 'brand-1', name: 'Lumina Skin', podId: 'pod-alpha', defaultCalendar: 'NO_PUBLIC_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-2', name: 'Aurelia Botanics', podId: 'pod-alpha', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-3', name: 'Velvet Glow', podId: 'pod-alpha', defaultCalendar: '365_DAYS', tier: 'STANDARD', active: true },
    { id: 'brand-4', name: 'PureHerb Labs', podId: 'pod-alpha', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-5', name: 'Solace Serum', podId: 'pod-alpha', defaultCalendar: 'NO_PUBLIC_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-6', name: 'Kora Cosmetics', podId: 'pod-alpha', defaultCalendar: '365_DAYS', tier: 'FLAGSHIP', active: true }, // Multi: 3 emp, separate processes

    // Pod Beta: 5 single + 2 multi (brand-12, brand-13)
    { id: 'brand-7', name: 'UrbanThread', podId: 'pod-beta', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-8', name: 'Drift Denim', podId: 'pod-beta', defaultCalendar: 'NO_PUBLIC_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-9', name: 'SoleCraft', podId: 'pod-beta', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-10', name: 'KnitHaus', podId: 'pod-beta', defaultCalendar: 'NO_PUBLIC_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-11', name: 'Verve Active', podId: 'pod-beta', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-12', name: 'Northline Apparel', podId: 'pod-beta', defaultCalendar: '365_DAYS', tier: 'FLAGSHIP', active: true }, // Multi: 3 emp, overlapping CS
    { id: 'brand-13', name: 'Loom & Co', podId: 'pod-beta', defaultCalendar: 'NO_PUBLIC_HOLIDAYS', tier: 'FLAGSHIP', active: true }, // Multi: 2 emp, overlapping CS

    // Pod Gamma: 5 single + 1 multi (brand-19)
    { id: 'brand-14', name: 'NutraPeak', podId: 'pod-gamma', defaultCalendar: 'NO_PUBLIC_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-15', name: 'Oat & Ember', podId: 'pod-gamma', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-16', name: 'SipWell Tea', podId: 'pod-gamma', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-17', name: 'VitalRoots', podId: 'pod-gamma', defaultCalendar: '365_DAYS', tier: 'STANDARD', active: true },
    { id: 'brand-18', name: 'RoastTheory', podId: 'pod-gamma', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-19', name: 'PeakFuel Nutrition', podId: 'pod-gamma', defaultCalendar: '365_DAYS', tier: 'FLAGSHIP', active: true }, // Multi: 2 emp, separate

    // Pod Delta: 5 single + 1 multi (brand-25)
    { id: 'brand-20', name: 'Nestora Living', podId: 'pod-delta', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-21', name: 'VoltGear', podId: 'pod-delta', defaultCalendar: 'NO_PUBLIC_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-22', name: 'AeroSound', podId: 'pod-delta', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-23', name: 'CraftDesk', podId: 'pod-delta', defaultCalendar: 'NO_PUBLIC_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-24', name: 'Prism Home', podId: 'pod-delta', defaultCalendar: 'NO_SUN_NO_HOLIDAYS', tier: 'STANDARD', active: true },
    { id: 'brand-25', name: 'NovaTech Flagship', podId: 'pod-delta', defaultCalendar: '365_DAYS', tier: 'FLAGSHIP', active: true }, // Multi: 3 emp, heavy 365d
  ];

  const brandProcessRules: BrandProcessRule[] = [];
  const allocations: Allocation[] = [];
  let ruleSeq = 1;
  let allocSeq = 1;

  const addRule = (
    brandId: string,
    processId: string,
    calendar: OperatingCalendar,
    minStaffDefault = 1,
    minStaffByDayOfWeek?: Partial<Record<number, number>>
  ) => {
    brandProcessRules.push({
      id: `rule-${ruleSeq++}`,
      brandId,
      processId,
      calendar,
      minStaffDefault,
      minStaffByDayOfWeek,
      required: true,
    });
  };

  const addAlloc = (employeeId: string, brandId: string, processId: string, isPrimary = true) => {
    allocations.push({
      id: `alloc-${allocSeq++}`,
      employeeId,
      brandId,
      processId,
      isPrimary,
    });
  };

  // --- Helper for single-resource brands ---
  const setupSingleBrand = (
    brandId: string,
    employeeId: string,
    specs: Array<{ processId: string; calendar: OperatingCalendar }>
  ) => {
    for (const s of specs) {
      addRule(brandId, s.processId, s.calendar, 1);
      addAlloc(employeeId, brandId, s.processId, true);
    }
  };

  // Pod Alpha single-resource brands (5)
  setupSingleBrand('brand-1', 'emp-2', [
    { processId: 'cs', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-2', 'emp-3', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ret', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-3', 'emp-4', [
    { processId: 'cs', calendar: '365_DAYS' }, // intentionally 365d single-resource!
    { processId: 'ndr', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'ops', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-4', 'emp-5', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-5', 'emp-9', [
    { processId: 'cs', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'ret', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);

  // Pod Alpha MULTI-resource brand-6: Kora Cosmetics (3 employees, separate processes)
  addRule('brand-6', 'cs', '365_DAYS', 1);
  addRule('brand-6', 'acc', 'NO_PUBLIC_HOLIDAYS', 1);
  addRule('brand-6', 'ret', 'NO_SUN_NO_HOLIDAYS', 1);
  addRule('brand-6', 'ndr', 'NO_PUBLIC_HOLIDAYS', 1);
  addRule('brand-6', 'ops', 'NO_SUN_NO_HOLIDAYS', 1);
  addAlloc('emp-6', 'brand-6', 'cs', true);
  addAlloc('emp-7', 'brand-6', 'acc', true);
  addAlloc('emp-7', 'brand-6', 'ret', true);
  addAlloc('emp-8', 'brand-6', 'ndr', true);
  addAlloc('emp-8', 'brand-6', 'ops', true);
  // Multi-brand employee example: emp-2 also handles minor backup-style RET allocation on brand-5? Better: give emp-1 (pod lead) oversight + let's make emp-2 multi-brand with a small brand-24 or similar!
  // Let's keep allocations clean and give emp-34 two single-resource brands or emp-2 two brands below.

  // Pod Beta single-resource brands (5)
  setupSingleBrand('brand-7', 'emp-11', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-8', 'emp-12', [
    { processId: 'cs', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'ops', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_PUBLIC_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-9', 'emp-13', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ret', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-10', 'emp-17', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ret', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-11', 'emp-18', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ops', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);

  // Pod Beta MULTI-resource brand-12: Northline Apparel (3 employees, overlapping CS with minStaff=2 weekdays, 1 Sun)
  addRule('brand-12', 'cs', '365_DAYS', 1, { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 });
  addRule('brand-12', 'acc', 'NO_PUBLIC_HOLIDAYS', 1);
  addRule('brand-12', 'ndr', 'NO_PUBLIC_HOLIDAYS', 1);
  addRule('brand-12', 'ret', 'NO_SUN_NO_HOLIDAYS', 1);
  addAlloc('emp-14', 'brand-12', 'cs', true);
  addAlloc('emp-14', 'brand-12', 'acc', false);
  addAlloc('emp-15', 'brand-12', 'cs', true);
  addAlloc('emp-16', 'brand-12', 'acc', true);
  addAlloc('emp-16', 'brand-12', 'ndr', true);
  addAlloc('emp-16', 'brand-12', 'ret', true);

  // Pod Beta MULTI-resource brand-13: Loom & Co (2 employees, overlapping CS + separate ACC/NDR)
  // Using emp-14 & emp-15 (multi-brand employees!) — realistic overlap
  addRule('brand-13', 'cs', 'NO_PUBLIC_HOLIDAYS', 1);
  addRule('brand-13', 'acc', 'NO_SUN_NO_HOLIDAYS', 1);
  addRule('brand-13', 'ndr', 'NO_SUN_NO_HOLIDAYS', 1);
  addAlloc('emp-14', 'brand-13', 'cs', true);
  addAlloc('emp-14', 'brand-13', 'acc', true);
  addAlloc('emp-15', 'brand-13', 'cs', true);
  addAlloc('emp-15', 'brand-13', 'ndr', true);

  // Pod Gamma single-resource brands (5)
  setupSingleBrand('brand-14', 'emp-20', [
    { processId: 'cs', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-15', 'emp-21', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ret', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-16', 'emp-22', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ops', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-17', 'emp-25', [
    { processId: 'cs', calendar: '365_DAYS' }, // intentionally 365d single-resource!
    { processId: 'acc', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-18', 'emp-26', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ret', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);

  // Pod Gamma MULTI-resource brand-19: PeakFuel Nutrition (2 employees, separate processes)
  addRule('brand-19', 'cs', '365_DAYS', 1);
  addRule('brand-19', 'ret', 'NO_SUN_NO_HOLIDAYS', 1);
  addRule('brand-19', 'acc', 'NO_PUBLIC_HOLIDAYS', 1);
  addRule('brand-19', 'ndr', 'NO_PUBLIC_HOLIDAYS', 1);
  addAlloc('emp-23', 'brand-19', 'cs', true);
  addAlloc('emp-23', 'brand-19', 'ret', true);
  addAlloc('emp-24', 'brand-19', 'acc', true);
  addAlloc('emp-24', 'brand-19', 'ndr', true);

  // Pod Delta single-resource brands (5)
  setupSingleBrand('brand-20', 'emp-31', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-21', 'emp-32', [
    { processId: 'cs', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'ops', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-22', 'emp-33', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ret', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);
  // Multi-brand employee example: emp-34 handles BOTH brand-23 and brand-24!
  setupSingleBrand('brand-23', 'emp-34', [
    { processId: 'cs', calendar: 'NO_PUBLIC_HOLIDAYS' },
    { processId: 'acc', calendar: 'NO_PUBLIC_HOLIDAYS' },
  ]);
  setupSingleBrand('brand-24', 'emp-34', [
    { processId: 'cs', calendar: 'NO_SUN_NO_HOLIDAYS' },
    { processId: 'ndr', calendar: 'NO_SUN_NO_HOLIDAYS' },
  ]);

  // Pod Delta MULTI-resource brand-25: NovaTech Flagship (3 employees, overlapping CS+VIP, heavy 365d)
  addRule('brand-25', 'cs', '365_DAYS', 1, { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 });
  addRule('brand-25', 'vip', '365_DAYS', 1);
  addRule('brand-25', 'acc', 'NO_PUBLIC_HOLIDAYS', 1);
  addRule('brand-25', 'ret', 'NO_SUN_NO_HOLIDAYS', 1);
  addRule('brand-25', 'ndr', 'NO_PUBLIC_HOLIDAYS', 1);
  addAlloc('emp-28', 'brand-25', 'cs', true);
  addAlloc('emp-28', 'brand-25', 'vip', true);
  addAlloc('emp-29', 'brand-25', 'cs', true);
  addAlloc('emp-29', 'brand-25', 'vip', false);
  addAlloc('emp-30', 'brand-25', 'acc', true);
  addAlloc('emp-30', 'brand-25', 'ret', true);
  addAlloc('emp-30', 'brand-25', 'ndr', true);

  // Public Holidays (across late 2026 & early 2027)
  const holidays: PublicHoliday[] = [
    { id: 'hol-1', date: '2026-11-08', name: 'Diwali' },
    { id: 'hol-2', date: '2026-11-24', name: 'Guru Nanak Jayanti' },
    { id: 'hol-3', date: '2026-12-25', name: 'Christmas Day' },
    { id: 'hol-4', date: '2027-01-01', name: "New Year's Day" },
    { id: 'hol-5', date: '2027-01-14', name: 'Makar Sankranti / Pongal' },
    { id: 'hol-6', date: '2027-01-26', name: 'Republic Day' },
    { id: 'hol-7', date: '2027-03-04', name: 'Holi' },
  ];

  // Realistic Leaves & Comp-Offs for Dec 2026
  const leaves: LeaveRequest[] = [
    {
      id: 'leave-1',
      employeeId: 'emp-2', // Single-resource brand: Lumina Skin -> demonstrates coverage gap!
      startDate: '2026-12-10',
      endDate: '2026-12-11',
      type: 'PLANNED_LEAVE',
      status: 'APPROVED',
      reason: 'Family wedding in Jaipur',
    },
    {
      id: 'leave-2',
      employeeId: 'emp-14', // Multi-resource brand (Northline Apparel & Loom & Co) -> demonstrates multi-brand impact
      startDate: '2026-12-16',
      endDate: '2026-12-17',
      type: 'PLANNED_LEAVE',
      status: 'APPROVED',
      reason: 'Personal travel',
    },
    {
      id: 'leave-3',
      employeeId: 'emp-29', // NovaTech Flagship (1 of 3)
      startDate: '2026-12-22',
      endDate: '2026-12-22',
      type: 'COMP_OFF',
      status: 'APPROVED',
      reason: 'Comp-off for Black Friday weekend shift',
    },
    {
      id: 'leave-4',
      employeeId: 'emp-34', // Multi-brand employee (CraftDesk + Prism Home)
      startDate: '2026-12-29',
      endDate: '2026-12-30',
      type: 'PLANNED_LEAVE',
      status: 'APPROVED',
      reason: 'Year-end vacation',
    },
    {
      id: 'leave-5',
      employeeId: 'emp-6', // Kora Cosmetics CS
      startDate: '2026-12-08',
      endDate: '2026-12-08',
      type: 'COMP_OFF',
      status: 'APPROVED',
      reason: 'Comp-off for Sunday coverage',
    },
    {
      id: 'leave-6',
      employeeId: 'emp-11',
      startDate: '2026-12-18',
      endDate: '2026-12-19',
      type: 'PLANNED_LEAVE',
      status: 'PENDING',
      reason: 'Medical checkup (awaiting pod lead approval)',
    },
  ];

  return {
    pods,
    processes,
    brands,
    brandProcessRules,
    employees,
    allocations,
    holidays,
    leaves,
    rosters: {},
  };
}

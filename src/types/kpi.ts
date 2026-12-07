export type KpiStatus = 'Green' | 'Warning' | 'Block';

export type KpiEvalStatus = 'On Track' | 'Warning' | 'Block' | 'No Data' | 'Invalid';

export type UnitPeriod = 'Weekly' | 'Monthly' | 'Annual';

export type DurationGranularity = 'Weekly' | 'Monthly' | 'Annually';

export type MonitorView = 'beranda' | 'audit' | 'matrix';

export type MetricFormat = 'currency' | 'number' | 'percent' | 'multiplier';

export type AggregationRule = 'sum' | 'average' | 'latest';

export type DirectionRule =
  | 'higher_better'
  | 'lower_better'
  | 'lower_better_equal'
  | 'cost_reduction';

export interface WeekSlot {
  colIndex: number;
  monthIndex: number;
  monthLabel: string;
  weekLabel: string; // W1, W2, W3, W4, W5
  key: string; // e.g. "m0_W1_0"
}

export interface MonthGroup {
  monthIndex: number;
  label: string;
  startSlotIndex: number;
  weekCount: number;
}

export interface KpiRow {
  id: string;
  code: string; // KPI-01 .. KPI-13
  indicator: string;
  pic: string;
  targetRaw: string;
  targetValue: number | null;
  unitPeriod: UnitPeriod;
  status: KpiStatus;
  format: MetricFormat;
  aggregation: AggregationRule;
  direction: DirectionRule;
  // Derived fields (synchronized with spreadsheet math)
  achievementRawSheet: string;
  isFormulaAnomaly: boolean;
  anomalyNote?: string;
  achievementDisplay: string;
  achievementValue: number | null;
  prevPeriodDisplay: string;
  prevPeriodValue: number | null;
  currentPeriodDisplay: string;
  currentPeriodValue: number | null;
  improvementFlowDisplay: string;
  improvementFlowPct: number | null;
  percentageDisplay: string;
  percentageValue: number | null;
  // Raw weekly entries mapped by WeekSlot.key
  weeklyValues: Record<string, number | null>;
  weeklyRawStrings: Record<string, string>;
  notes?: string;
}

export interface SummaryStats {
  totalKpi: number;
  onTrackGreen: number;
  warning: number;
  blockAtRisk: number;
  onTrackRatePct: number;
  onTrackRateDisplay: string;
}

export interface TrackerSheet {
  title: string;
  subtitle: string;
  months: MonthGroup[];
  weekSlots: WeekSlot[];
  rows: KpiRow[];
  summary: SummaryStats;
  lastSyncedAt: string;
  sourceLabel: string;
}

export interface SyncDiffItem {
  indicator: string;
  changeType: 'updated' | 'added' | 'unchanged';
  details: string;
}

export interface TeamMember {
  id: string;
  name: string;
  division: string;
  aliases: string[];
  bg: string;
  skin: string;
  hair: string;
  shirt: string;
  glasses: boolean;
  hairStyle: 'shortPart' | 'hijabSage' | 'bobCut' | 'longWave' | 'hijabCream' | 'bunUp';
}

export interface ProjectItem {
  id: string;
  name: string;
  created: string;
  start: string;
  deadline: string;
  daysLeft: number;
  division: string;
  pic: string;
  team: string[];
  teamLabel: string;
  priority: string;
  override: string;
  sheetStatus: string;
  systemStatus: 'On Going' | 'Overdue' | 'At Risk' | 'Blocked' | 'Done' | 'To Do';
  anomalyNote: string;
  link: string;
  sourceTag: string;
}

export interface AnomalyItem {
  code: string;
  title: string;
  detail: string;
  severity: 'red' | 'amber';
}

export interface FeedDiagnostic {
  status: 'Terhubung' | 'Gagal' | 'Belum Diatur';
  headerRow: number | null;
  rowCount: number;
  error: string;
}

export interface CsvFeedsConfig {
  kpiTracker: string;
  masterProjects: string;
  onGoingProjects: string;
  filteredTasks: string;
}

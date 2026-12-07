import { EMP_MAP, normalizeEmployeeId, parseTeamList } from '../data/teamMembers';
import {
  AggregationRule,
  AnomalyItem,
  DirectionRule,
  DurationGranularity,
  KpiEvalStatus,
  KpiRow,
  KpiStatus,
  MetricFormat,
  MonthGroup,
  ProjectItem,
  SummaryStats,
  SyncDiffItem,
  TrackerSheet,
  UnitPeriod,
  WeekSlot,
} from '../types/kpi';

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, escaped quotes (""),
 * and embedded newlines inside quoted cells (such as "Improvement\nFlow").
 */
export function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentCell);
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function normalizeGoogleSheetCsvUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';

  if (trimmed.includes('output=csv') || trimmed.includes('format=csv')) {
    return trimmed;
  }

  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const gidMatch = trimmed.match(/[?#&]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '0';

  if (idMatch && idMatch[1]) {
    const sheetId = idMatch[1];
    if (trimmed.includes('/spreadsheets/d/e/')) {
      const pubIdMatch = trimmed.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/);
      if (pubIdMatch && pubIdMatch[1]) {
        return `https://docs.google.com/spreadsheets/d/e/${pubIdMatch[1]}/pub?gid=${gid}&single=true&output=csv`;
      }
    }
    return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
  }

  return trimmed;
}

export function detectSmartHeaderRow(
  matrix: string[][],
  keywords: string[],
): { headerIndex: number; headers: string[]; dataRows: Record<string, string>[] } {
  if (!matrix || matrix.length === 0) {
    return { headerIndex: 0, headers: [], dataRows: [] };
  }

  let bestIdx = 0;
  let bestScore = -1;
  const limit = Math.min(matrix.length, 10);

  for (let r = 0; r < limit; r++) {
    const cells = matrix[r].map((c) => c.trim().toLowerCase());
    const nonEmpty = cells.filter((c) => c !== '').length;
    const hits = keywords.filter((kw) => cells.some((c) => c === kw || c.includes(kw))).length;
    const score = hits * 10 + nonEmpty;
    if (score > bestScore && nonEmpty >= 3) {
      bestScore = score;
      bestIdx = r;
    }
  }

  const headers = matrix[bestIdx].map((h) => h.trim());
  const dataRows = matrix.slice(bestIdx + 1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = r[idx] !== undefined ? r[idx].trim() : '';
    });
    return obj;
  });

  return { headerIndex: bestIdx, headers, dataRows };
}

export function parseNumericValue(raw: string | undefined | null): number | null {
  if (raw == null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || /^n\/a$/i.test(trimmed)) return null;
  const cleaned = trimmed
    .replace(/[%xX]/g, '')
    .replace(/rp\.?/gi, '')
    .replace(/pcs/gi, '')
    .replace(/\s+/g, '')
    .replace(/,/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '.') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function detectFormat(
  indicator: string,
  targetRaw: string,
  sampleValues: string[],
): MetricFormat {
  const lower = indicator.toLowerCase();
  const samples = [targetRaw, ...sampleValues].join(' ');
  if (samples.includes('x') || lower.includes('roas')) return 'multiplier';
  if (
    lower.includes('material cost') ||
    lower.includes('revenue') ||
    lower.includes('profit') ||
    lower.includes('aov') ||
    lower.includes('average order value') ||
    lower.includes('cpc')
  ) {
    return 'currency';
  }
  if (samples.includes('%') || lower.includes('rate') || lower.includes('ctr')) {
    return 'percent';
  }
  return 'number';
}

export function detectAggregation(indicator: string, unitPeriod: UnitPeriod): AggregationRule {
  if (unitPeriod === 'Weekly') return 'latest';
  const lower = indicator.toLowerCase();
  if (
    lower.includes('rate') ||
    lower.includes('aov') ||
    lower.includes('average order value') ||
    lower.includes('roas') ||
    lower.includes('ctr') ||
    lower.includes('cpc')
  ) {
    return 'average';
  }
  return 'sum';
}

export function detectDirection(indicator: string, targetRaw: string): DirectionRule {
  const lower = indicator.toLowerCase();
  if (lower.includes('cost reduction') || (targetRaw.trim().startsWith('-') && targetRaw.includes('%'))) {
    return 'cost_reduction';
  }
  if (lower.includes('reject')) {
    return 'lower_better';
  }
  if (lower.includes('cpc')) {
    return 'lower_better_equal';
  }
  return 'higher_better';
}

export function formatMetricValue(
  value: number | null,
  format: MetricFormat,
  mode: 'period' | 'achievement' | 'target' = 'period',
): string {
  if (value === null || !Number.isFinite(value)) return '';
  if (format === 'multiplier') {
    return `${value.toFixed(1)}x`;
  }
  if (format === 'percent') {
    const decimals = mode === 'period' ? 2 : 1;
    return `${value.toFixed(decimals)}%`;
  }
  const rounded = Math.round(value);
  return rounded.toLocaleString('en-US');
}

export function formatMonitorValue(value: number | null, format: MetricFormat, indicator = ''): string {
  if (value === null || !Number.isFinite(value)) return 'No Data';
  if (format === 'multiplier') return `${value.toFixed(1)}x`;
  if (format === 'percent') return `${value.toFixed(1)}%`;
  if (format === 'currency') {
    if (indicator.toLowerCase().includes('material cost')) {
      return Math.round(value).toLocaleString('en-US');
    }
    return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
  }
  if (indicator.toLowerCase().includes('pcs')) {
    return `${Math.round(value).toLocaleString('id-ID')} pcs`;
  }
  return Math.round(value).toLocaleString('id-ID');
}

export function formatSplitHeadline(row: KpiRow): { intPart: string; decPart: string } {
  const val = row.currentPeriodValue;
  if (val === null || !Number.isFinite(val)) {
    return { intPart: '—', decPart: '' };
  }
  if (row.format === 'currency') {
    if (row.indicator.toLowerCase().includes('material cost')) {
      return { intPart: Math.round(val).toLocaleString('en-US'), decPart: '' };
    }
    if (Math.abs(val) >= 1_000_000) {
      const jt = (val / 1_000_000).toFixed(2);
      const [i, d] = jt.split('.');
      return { intPart: `Rp ${i}`, decPart: `.${d} Jt` };
    }
    return { intPart: `Rp ${Math.round(val).toLocaleString('id-ID')}`, decPart: '' };
  }
  if (row.format === 'number' && row.indicator.toLowerCase().includes('pcs')) {
    return { intPart: Math.round(val).toLocaleString('id-ID'), decPart: ' pcs' };
  }
  if (row.format === 'percent') {
    const [i, d] = val.toFixed(1).split('.');
    return { intPart: i, decPart: `.${d}%` };
  }
  if (row.format === 'multiplier') {
    const [i, d] = val.toFixed(1).split('.');
    return { intPart: i, decPart: `.${d}x` };
  }
  return { intPart: Math.round(val).toLocaleString('id-ID'), decPart: '' };
}

export function formatSignedPercent(value: number | null, showPlus = true): string {
  if (value === null || !Number.isFinite(value)) return '';
  const rounded = Number(value.toFixed(1));
  if (Object.is(rounded, -0)) return '0.0%';
  if (rounded > 0 && showPlus) return `+${rounded.toFixed(1)}%`;
  return `${rounded.toFixed(1)}%`;
}

export function formatWeeklyCell(value: number | null, format: MetricFormat): string {
  if (value === null || !Number.isFinite(value)) return '';
  if (format === 'multiplier') return `${value.toFixed(1)}x`;
  if (format === 'percent') return `${value.toFixed(2)}%`;
  return Math.round(value).toLocaleString('en-US');
}

function getAnnualBucket(monthIndex: number): number {
  if (monthIndex <= 12) return 0;
  return Math.floor((monthIndex - 13) / 12) + 1;
}

export function recalculateKpiRow(
  row: KpiRow,
  months: MonthGroup[],
  weekSlots: WeekSlot[],
): KpiRow {
  const filledSlots = weekSlots.filter((slot) => {
    const v = row.weeklyValues[slot.key];
    return v !== null && v !== undefined && Number.isFinite(v);
  });

  let prevValue: number | null = null;
  let currentValue: number | null = null;

  if (filledSlots.length > 0) {
    if (row.unitPeriod === 'Weekly') {
      const latestSlot = filledSlots[filledSlots.length - 1];
      currentValue = row.weeklyValues[latestSlot.key] ?? null;
      if (filledSlots.length >= 2) {
        const prevSlot = filledSlots[filledSlots.length - 2];
        prevValue = row.weeklyValues[prevSlot.key] ?? null;
      }
    } else if (row.unitPeriod === 'Monthly') {
      const byMonth = new Map<number, number[]>();
      for (const slot of filledSlots) {
        const val = row.weeklyValues[slot.key]!;
        const list = byMonth.get(slot.monthIndex) ?? [];
        list.push(val);
        byMonth.set(slot.monthIndex, list);
      }
      const activeMonths = Array.from(byMonth.keys()).sort((a, b) => a - b);
      const calcBucket = (vals: number[]) =>
        row.aggregation === 'average'
          ? vals.reduce((acc, n) => acc + n, 0) / vals.length
          : vals.reduce((acc, n) => acc + n, 0);

      const curMonth = activeMonths[activeMonths.length - 1];
      currentValue = calcBucket(byMonth.get(curMonth)!);
      if (activeMonths.length >= 2) {
        const prevMonth = activeMonths[activeMonths.length - 2];
        prevValue = calcBucket(byMonth.get(prevMonth)!);
      }
    } else {
      const byYear = new Map<number, number[]>();
      for (const slot of filledSlots) {
        const bucket = getAnnualBucket(slot.monthIndex);
        const val = row.weeklyValues[slot.key]!;
        const list = byYear.get(bucket) ?? [];
        list.push(val);
        byYear.set(bucket, list);
      }
      const activeYears = Array.from(byYear.keys()).sort((a, b) => a - b);
      const calcBucket = (vals: number[]) =>
        row.aggregation === 'average'
          ? vals.reduce((acc, n) => acc + n, 0) / vals.length
          : vals.reduce((acc, n) => acc + n, 0);

      const curYear = activeYears[activeYears.length - 1];
      currentValue = calcBucket(byYear.get(curYear)!);
      if (activeYears.length >= 2) {
        const prevYear = activeYears[activeYears.length - 2];
        prevValue = calcBucket(byYear.get(prevYear)!);
      }
    }
  }

  let improvementFlowPct: number | null = 0;
  if (prevValue === null || currentValue === null) {
    improvementFlowPct = currentValue !== null ? 0 : null;
  } else if (row.direction === 'cost_reduction') {
    improvementFlowPct =
      prevValue === 0 ? 0 : ((prevValue - currentValue) / Math.abs(prevValue)) * 100;
  } else if (row.direction === 'lower_better') {
    improvementFlowPct =
      prevValue === 0
        ? prevValue - currentValue
        : ((prevValue - currentValue) / Math.abs(prevValue)) * 100;
  } else {
    if (prevValue === 0) {
      improvementFlowPct = currentValue === 0 ? 0 : 100;
    } else {
      improvementFlowPct = ((currentValue - prevValue) / Math.abs(prevValue)) * 100;
    }
  }

  let percentageValue: number | null = null;
  if (currentValue !== null && row.targetValue !== null) {
    if (row.direction === 'cost_reduction') {
      const targetRate = Math.abs(row.targetValue) / 100;
      if (prevValue !== null && prevValue !== 0 && targetRate > 0) {
        percentageValue = ((prevValue - currentValue) / (Math.abs(prevValue) * targetRate)) * 100;
      } else {
        percentageValue = 0;
      }
    } else if (row.direction === 'lower_better' || row.direction === 'lower_better_equal') {
      percentageValue = currentValue === 0 ? 100 : (row.targetValue / currentValue) * 100;
    } else {
      percentageValue = row.targetValue === 0 ? 0 : (currentValue / row.targetValue) * 100;
    }
  }

  const prevPeriodDisplay =
    prevValue !== null ? formatMetricValue(prevValue, row.format, 'period') : '';
  const currentPeriodDisplay =
    currentValue !== null ? formatMetricValue(currentValue, row.format, 'period') : '';
  const achievementDisplay =
    currentValue !== null ? formatMetricValue(currentValue, row.format, 'achievement') : '';

  return {
    ...row,
    achievementValue: currentValue,
    achievementDisplay,
    prevPeriodValue: prevValue,
    prevPeriodDisplay,
    currentPeriodValue: currentValue,
    currentPeriodDisplay,
    improvementFlowPct,
    improvementFlowDisplay:
      improvementFlowPct !== null ? formatSignedPercent(improvementFlowPct, true) : '',
    percentageValue,
    percentageDisplay:
      percentageValue !== null ? formatSignedPercent(percentageValue, true) : '',
  };
}

/**
 * Evaluates KPI health against target attainment for the Operational Monitor UI.
 * Matches reference thresholds: >=100% On Track, >=70% Warning, <70% Block.
 */
export function evaluateKpiMonitor(row: KpiRow): {
  status: KpiEvalStatus;
  badgeText: string;
  attainmentPct: number | null;
} {
  if (row.isFormulaAnomaly) {
    return { status: 'Invalid', badgeText: 'Invalid Rumus', attainmentPct: null };
  }
  if (row.currentPeriodValue === null || !Number.isFinite(row.currentPeriodValue)) {
    return { status: 'No Data', badgeText: 'No Data', attainmentPct: null };
  }
  const pct = row.percentageValue;
  if (pct === null || !Number.isFinite(pct)) {
    return { status: 'On Track', badgeText: 'On Track', attainmentPct: 100 };
  }
  if (pct >= 100) return { status: 'On Track', badgeText: 'On Track', attainmentPct: pct };
  if (pct >= 70) return { status: 'Warning', badgeText: 'Warning', attainmentPct: pct };
  return { status: 'Block', badgeText: 'Block', attainmentPct: pct };
}

/**
 * Builds Weekly / Monthly / Annually series for Mountain SVG Charts directly from the sheet.
 */
export function buildKpiSeries(
  row: KpiRow,
  months: MonthGroup[],
  weekSlots: WeekSlot[],
  dur: DurationGranularity,
): { labels: string[]; values: Array<number | null> } {
  if (dur === 'Weekly') {
    // Show Dec W1..Feb W3 (12 slots) or extend to cover latest filled slot
    let lastFilledIdx = -1;
    weekSlots.forEach((slot, idx) => {
      const v = row.weeklyValues[slot.key];
      if (v !== null && v !== undefined && Number.isFinite(v)) {
        lastFilledIdx = idx;
      }
    });
    const endIdx = Math.max(12, Math.min(weekSlots.length, lastFilledIdx + 4));
    const startIdx = Math.max(0, endIdx - 12);
    const slice = weekSlots.slice(startIdx, endIdx);
    return {
      labels: slice.map((s) => `${s.monthLabel.slice(0, 3)} ${s.weekLabel}`),
      values: slice.map((s) => row.weeklyValues[s.key] ?? null),
    };
  }

  if (dur === 'Monthly') {
    const sliceMonths = months.slice(0, 12);
    const labels = sliceMonths.map((m) =>
      m.label.includes('20') ? m.label.replace('20', '') : `${m.label.slice(0, 3)}`,
    );
    const values = sliceMonths.map((m) => {
      const mSlots = weekSlots.filter((s) => s.monthIndex === m.monthIndex);
      const nums = mSlots
        .map((s) => row.weeklyValues[s.key])
        .filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
      if (nums.length === 0) return null;
      if (row.aggregation === 'latest') return nums[nums.length - 1];
      const sum = nums.reduce((a, b) => a + b, 0);
      return row.aggregation === 'average' ? sum / nums.length : sum;
    });
    return { labels, values };
  }

  // Annually: 2026 (Dec), 2027 (Jan..Dec 2027), 2028..2031
  const yearGroups = [
    { label: '2026', startMonth: 0, endMonth: 0 },
    { label: '2027', startMonth: 1, endMonth: 12 },
    { label: '2028', startMonth: 13, endMonth: 24 },
    { label: '2029', startMonth: 25, endMonth: 36 },
    { label: '2030', startMonth: 37, endMonth: 48 },
    { label: '2031', startMonth: 49, endMonth: 59 },
  ];

  return {
    labels: yearGroups.map((y) => y.label),
    values: yearGroups.map((y) => {
      const ySlots = weekSlots.filter(
        (s) => s.monthIndex >= y.startMonth && s.monthIndex <= y.endMonth,
      );
      const nums = ySlots
        .map((s) => row.weeklyValues[s.key])
        .filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
      if (nums.length === 0) return null;
      if (row.aggregation === 'latest') return nums[nums.length - 1];
      const sum = nums.reduce((a, b) => a + b, 0);
      return row.aggregation === 'average' ? sum / nums.length : sum;
    }),
  };
}

export function evaluateAutoStatus(percentageValue: number | null): KpiStatus {
  if (percentageValue === null) return 'Warning';
  if (percentageValue >= 80) return 'Green';
  if (percentageValue >= 50) return 'Warning';
  return 'Block';
}

export function computeSummaryStats(rows: KpiRow[]): SummaryStats {
  const totalKpi = rows.length;
  const onTrackGreen = rows.filter((r) => r.status === 'Green').length;
  const warning = rows.filter((r) => r.status === 'Warning').length;
  const blockAtRisk = rows.filter((r) => r.status === 'Block').length;
  const onTrackRatePct = totalKpi > 0 ? (onTrackGreen / totalKpi) * 100 : 0;

  return {
    totalKpi,
    onTrackGreen,
    warning,
    blockAtRisk,
    onTrackRatePct,
    onTrackRateDisplay: `${onTrackRatePct.toFixed(1)}%`,
  };
}

function normalizeStatus(raw: string | undefined): KpiStatus {
  const s = (raw ?? '').trim().toLowerCase();
  if (s.includes('warn') || s.includes('yellow') || s.includes('amber')) return 'Warning';
  if (s.includes('block') || s.includes('risk') || s.includes('red')) return 'Block';
  return 'Green';
}

function normalizeUnitPeriod(raw: string | undefined): UnitPeriod {
  const s = (raw ?? '').trim().toLowerCase();
  if (s.startsWith('week')) return 'Weekly';
  if (s.startsWith('ann') || s.startsWith('year')) return 'Annual';
  return 'Monthly';
}

export function parseTrackerCsv(csvText: string, sourceLabel = 'Fish n Kids KPI Sheet'): TrackerSheet {
  const matrix = parseCsvMatrix(csvText);

  let headerRowIdx = matrix.findIndex(
    (r) => r[0]?.trim().toLowerCase() === 'kpi indicator',
  );
  if (headerRowIdx === -1) {
    headerRowIdx = 5;
  }

  const title = matrix[0]?.[0]?.trim() || 'FISH n KIDS — KPI CONTROL & PERFORMANCE TRACKER';
  const subtitle = matrix[1]?.[0]?.trim() || 'Weekly & Monthly KPI Monitoring';

  const monthHeaderRow = matrix[Math.max(0, headerRowIdx - 1)] ?? [];
  const colHeaderRow = matrix[headerRowIdx] ?? [];

  const months: MonthGroup[] = [];
  const weekSlots: WeekSlot[] = [];

  const weeklyStartCol = 10;
  let currentMonthIdx = -1;
  let currentMonthLabel = '';

  for (let c = weeklyStartCol; c < colHeaderRow.length; c++) {
    const weekLabel = (colHeaderRow[c] ?? '').trim();
    const monthCell = (monthHeaderRow[c] ?? '').trim();

    if (monthCell) {
      currentMonthIdx = months.length;
      currentMonthLabel = monthCell;
      months.push({
        monthIndex: currentMonthIdx,
        label: monthCell,
        startSlotIndex: weekSlots.length,
        weekCount: 0,
      });
    }

    if (weekLabel && currentMonthIdx >= 0) {
      const slotIndex = weekSlots.length;
      weekSlots.push({
        colIndex: c,
        monthIndex: currentMonthIdx,
        monthLabel: currentMonthLabel,
        weekLabel,
        key: `m${currentMonthIdx}_${weekLabel}_${slotIndex}`,
      });
      months[currentMonthIdx].weekCount += 1;
    }
  }

  const dataRows = matrix.slice(headerRowIdx + 1);
  const parsedRows: KpiRow[] = [];

  for (let idx = 0; idx < dataRows.length; idx++) {
    const cols = dataRows[idx];
    const indicator = (cols[0] ?? '').trim();
    if (!indicator) continue;

    const pic = (cols[1] ?? 'Sales').trim() || 'Sales';
    const targetRaw = (cols[2] ?? '').trim();
    const targetValue = parseNumericValue(targetRaw);
    const unitPeriod = normalizeUnitPeriod(cols[3]);
    const status = normalizeStatus(cols[4]);
    const achievementRawSheet = (cols[5] ?? '').trim();

    const weeklyRawStrings: Record<string, string> = {};
    const weeklyValues: Record<string, number | null> = {};
    const nonEmptySamples: string[] = [];

    for (const slot of weekSlots) {
      const rawCell = (cols[slot.colIndex] ?? '').trim();
      weeklyRawStrings[slot.key] = rawCell;
      const numVal = parseNumericValue(rawCell);
      weeklyValues[slot.key] = numVal;
      if (rawCell) nonEmptySamples.push(rawCell);
    }

    const format = detectFormat(indicator, targetRaw, nonEmptySamples);
    const aggregation = detectAggregation(indicator, unitPeriod);
    const direction = detectDirection(indicator, targetRaw);

    // Flag extreme percentage formatting anomaly in raw sheet (e.g. 9750000.0% in Material Cost Reduction)
    const rawAchNum = parseNumericValue(achievementRawSheet);
    const isFormulaAnomaly =
      achievementRawSheet.includes('%') && rawAchNum !== null && Math.abs(rawAchNum) > 10000;

    const baseRow: KpiRow = {
      id: `kpi-${idx + 1}-${indicator.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      code: `KPI-${String(idx + 1).padStart(2, '0')}`,
      indicator,
      pic,
      targetRaw,
      targetValue,
      unitPeriod,
      status,
      format,
      aggregation,
      direction,
      achievementRawSheet,
      isFormulaAnomaly,
      anomalyNote: isFormulaAnomaly
        ? `Format Achievement di Sheet (${achievementRawSheet}) tidak wajar — sistem memakai Current Periode mingguan yang tervalidasi`
        : undefined,
      achievementDisplay: achievementRawSheet,
      achievementValue: rawAchNum,
      prevPeriodDisplay: (cols[6] ?? '').trim(),
      prevPeriodValue: parseNumericValue(cols[6]),
      currentPeriodDisplay: (cols[7] ?? '').trim(),
      currentPeriodValue: parseNumericValue(cols[7]),
      improvementFlowDisplay: (cols[8] ?? '').trim(),
      improvementFlowPct: parseNumericValue(cols[8]),
      percentageDisplay: (cols[9] ?? '').trim(),
      percentageValue: parseNumericValue(cols[9]),
      weeklyValues,
      weeklyRawStrings,
      notes:
        direction === 'cost_reduction'
          ? 'Target specifies % material cost reduction vs. previous week'
          : undefined,
    };

    parsedRows.push(recalculateKpiRow(baseRow, months, weekSlots));
  }

  return {
    title,
    subtitle,
    months,
    weekSlots,
    rows: parsedRows,
    summary: computeSummaryStats(parsedRows),
    lastSyncedAt: new Date().toISOString(),
    sourceLabel,
  };
}

function escapeCsvCell(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function exportToSheetCsv(sheet: TrackerSheet): string {
  const totalCols = 10 + sheet.weekSlots.length;
  const blankPad = (arr: string[]) => {
    const padded = [...arr];
    while (padded.length < totalCols) padded.push('');
    return padded;
  };

  const summary = computeSummaryStats(sheet.rows);

  const row1 = blankPad([sheet.title]);
  const row2 = blankPad([sheet.subtitle]);
  const row3 = blankPad([
    'TOTAL KPI',
    'ON TRACK (GREEN)',
    '',
    'WARNING',
    '',
    'BLOCK / AT RISK',
    '',
    'ON-TRACK RATE',
  ]);
  const row4 = blankPad([
    String(summary.totalKpi),
    String(summary.onTrackGreen),
    '',
    String(summary.warning),
    '',
    String(summary.blockAtRisk),
    '',
    summary.onTrackRateDisplay,
  ]);

  const row5 = new Array<string>(totalCols).fill('');
  for (const m of sheet.months) {
    const colIdx = 10 + m.startSlotIndex;
    if (colIdx < totalCols) {
      row5[colIdx] = m.label;
    }
  }

  const row6 = [
    'KPI Indicator',
    'PIC',
    'Target',
    'Unit Period',
    'Status',
    'Achievement',
    'Prev Periode',
    'Current Periode',
    'Improvement\nFlow',
    'Percentage',
    ...sheet.weekSlots.map((s) => s.weekLabel),
  ];

  const dataLines = sheet.rows.map((r) => {
    const statusLabel = r.status === 'Block' ? 'Block / At Risk' : r.status;
    const baseCols = [
      r.indicator,
      r.pic,
      r.targetRaw,
      r.unitPeriod,
      statusLabel,
      r.achievementDisplay,
      r.prevPeriodDisplay,
      r.currentPeriodDisplay,
      r.improvementFlowDisplay,
      r.percentageDisplay,
    ];
    const weekCols = sheet.weekSlots.map((slot) => {
      const num = r.weeklyValues[slot.key];
      if (num === null || num === undefined) return '';
      return formatWeeklyCell(num, r.format);
    });
    return [...baseCols, ...weekCols];
  });

  const allRows = [row1, row2, row3, row4, row5, row6, ...dataLines];
  return allRows.map((line) => line.map(escapeCsvCell).join(',')).join('\r\n');
}

export function diffTrackerSheets(current: TrackerSheet, incoming: TrackerSheet): SyncDiffItem[] {
  const existingMap = new Map(current.rows.map((r) => [r.indicator.toLowerCase(), r]));
  const diffs: SyncDiffItem[] = [];

  for (const nextRow of incoming.rows) {
    const prevRow = existingMap.get(nextRow.indicator.toLowerCase());
    if (!prevRow) {
      diffs.push({
        indicator: nextRow.indicator,
        changeType: 'added',
        details: `New ${nextRow.unitPeriod} KPI (${nextRow.pic}) · Target ${nextRow.targetRaw}`,
      });
      continue;
    }

    const changedParts: string[] = [];
    if (prevRow.targetRaw !== nextRow.targetRaw) {
      changedParts.push(`Target ${prevRow.targetRaw} → ${nextRow.targetRaw}`);
    }
    if (prevRow.status !== nextRow.status) {
      changedParts.push(`Status ${prevRow.status} → ${nextRow.status}`);
    }
    if (prevRow.currentPeriodDisplay !== nextRow.currentPeriodDisplay) {
      changedParts.push(
        `Current ${prevRow.currentPeriodDisplay || '—'} → ${nextRow.currentPeriodDisplay || '—'}`,
      );
    }

    let weeklyDiffs = 0;
    for (const slot of incoming.weekSlots) {
      const oldVal = prevRow.weeklyValues[slot.key] ?? null;
      const newVal = nextRow.weeklyValues[slot.key] ?? null;
      if (oldVal !== newVal) weeklyDiffs++;
    }
    if (weeklyDiffs > 0) {
      changedParts.push(`${weeklyDiffs} weekly cell${weeklyDiffs > 1 ? 's' : ''} modified`);
    }

    diffs.push({
      indicator: nextRow.indicator,
      changeType: changedParts.length > 0 ? 'updated' : 'unchanged',
      details: changedParts.length > 0 ? changedParts.join(' · ') : 'Identical to current state',
    });
  }

  return diffs;
}

// ============================================================================
// PROJECTS & TASKS PARSING (FOR MASTER PROJECTS / ON GOING / FILTERED TASKS)
// ============================================================================
function parseFlexibleDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  const str = String(raw).trim();
  if (!str || str === '-' || str === '—') return null;

  const months: Record<string, number> = {
    jan: 0, januari: 0, january: 0,
    feb: 1, februari: 1, february: 1,
    mar: 2, maret: 2, march: 2,
    apr: 3, april: 3,
    mei: 4, may: 4,
    jun: 5, juni: 5, june: 5,
    jul: 6, juli: 6, july: 6,
    agu: 7, agt: 7, agustus: 7, aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    okt: 9, oktober: 9, oct: 9, october: 9,
    nov: 10, november: 10,
    des: 11, desember: 11, dec: 11, december: 11,
  };

  const dmyText = str.match(/^(\d{1,2})[\s\-\/]+([a-zA-Z]+)[\s\-\/,]+(\d{2,4})$/);
  if (dmyText) {
    const d = parseInt(dmyText[1], 10);
    const m = months[dmyText[2].toLowerCase()];
    let y = parseInt(dmyText[3], 10);
    if (y < 100) y += 2000;
    if (m !== undefined) return new Date(y, m, d);
  }

  const iso = str.match(/^(\d{4})[\-\/](\d{1,2})[\-\/](\d{1,2})/);
  if (iso) {
    return new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
  }

  const dmyNum = str.match(/^(\d{1,2})[\-\/](\d{1,2})[\-\/](\d{4})$/);
  if (dmyNum) {
    return new Date(parseInt(dmyNum[3], 10), parseInt(dmyNum[2], 10) - 1, parseInt(dmyNum[1], 10));
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDisplayDate(dateObj: Date | null, fallbackText: string): string {
  if (!dateObj) return fallbackText || '—';
  const monNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${dd} ${monNames[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
}

function getFieldByAliases(rowObj: Record<string, string>, aliases: string[]): string {
  const keys = Object.keys(rowObj);
  for (const alias of aliases) {
    const lowerAlias = alias.toLowerCase();
    const exactKey = keys.find((k) => k.trim().toLowerCase() === lowerAlias);
    if (exactKey && rowObj[exactKey] !== '') return rowObj[exactKey];
  }
  for (const alias of aliases) {
    const lowerAlias = alias.toLowerCase();
    const partialKey = keys.find((k) => k.trim().toLowerCase().includes(lowerAlias));
    if (partialKey && rowObj[partialKey] !== '') return rowObj[partialKey];
  }
  return '';
}

export function parseProjectsAndTasks(
  masterRows: Record<string, string>[],
  ongoingRows: Record<string, string>[],
  taskRows: Record<string, string>[],
): { projects: ProjectItem[]; tasks: ProjectItem[] } {
  const mergedMap = new Map<string, ProjectItem>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upsertProject = (row: Record<string, string>, sourceTag: string) => {
    const name = getFieldByAliases(row, ['project', 'nama project', 'proyek', 'project name', 'task', 'nama tugas']);
    if (!name) return;

    const key = name.trim().toLowerCase();
    const existing = mergedMap.get(key);

    const divRaw = getFieldByAliases(row, ['division', 'divisi', 'department']) || existing?.division || 'Sales';
    let division = 'Sales';
    if (/market/i.test(divRaw)) division = 'Marketing';
    else if (/prod/i.test(divRaw)) division = 'Production';

    const picRaw = getFieldByAliases(row, ['pic', 'pic utama', 'owner', 'lead', 'assignee']);
    const picId = normalizeEmployeeId(picRaw) || existing?.pic || 'EMP-01';

    const teamRaw = getFieldByAliases(row, ['team', 'tim', 'member', 'anggota', 'support']);
    const parsedTeam = teamRaw
      ? parseTeamList(teamRaw)
      : { ids: existing?.team || [], label: existing?.teamLabel || '' };

    const createdRaw = getFieldByAliases(row, ['created', 'created date', 'tanggal buat']) || existing?.created || '—';
    const startRaw = getFieldByAliases(row, ['start', 'start date', 'mulai']) || existing?.start || '';
    const deadlineRaw = getFieldByAliases(row, ['deadline', 'due', 'due date', 'tenggat', 'end date']) || existing?.deadline || '';

    const startDateObj = parseFlexibleDate(startRaw);
    const deadlineDateObj = parseFlexibleDate(deadlineRaw);

    const priority = getFieldByAliases(row, ['priority', 'prioritas']) || existing?.priority || 'Medium';
    const overrideRaw = getFieldByAliases(row, ['override', 'manual status', 'status override']) || existing?.override || 'Auto';
    const sheetStatusRaw = getFieldByAliases(row, ['status', 'sheet status', 'progress']) || existing?.sheetStatus || 'On Going';
    const linkRaw = getFieldByAliases(row, ['link', 'deliverable', 'url', 'drive']) || existing?.link || '';

    let daysLeft = 0;
    if (deadlineDateObj) {
      daysLeft = Math.round((deadlineDateObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }

    const isDoneOverride = /done|selesai|complete/i.test(overrideRaw) || /done|selesai|complete/i.test(sheetStatusRaw);
    const isBlockedOverride = /block|kendala|terhambat/i.test(overrideRaw) || /block|kendala|terhambat/i.test(sheetStatusRaw);
    const isToDoOverride = /to\s*do|belum/i.test(overrideRaw) || /to\s*do|belum/i.test(sheetStatusRaw);

    let systemStatus: ProjectItem['systemStatus'] = 'On Going';
    let anomalyNote = '';

    if (isDoneOverride) {
      systemStatus = 'Done';
      if (startDateObj && startDateObj.getTime() > today.getTime()) {
        anomalyNote = `Override Done sebelum Start Date ${formatDisplayDate(startDateObj, startRaw)}`;
      }
    } else if (isBlockedOverride) {
      systemStatus = 'Blocked';
      if (startDateObj && startDateObj.getTime() > today.getTime()) {
        anomalyNote = `Override Blocked sebelum Start Date ${formatDisplayDate(startDateObj, startRaw)}`;
      }
    } else if (deadlineDateObj && daysLeft < 0) {
      systemStatus = 'Overdue';
      anomalyNote = `Deadline ${formatDisplayDate(deadlineDateObj, deadlineRaw)} lewat · Sheet ${sheetStatusRaw}`;
    } else if (isToDoOverride && startDateObj && startDateObj.getTime() <= today.getTime()) {
      systemStatus = 'At Risk';
      anomalyNote = `Override To Do lewat Start Date ${formatDisplayDate(startDateObj, startRaw)}`;
    } else if (deadlineDateObj && daysLeft <= 5) {
      systemStatus = 'At Risk';
      anomalyNote = `Sisa ${daysLeft} hari menuju deadline`;
    } else if (startDateObj && startDateObj.getTime() > today.getTime()) {
      systemStatus = 'To Do';
    }

    mergedMap.set(key, {
      id: existing?.id || `PRJ-${String(mergedMap.size + 1).padStart(2, '0')}`,
      name,
      created: createdRaw,
      start: formatDisplayDate(startDateObj, startRaw),
      deadline: formatDisplayDate(deadlineDateObj, deadlineRaw),
      daysLeft,
      division,
      pic: picId,
      team: parsedTeam.ids,
      teamLabel: parsedTeam.label,
      priority,
      override: overrideRaw,
      sheetStatus: sheetStatusRaw,
      systemStatus,
      anomalyNote,
      link: linkRaw,
      sourceTag,
    });
  };

  masterRows.forEach((r) => upsertProject(r, 'Master Projects'));
  ongoingRows.forEach((r) => upsertProject(r, 'On Going Projects'));

  const tasks: ProjectItem[] = [];
  taskRows.forEach((r, i) => {
    const taskTitle = getFieldByAliases(r, ['task', 'nama tugas', 'aktivitas', 'pekerjaan', 'project']);
    if (!taskTitle) return;
    const picRaw = getFieldByAliases(r, ['pic', 'assignee', 'owner', 'nama']);
    const picId = normalizeEmployeeId(picRaw) || 'EMP-01';
    const statusRaw = getFieldByAliases(r, ['status', 'progress']) || 'On Going';
    const deadlineRaw = getFieldByAliases(r, ['deadline', 'due', 'tenggat']) || '—';
    const divRaw = getFieldByAliases(r, ['division', 'divisi']) || EMP_MAP[picId]?.division || 'Sales';

    tasks.push({
      id: `TSK-${i + 1}`,
      name: taskTitle,
      created: '—',
      pic: picId,
      team: [],
      teamLabel: '',
      division: divRaw,
      priority: getFieldByAliases(r, ['priority', 'prioritas']) || 'Medium',
      start: getFieldByAliases(r, ['start', 'mulai']) || '—',
      deadline: deadlineRaw,
      daysLeft: 0,
      override: 'Auto',
      sheetStatus: statusRaw,
      systemStatus: /done|selesai/i.test(statusRaw)
        ? 'Done'
        : /block/i.test(statusRaw)
          ? 'Blocked'
          : 'On Going',
      anomalyNote: 'Dari tab Filtered Tasks',
      link: getFieldByAliases(r, ['link', 'url']) || '',
      sourceTag: 'Filtered Tasks',
    });
  });

  return {
    projects: Array.from(mergedMap.values()),
    tasks,
  };
}

export function collectSheetAnomalies(rows: KpiRow[], projects: ProjectItem[]): AnomalyItem[] {
  const anomalies: AnomalyItem[] = [];
  for (const k of rows) {
    if (k.isFormulaAnomaly) {
      anomalies.push({
        code: `${k.code} · Anomali Rumus Sheet`,
        title: k.indicator,
        detail: k.anomalyNote || `Nilai mentah Sheet tidak wajar: ${k.achievementRawSheet}`,
        severity: 'red',
      });
    }
  }
  for (const p of projects) {
    if (p.anomalyNote) {
      anomalies.push({
        code: `${p.id} · ${p.systemStatus}`,
        title: p.name,
        detail: p.anomalyNote,
        severity: p.systemStatus === 'Overdue' || p.systemStatus === 'Blocked' ? 'red' : 'amber',
      });
    }
  }
  return anomalies;
}

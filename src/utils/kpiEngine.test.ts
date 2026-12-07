import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildKpiSeries,
  collectSheetAnomalies,
  computeSummaryStats,
  diffTrackerSheets,
  evaluateAutoStatus,
  evaluateKpiMonitor,
  exportToSheetCsv,
  normalizeGoogleSheetCsvUrl,
  parseProjectsAndTasks,
  parseTrackerCsv,
  recalculateKpiRow,
} from './kpiEngine';

const csvPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/Fish_n_Kids_-_KPI_Monitoring_607257c8',
);
const rawSheetCsv = fs.readFileSync(csvPath, 'utf8');

test('parses FISH n KIDS CSV header, months, and all 13 KPI rows accurately', () => {
  const sheet = parseTrackerCsv(rawSheetCsv);
  assert.equal(sheet.rows.length, 13);
  assert.equal(sheet.summary.totalKpi, 13);
  assert.equal(sheet.summary.onTrackGreen, 13);
  assert.equal(sheet.summary.warning, 0);
  assert.equal(sheet.summary.blockAtRisk, 0);
  assert.equal(sheet.summary.onTrackRateDisplay, '100.0%');

  assert.equal(sheet.months[0].label, 'Dec');
  assert.equal(sheet.months[0].weekCount, 5);
  assert.equal(sheet.months[1].label, 'Jan');
  assert.equal(sheet.months[1].weekCount, 4);
  assert.equal(sheet.months[sheet.months.length - 1].label, 'Nov 2031');
});

test('derived metrics match the exact values in the Fish n Kids sheet for all 13 KPIs', () => {
  const sheet = parseTrackerCsv(rawSheetCsv);
  const byName = new Map(sheet.rows.map((r) => [r.indicator, r]));

  const expected: Array<{
    name: string;
    prev: string;
    curr: string;
    flow: string;
    pct: string;
  }> = [
    { name: 'Revenue', prev: '6,795,000', curr: '16,255,500', flow: '+139.2%', pct: '+98.5%' },
    { name: 'Profit', prev: '1,583,000', curr: '5,195,000', flow: '+228.2%', pct: '+129.9%' },
    { name: 'Pcs', prev: '3,520', curr: '2,110', flow: '-40.1%', pct: '+46.9%' },
    { name: 'Customer Repeat Order Rate', prev: '50.00%', curr: '71.25%', flow: '+42.5%', pct: '+356.3%' },
    { name: 'New Resellers', prev: '', curr: '4', flow: '0.0%', pct: '+20.0%' },
    { name: 'Average Order Value / AOV', prev: '102,000', curr: '207,500', flow: '+103.4%', pct: '+115.3%' },
    { name: 'Marketplace Conversion Rate', prev: '98.00%', curr: '22.50%', flow: '-77.0%', pct: '+33.6%' },
    { name: 'Reseller Conversion Rate', prev: '', curr: '32.22%', flow: '0.0%', pct: '+32.2%' },
    { name: 'ROAS', prev: '1.7x', curr: '2.8x', flow: '+70.2%', pct: '+70.6%' },
    { name: 'Ads CPC', prev: '1,500', curr: '1,500', flow: '0.0%', pct: '+100.0%' },
    { name: 'Ads CTR', prev: '69.00%', curr: '23.00%', flow: '-66.7%', pct: '+57.5%' },
    { name: 'Material Cost Reduction', prev: '99,000', curr: '97,500', flow: '+1.5%', pct: '+30.3%' },
    { name: 'Reject Rate', prev: '0.00%', curr: '3.00%', flow: '-3.0%', pct: '+333.3%' },
  ];

  for (const exp of expected) {
    const row = byName.get(exp.name);
    assert.ok(row, `Missing row ${exp.name}`);
    assert.equal(row.prevPeriodDisplay, exp.prev, `${exp.name} prevPeriodDisplay`);
    assert.equal(row.currentPeriodDisplay, exp.curr, `${exp.name} currentPeriodDisplay`);
    assert.equal(row.improvementFlowDisplay, exp.flow, `${exp.name} improvementFlowDisplay`);
    assert.equal(row.percentageDisplay, exp.pct, `${exp.name} percentageDisplay`);
  }
});

test('builds Weekly, Monthly, and Annually mountain chart series accurately from sheet data', () => {
  const sheet = parseTrackerCsv(rawSheetCsv);
  const revenue = sheet.rows[0];

  const weekly = buildKpiSeries(revenue, sheet.months, sheet.weekSlots, 'Weekly');
  assert.equal(weekly.labels[0], 'Dec W1');
  assert.equal(weekly.values[0], 4000000);
  assert.equal(weekly.values[5], 7085000);

  const monthly = buildKpiSeries(revenue, sheet.months, sheet.weekSlots, 'Monthly');
  assert.equal(monthly.labels[0], 'Dec');
  assert.equal(monthly.values[0], 6795000);
  assert.equal(monthly.values[1], 16255500);

  const annually = buildKpiSeries(revenue, sheet.months, sheet.weekSlots, 'Annually');
  assert.equal(annually.labels[0], '2026');
  assert.equal(annually.values[0], 6795000);
  assert.equal(annually.values[1], 16255500);
});

test('flags Material Cost Reduction raw sheet anomaly and evaluates monitor statuses honestly', () => {
  const sheet = parseTrackerCsv(rawSheetCsv);
  const byName = new Map(sheet.rows.map((r) => [r.indicator, r]));

  const matCost = byName.get('Material Cost Reduction')!;
  assert.equal(matCost.isFormulaAnomaly, true);
  assert.equal(evaluateKpiMonitor(matCost).status, 'Invalid');

  assert.equal(evaluateKpiMonitor(byName.get('Profit')!).status, 'On Track');
  assert.equal(evaluateKpiMonitor(byName.get('Revenue')!).status, 'Warning'); // 98.5% < 100%
  assert.equal(evaluateKpiMonitor(byName.get('Pcs')!).status, 'Block'); // 46.9% < 70%

  const anomalies = collectSheetAnomalies(sheet.rows, []);
  assert.equal(anomalies.length, 1);
  assert.equal(anomalies[0].title, 'Material Cost Reduction');
});

test('editing a weekly cell recalculates Current Periode, Flow, and Percentage in real time', () => {
  const sheet = parseTrackerCsv(rawSheetCsv);
  const revenue = sheet.rows[0];
  const febW1Slot = sheet.weekSlots.find((s) => s.monthLabel === 'Feb' && s.weekLabel === 'W1');
  assert.ok(febW1Slot);

  const updated = recalculateKpiRow(
    {
      ...revenue,
      weeklyValues: { ...revenue.weeklyValues, [febW1Slot.key]: 8250000 },
    },
    sheet.months,
    sheet.weekSlots,
  );

  assert.equal(updated.prevPeriodDisplay, '16,255,500');
  assert.equal(updated.currentPeriodDisplay, '8,250,000');
  assert.equal(updated.percentageDisplay, '+50.0%');
});

test('auto-status evaluator and summary counter reflect status changes accurately', () => {
  assert.equal(evaluateAutoStatus(98.5), 'Green');
  assert.equal(evaluateAutoStatus(65.0), 'Warning');
  assert.equal(evaluateAutoStatus(32.2), 'Block');

  const sheet = parseTrackerCsv(rawSheetCsv);
  const modifiedRows = sheet.rows.map((r, idx) =>
    idx === 0 ? { ...r, status: 'Warning' as const } : idx === 1 ? { ...r, status: 'Block' as const } : r,
  );
  const stats = computeSummaryStats(modifiedRows);
  assert.equal(stats.totalKpi, 13);
  assert.equal(stats.onTrackGreen, 11);
  assert.equal(stats.warning, 1);
  assert.equal(stats.blockAtRisk, 1);
  assert.equal(stats.onTrackRateDisplay, '84.6%');
});

test('normalizes Google Sheets URLs and parses projects/tasks cleanly', () => {
  assert.equal(
    normalizeGoogleSheetCsvUrl('https://docs.google.com/spreadsheets/d/abc123/edit#gid=456'),
    'https://docs.google.com/spreadsheets/d/abc123/export?format=csv&gid=456',
  );

  const { projects } = parseProjectsAndTasks(
    [
      {
        Project: 'Shopee Live Campaign',
        Division: 'Marketing',
        PIC: 'Febrianti Putri',
        Team: 'Tuti, Karima',
        Start: '01 Dec 2026',
        Deadline: '20 Dec 2026',
        Status: 'On Going',
      },
    ],
    [],
    [],
  );
  assert.equal(projects.length, 1);
  assert.equal(projects[0].pic, 'EMP-04');
  assert.deepEqual(projects[0].team, ['EMP-05', 'EMP-06']);
});

test('CSV export round-trips cleanly back through parseTrackerCsv with zero diff', () => {
  const original = parseTrackerCsv(rawSheetCsv);
  const exported = exportToSheetCsv(original);
  const reimported = parseTrackerCsv(exported);

  assert.equal(reimported.rows.length, original.rows.length);
  const diffs = diffTrackerSheets(original, reimported);
  assert.ok(diffs.every((d) => d.changeType === 'unchanged'));
});

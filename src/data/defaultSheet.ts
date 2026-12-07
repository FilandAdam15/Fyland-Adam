import { TrackerSheet } from '../types/kpi';
import { parseTrackerCsv } from '../utils/kpiEngine';

export const ASSET_SHEET_URL = '/assets/aistudio/Fish_n_Kids_-_KPI_Monitoring_607257c8';

const MONTH_PREFIX_TEMPLATE = [
  { label: 'Dec', weeks: 5 },
  { label: 'Jan', weeks: 4 },
  { label: 'Feb', weeks: 4 },
  { label: 'Mar', weeks: 5 },
  { label: 'Apr', weeks: 4 },
  { label: 'May', weeks: 4 },
  { label: 'Jun', weeks: 5 },
  { label: 'Jul 2027', weeks: 4 },
  { label: 'Aug 2027', weeks: 4 },
  { label: 'Sep 2027', weeks: 5 },
  { label: 'Oct 2027', weeks: 4 },
  { label: 'Nov 2027', weeks: 4 },
  { label: 'Dec 2027', weeks: 5 },
  { label: 'Jan 2028', weeks: 4 },
  { label: 'Feb 2028', weeks: 4 },
  { label: 'Mar 2028', weeks: 5 },
  { label: 'Apr 2028', weeks: 4 },
  { label: 'May 2028', weeks: 4 },
  { label: 'Jun 2028', weeks: 5 },
  { label: 'Jul 2028', weeks: 4 },
  { label: 'Aug 2028', weeks: 4 },
  { label: 'Sep 2028', weeks: 5 },
  { label: 'Oct 2028', weeks: 4 },
  { label: 'Nov 2028', weeks: 4 },
  { label: 'Dec 2028', weeks: 5 },
  { label: 'Jan 2029', weeks: 4 },
  { label: 'Feb 2029', weeks: 4 },
  { label: 'Mar 2029', weeks: 5 },
  { label: 'Apr 2029', weeks: 4 },
  { label: 'May 2029', weeks: 4 },
  { label: 'Jun 2029', weeks: 5 },
  { label: 'Jul 2029', weeks: 4 },
  { label: 'Aug 2029', weeks: 4 },
  { label: 'Sep 2029', weeks: 5 },
  { label: 'Oct 2029', weeks: 4 },
  { label: 'November 2029', weeks: 4 },
  { label: 'Dec 2029', weeks: 5 },
  { label: 'Jan 2030', weeks: 4 },
  { label: 'Feb 2030', weeks: 4 },
  { label: 'Mar 2030', weeks: 5 },
  { label: 'Apr 2030', weeks: 4 },
  { label: 'May 2030', weeks: 4 },
  { label: 'Jun 2030', weeks: 5 },
  { label: 'Jul 2030', weeks: 4 },
  { label: 'Aug 2030', weeks: 4 },
  { label: 'Sep 2030', weeks: 5 },
  { label: 'Oct 2030', weeks: 4 },
  { label: 'Nov 2030', weeks: 4 },
  { label: 'Dec 2030', weeks: 5 },
  { label: 'Jan 2031', weeks: 4 },
  { label: 'Feb 2031', weeks: 4 },
  { label: 'Mar 2031', weeks: 5 },
  { label: 'Apr 2031', weeks: 4 },
  { label: 'May 2031', weeks: 4 },
  { label: 'Jun 2031', weeks: 5 },
  { label: 'Jul 2031', weeks: 4 },
  { label: 'Aug 2031', weeks: 4 },
  { label: 'Sep 2031', weeks: 5 },
  { label: 'Oct 2031', weeks: 4 },
  { label: 'Nov 2031', weeks: 4 },
];

function buildFallbackCsv(): string {
  const monthCols: string[] = [];
  const weekCols: string[] = [];
  for (const m of MONTH_PREFIX_TEMPLATE) {
    monthCols.push(m.label);
    for (let i = 1; i < m.weeks; i++) monthCols.push('');
    for (let w = 1; w <= m.weeks; w++) weekCols.push(`W${w}`);
  }
  const padCount = weekCols.length;
  const pad = (cols: string[]) => {
    const out = [...cols];
    while (out.length < 10 + padCount) out.push('');
    return out.join(',');
  };

  const rows = [
    pad(['FISH n KIDS — KPI CONTROL & PERFORMANCE TRACKER']),
    pad(['Weekly & Monthly KPI Monitoring']),
    pad(['TOTAL KPI', 'ON TRACK (GREEN)', '', 'WARNING', '', 'BLOCK / AT RISK', '', 'ON-TRACK RATE']),
    pad(['13', '13', '', '0', '', '0', '', '100.0%']),
    ['', '', '', '', '', '', '', '', '', '', ...monthCols].join(','),
    [
      'KPI Indicator',
      'PIC',
      'Target',
      'Unit Period',
      'Status',
      'Achievement',
      'Prev Periode',
      'Current Periode',
      '"Improvement\nFlow"',
      'Percentage',
      ...weekCols,
    ].join(','),
    pad(['Revenue', 'Sales', '"16,500,000"', 'Monthly', 'Green', '"16,255,500"', '"6,795,000"', '"16,255,500"', '+139.2%', '+98.5%', '"4,000,000"', '"750,000"', '"850,000"', '"695,000"', '"500,000"', '"7,085,000"', '"7,650,000"', '"760,500"', '"760,000"']),
    pad(['Profit', 'Sales', '"4,000,000"', 'Monthly', 'Green', '"5,195,000"', '"1,583,000"', '"5,195,000"', '+228.2%', '+129.9%', '"1,200,000"', '"80,000"', '"123,000"', '"100,000"', '"80,000"', '"2,500,000"', '"2,450,000"', '"120,000"', '"125,000"']),
    pad(['Pcs', 'Sales', '"4,500"', 'Monthly', 'Green', '"2,110"', '"3,520"', '"2,110"', '-40.1%', '+46.9%', '"1,200"', '400', '600', '540', '780', '"1,250"', '700', '70', '90']),
    pad(['Customer Repeat Order Rate', 'Sales', '20.0%', 'Monthly', 'Green', '71.3%', '50.00%', '71.25%', '+42.5%', '+356.3%', '50.00%', '50.00%', '50.00%', '50.00%', '50.00%', '90.00%', '45.00%', '60.00%', '90.00%']),
    pad(['New Resellers', 'Sales', '20', 'Annual', 'Green', '4', '', '4', '0.0%', '+20.0%', '0', '0', '0', '1', '1', '0', '0', '0', '2']),
    pad(['Average Order Value / AOV', 'Sales', '"180,000"', 'Monthly', 'Green', '"207,500"', '"102,000"', '"207,500"', '+103.4%', '+115.3%', '"120,000"', '"80,000"', '"40,000"', '"230,000"', '"40,000"', '"140,000"', '"180,000"', '"60,000"', '"450,000"']),
    pad(['Marketplace Conversion Rate', 'Sales', '67.0%', 'Monthly', 'Green', '22.5%', '98.00%', '22.50%', '-77.0%', '+33.6%', '90.00%', '100.00%', '100.00%', '100.00%', '100.00%', '90.00%', '0.00%', '0.00%', '0.00%']),
    pad(['Reseller Conversion Rate', 'Sales', '100.0%', 'Annual', 'Green', '32.2%', '', '32.22%', '0.0%', '+32.2%', '90.00%', '0.00%', '0.00%', '0.00%', '0.00%', '30.00%', '0.00%', '90.00%', '80.00%']),
    pad(['ROAS', 'Marketing', '4.0x', 'Monthly', 'Green', '2.8x', '1.7x', '2.8x', '+70.2%', '+70.6%', '3.0x', '2.3x', '3.0x', '0.0x', '0.0x', '5.0x', '4.3x', '0.0x', '2.0x']),
    pad(['Ads CPC', 'Marketing', '"1,500"', 'Weekly', 'Green', '"1,500"', '"1,500"', '"1,500"', '0.0%', '+100.0%', '"10,000"', '10000', '10000', '10000', '10000', '1500', '1500', '1500', '1500']),
    pad(['Ads CTR', 'Marketing', '40.0%', 'Weekly', 'Green', '23.0%', '69.00%', '23.00%', '-66.7%', '+57.5%', '50.00%', '30.00%', '40.00%', '60.00%', '90.00%', '36.00%', '50.00%', '69.00%', '23.00%']),
    pad(['Material Cost Reduction', 'Production', '-5.0%', 'Weekly', 'Green', '9750000.0%', '"99,000"', '"97,500"', '+1.5%', '+30.3%', '"100,000"', '"90,000"', '"50,000"', '"67,000"', '"100,000"', '"99,000"', '"78,000"', '"99,000"', '"97,500"']),
    pad(['Reject Rate', 'Production', '10.0%', 'Weekly', 'Green', '3.0%', '0.00%', '3.00%', '-3.0%', '+333.3%', '0.00%', '0.00%', '3.00%']),
  ];
  return rows.join('\n');
}

export function getInitialFallbackSheet(): TrackerSheet {
  return parseTrackerCsv(buildFallbackCsv(), 'Fish_n_Kids_-_KPI_Monitoring');
}

export async function fetchOriginalAssetSheet(): Promise<TrackerSheet> {
  const res = await fetch(ASSET_SHEET_URL, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to load sheet asset (${res.status})`);
  }
  const text = await res.text();
  return parseTrackerCsv(text, 'Fish_n_Kids_-_KPI_Monitoring');
}

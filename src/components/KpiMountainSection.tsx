import React from 'react';
import {
  DurationGranularity,
  KpiEvalStatus,
  KpiRow,
  MonthGroup,
  WeekSlot,
} from '../types/kpi';
import { evaluateKpiMonitor } from '../utils/kpiEngine';
import { MountainChartCard } from './MountainChartCard';

interface KpiMountainSectionProps {
  rows: KpiRow[];
  months: MonthGroup[];
  weekSlots: WeekSlot[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  division: string;
  onChangeDivision: (div: string) => void;
  kpiStatusFilter: KpiEvalStatus | 'Semua';
  onChangeKpiStatusFilter: (status: KpiEvalStatus | 'Semua') => void;
  globalDuration: DurationGranularity;
  onChangeGlobalDuration: (dur: DurationGranularity) => void;
  perKpiDuration: Record<string, DurationGranularity>;
  onChangeSingleDuration: (kpiId: string, dur: DurationGranularity) => void;
  onInspectKpi: (kpiId: string) => void;
}

const DIVISIONS = ['Semua', 'Sales', 'Marketing', 'Production'];
const STATUS_FILTERS: Array<KpiEvalStatus | 'Semua'> = [
  'Semua',
  'On Track',
  'Warning',
  'Block',
  'No Data',
  'Invalid',
];
const DURATIONS: DurationGranularity[] = ['Weekly', 'Monthly', 'Annually'];

export const KpiMountainSection: React.FC<KpiMountainSectionProps> = ({
  rows,
  months,
  weekSlots,
  searchQuery,
  onSearchChange,
  division,
  onChangeDivision,
  kpiStatusFilter,
  onChangeKpiStatusFilter,
  globalDuration,
  onChangeGlobalDuration,
  perKpiDuration,
  onChangeSingleDuration,
  onInspectKpi,
}) => {
  const q = searchQuery.trim().toLowerCase();

  const filtered = rows.filter((kpi) => {
    const divMatch = division === 'Semua' || kpi.pic.toLowerCase() === division.toLowerCase();
    if (!divMatch) return false;
    if (
      q &&
      !kpi.indicator.toLowerCase().includes(q) &&
      !kpi.code.toLowerCase().includes(q) &&
      !kpi.pic.toLowerCase().includes(q)
    ) {
      return false;
    }
    const evalRes = evaluateKpiMonitor(kpi);
    return kpiStatusFilter === 'Semua' || evalRes.status === kpiStatusFilter;
  });

  return (
    <section className="space-y-3.5" aria-label="Alur Performa per KPI">
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="font-heading text-[17px] font-bold">Alur Performa per KPI</h2>
          <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
            Grafik alur tervalidasi · Sorot titik grafik untuk rincian periode atau klik Detail untuk edit
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Division Segmented Filter */}
          <div
            role="group"
            aria-label="Filter Divisi Grafik KPI"
            className="flex flex-wrap items-center gap-0.5 rounded-xl border p-1"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            {DIVISIONS.map((div) => {
              const isAct = division === div;
              return (
                <button
                  key={div}
                  type="button"
                  onClick={() => onChangeDivision(div)}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition"
                  style={{
                    backgroundColor: isAct ? 'var(--bg-surface-solid)' : 'transparent',
                    color: isAct ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    boxShadow: isAct ? '0 1px 3px rgba(15,23,42,0.08)' : 'none',
                  }}
                >
                  {div}
                </button>
              );
            })}
          </div>

          {/* Status Segmented Filter */}
          <div
            role="group"
            aria-label="Filter Status Evaluasi KPI"
            className="flex flex-wrap items-center gap-0.5 rounded-xl border p-1"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            {STATUS_FILTERS.map((st) => {
              const isAct = kpiStatusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangeKpiStatusFilter(st)}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition"
                  style={{
                    backgroundColor: isAct ? 'var(--bg-surface-solid)' : 'transparent',
                    color: isAct ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    boxShadow: isAct ? '0 1px 3px rgba(15,23,42,0.08)' : 'none',
                  }}
                >
                  {st}
                </button>
              );
            })}
          </div>

          {/* Global Granularity Switcher */}
          <div
            role="group"
            aria-label="Granularitas Grafik Global"
            className="flex items-center gap-0.5 rounded-xl border p-1"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            {DURATIONS.map((dur) => {
              const isAct = globalDuration === dur;
              return (
                <button
                  key={dur}
                  type="button"
                  onClick={() => onChangeGlobalDuration(dur)}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition"
                  style={{
                    backgroundColor: isAct ? 'var(--bg-surface-solid)' : 'transparent',
                    color: isAct ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    boxShadow: isAct ? '0 1px 3px rgba(15,23,42,0.08)' : 'none',
                  }}
                >
                  {dur}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Elongated Horizontal Glass Mountain Flow Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div
            className="surface-card flex flex-col items-center justify-center gap-2 p-8 text-center text-xs"
            style={{ color: 'var(--ink-muted)' }}
          >
            <span>Tidak ada KPI pada filter atau pencarian saat ini.</span>
            {(searchQuery || division !== 'Semua' || kpiStatusFilter !== 'Semua') && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onChangeDivision('Semua');
                  onChangeKpiStatusFilter('Semua');
                }}
                className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-blue)' }}
              >
                Reset Filter KPI
              </button>
            )}
          </div>
        ) : (
          filtered.map((kpi) => (
            <MountainChartCard
              key={kpi.id}
              kpi={kpi}
              months={months}
              weekSlots={weekSlots}
              duration={perKpiDuration[kpi.id] ?? globalDuration}
              onChangeDuration={(dur) => onChangeSingleDuration(kpi.id, dur)}
              onInspectKpi={onInspectKpi}
            />
          ))
        )}
      </div>
    </section>
  );
};

import React from 'react';
import { KpiRow, ProjectItem } from '../types/kpi';
import { evaluateKpiMonitor } from '../utils/kpiEngine';

interface PulseStripProps {
  rows: KpiRow[];
  projects: ProjectItem[];
  division: string;
}

const RadialGaugeRing: React.FC<{
  percent: number;
  strokeColor: string;
  trackColor?: string;
}> = ({ percent, strokeColor, trackColor = 'rgba(148, 163, 184, 0.24)' }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <svg viewBox="0 0 46 46" className="h-11 w-11 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="23" cy="23" r={r} fill="none" stroke={trackColor} strokeWidth="4.5" />
      <circle
        cx="23"
        cy="23"
        r={r}
        fill="none"
        stroke={strokeColor}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
      />
    </svg>
  );
};

export const PulseStrip: React.FC<PulseStripProps> = ({ rows, projects, division }) => {
  const kpis = rows.filter((k) => division === 'Semua' || k.pic.toLowerCase() === division.toLowerCase());
  const projs = projects.filter(
    (p) => division === 'Semua' || p.division.toLowerCase() === division.toLowerCase(),
  );

  const evals = kpis.map(evaluateKpiMonitor);
  const noDataCount = evals.filter((e) => e.status === 'No Data').length;
  const invalidCount = evals.filter((e) => e.status === 'Invalid').length;
  const validEvals = evals.filter((e) => e.status !== 'Invalid' && e.status !== 'No Data');

  const onTrackCount = validEvals.filter((e) => e.status === 'On Track').length;
  const warnCount = validEvals.filter((e) => e.status === 'Warning').length;
  const blockKpiCount = validEvals.filter((e) => e.status === 'Block').length;

  const onGoingProj = projs.filter((p) => p.systemStatus === 'On Going').length;
  const overdueProj = projs.filter((p) => p.systemStatus === 'Overdue').length;
  const atRiskProj = projs.filter((p) => p.systemStatus === 'At Risk').length;
  const blockedProj = projs.filter((p) => p.systemStatus === 'Blocked').length;

  const hasAnyData = validEvals.length > 0 || projs.length > 0;
  const actionTotal = overdueProj + blockedProj + blockKpiCount;

  const sheetGreenCount = kpis.filter((k) => k.status === 'Green').length;
  const sheetClaimPct = kpis.length ? Math.round((sheetGreenCount / kpis.length) * 100) : 0;

  const kpiPctNum = validEvals.length ? (onTrackCount / validEvals.length) * 100 : 0;
  const kpiRate = validEvals.length ? kpiPctNum.toFixed(1) : null;
  const [kpiInt, kpiDec] = kpiRate ? kpiRate.split('.') : ['—', ''];

  const covPctNum =
    kpis.length && (validEvals.length > 0 || invalidCount > 0)
      ? (validEvals.length / kpis.length) * 100
      : 0;
  const covRate =
    kpis.length && (validEvals.length > 0 || invalidCount > 0) ? covPctNum.toFixed(1) : null;
  const [covInt, covDec] = covRate ? covRate.split('.') : ['—', ''];

  return (
    <section
      aria-label="Ringkasan Pulse KPI dan Proyek"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12"
    >
      {/* Card 1: Perlu Tindakan */}
      <div className="pulse-holo-card pulse-holo-danger flex flex-col justify-between rounded-[20px] p-4 lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
            Perlu Tindakan
          </span>
          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-300">
            Prioritas
          </span>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="font-metric text-[30px] leading-none font-bold" data-testid="pulse-action-count">
            {hasAnyData ? actionTotal : '—'}
          </span>
          <span className="font-metric text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
            Item
          </span>
        </div>
        <div className="mt-2.5 text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
          {hasAnyData
            ? `${overdueProj} Overdue · ${blockedProj} Blocked · ${blockKpiCount} KPI Block`
            : '— Overdue · — Blocked · — KPI Block'}
        </div>
      </div>

      {/* Card 2: KPI Tervalidasi (Soft Blue / Dark Blue Glass + Radial Ring) */}
      <div className="pulse-holo-card pulse-holo-blue flex flex-col justify-between rounded-[20px] p-4 lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
            KPI Tervalidasi
          </span>
          <span className="font-metric text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
            {validEvals.length > 0 ? `Sheet Klaim: ${sheetClaimPct}%` : 'Sheet Klaim: —'}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <div className="font-metric text-[30px] leading-none font-bold" data-testid="pulse-kpi-rate">
              <span>{kpiInt}</span>
              {kpiDec && <span style={{ color: 'var(--ink-muted)' }}>.{kpiDec}%</span>}
            </div>
            <span className="font-metric text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
              {onTrackCount}/{validEvals.length}
            </span>
          </div>
          <RadialGaugeRing percent={kpiPctNum} strokeColor="#1D4ED8" />
        </div>
        <div className="mt-2 text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
          {validEvals.length > 0
            ? `${onTrackCount} On Track · ${warnCount} Warning · ${blockKpiCount} Block`
            : '— On Track · — Warning · — Block'}
        </div>
      </div>

      {/* Card 3: Data Coverage (Teal Glass + Radial Ring) */}
      <div className="pulse-holo-card pulse-holo-teal flex flex-col justify-between rounded-[20px] p-4 lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
            Data Coverage
          </span>
          <span className="font-metric text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
            {kpis.length} Indikator
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <div className="font-metric text-[30px] leading-none font-bold" data-testid="pulse-coverage-rate">
              <span>{covInt}</span>
              {covDec && <span style={{ color: 'var(--ink-muted)' }}>.{covDec}%</span>}
            </div>
            <span className="font-metric text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
              {validEvals.length}/{kpis.length}
            </span>
          </div>
          <RadialGaugeRing percent={covPctNum} strokeColor="#10B981" />
        </div>
        <div className="mt-2 text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
          {invalidCount} Anomali · {noDataCount} No Data
        </div>
      </div>

      {/* Card 4: Proyek Aktif (Warm Amber Glass) */}
      <div className="pulse-holo-card pulse-holo-amber flex flex-col justify-between rounded-[20px] p-4 lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
            Proyek Aktif
          </span>
          <span className="font-metric text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
            {projs.length > 0 ? `${projs.length} Total` : '— Total'}
          </span>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="font-metric text-[30px] leading-none font-bold" data-testid="pulse-project-count">
            {projs.length > 0 ? onGoingProj : '—'}
          </span>
          <span className="font-metric text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
            On Going
          </span>
        </div>
        <div className="mt-2.5 text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
          {projs.length > 0
            ? `${overdueProj} Overdue · ${atRiskProj} At Risk · ${blockedProj} Blocked`
            : '— Overdue · — At Risk · — Blocked'}
        </div>
      </div>
    </section>
  );
};

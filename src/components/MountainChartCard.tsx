import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { DurationGranularity, KpiRow, MonthGroup, WeekSlot } from '../types/kpi';
import {
  buildKpiSeries,
  evaluateKpiMonitor,
  formatMonitorValue,
  formatSplitHeadline,
} from '../utils/kpiEngine';
import { statusDotColor, statusPillStyle } from './TeamPortraitStrip';

interface MountainChartCardProps {
  kpi: KpiRow;
  months: MonthGroup[];
  weekSlots: WeekSlot[];
  duration: DurationGranularity;
  onChangeDuration: (dur: DurationGranularity) => void;
  onInspectKpi: (kpiId: string) => void;
}

const PALETTE: Record<string, { stroke: string; stopTop: string; barFill: string }> = {
  'On Track': { stroke: '#10B981', stopTop: '#22C55E', barFill: 'rgba(16, 185, 129, 0.24)' },
  Warning: { stroke: '#EAB308', stopTop: '#FACC15', barFill: 'rgba(250, 204, 21, 0.28)' },
  Block: { stroke: '#EF4444', stopTop: '#F87171', barFill: 'rgba(239, 68, 68, 0.24)' },
  Invalid: { stroke: '#F97316', stopTop: '#FB923C', barFill: 'rgba(249, 115, 22, 0.26)' },
  'No Data': { stroke: '#0284C7', stopTop: '#38BDF8', barFill: 'rgba(56, 189, 248, 0.22)' },
};

const DURATIONS: DurationGranularity[] = ['Weekly', 'Monthly', 'Annually'];

export const MountainChartCard: React.FC<MountainChartCardProps> = ({
  kpi,
  months,
  weekSlots,
  duration,
  onChangeDuration,
  onInspectKpi,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<{
    idx: number;
    clientX: number;
    clientY: number;
  } | null>(null);

  const evalRes = useMemo(() => evaluateKpiMonitor(kpi), [kpi]);
  const palette = PALETTE[evalRes.status] ?? {
    stroke: '#1D4ED8',
    stopTop: '#38BDF8',
    barFill: 'rgba(56, 189, 248, 0.22)',
  };
  const { intPart, decPart } = useMemo(() => formatSplitHeadline(kpi), [kpi]);

  const series = useMemo(
    () => buildKpiSeries(kpi, months, weekSlots, duration),
    [kpi, months, weekSlots, duration],
  );

  const chartData = useMemo(() => {
    const W = 860;
    const H = 148;
    const padL = 20;
    const padR = 20;
    const padT = 18;
    const padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const baseY = padT + plotH;

    const validNums = series.values.filter(
      (v): v is number => v !== null && v !== undefined && Number.isFinite(v),
    );
    const targetNum =
      !kpi.isFormulaAnomaly && kpi.direction !== 'cost_reduction' && kpi.targetValue !== null
        ? kpi.targetValue
        : null;

    const scaleInputs = targetNum !== null ? [...validNums, targetNum] : [...validNums];

    let minVal = scaleInputs.length ? Math.min(...scaleInputs) : 0;
    let maxVal = scaleInputs.length ? Math.max(...scaleInputs) : 100;

    if (minVal === maxVal) {
      minVal = 0;
      maxVal = maxVal === 0 ? 10 : maxVal * 1.25;
    } else {
      const span = maxVal - minVal;
      minVal = Math.max(0, minVal - span * 0.18);
      maxVal = maxVal + span * 0.18;
    }

    const toY = (v: number) => padT + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;
    const targetY = targetNum !== null ? toY(targetNum) : null;

    const allPts = series.values.map((v, i) => {
      const x = padL + (i / Math.max(1, series.values.length - 1)) * plotW;
      const y = v !== null && v !== undefined ? toY(v) : null;
      return { x, y, v, lbl: series.labels[i] || `P${i + 1}`, i };
    });

    const activePts = allPts.filter(
      (p): p is { x: number; y: number; v: number; lbl: string; i: number } =>
        p.y !== null && p.v !== null,
    );

    let ridgePath = '';
    let areaPath = '';
    if (activePts.length > 0) {
      ridgePath = `M ${activePts[0].x.toFixed(1)} ${activePts[0].y.toFixed(1)}`;
      for (let i = 0; i < activePts.length - 1; i++) {
        const p0 = activePts[i === 0 ? i : i - 1];
        const p1 = activePts[i];
        const p2 = activePts[i + 1];
        const p3 = activePts[i + 2 < activePts.length ? i + 2 : i + 1];

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = Math.min(baseY, Math.max(padT, p1.y + (p2.y - p0.y) / 6));
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = Math.min(baseY, Math.max(padT, p2.y - (p3.y - p1.y) / 6));

        ridgePath += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      }
      areaPath = `${ridgePath} L ${activePts[activePts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${activePts[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;
    }

    const lastActiveIdx = activePts.length ? activePts[activePts.length - 1].i : -1;

    return {
      W,
      H,
      padL,
      padR,
      padT,
      plotW,
      plotH,
      baseY,
      targetY,
      allPts,
      activePts,
      ridgePath,
      areaPath,
      lastActiveIdx,
    };
  }, [series, kpi.isFormulaAnomaly, kpi.direction, kpi.targetValue]);

  const flowText = kpi.improvementFlowDisplay || '—';
  const imprText = kpi.percentageDisplay || '—';
  const flowPositive = flowText.startsWith('+') && flowText !== '+0.0%';
  const flowNegative = flowText.startsWith('-');
  const flowColor = flowPositive ? 'var(--st-green)' : flowNegative ? 'var(--st-red)' : 'var(--ink-secondary)';

  const gradId = `mtnGrad-${kpi.id}-${duration}`;
  const barGradId = `barGrad-${kpi.id}-${duration}`;
  const hovIdx = hoveredPoint?.idx ?? null;
  const hasHover = hovIdx !== null;
  const hovPt = hasHover ? chartData.allPts[hovIdx] : null;

  return (
    <article
      data-testid={`mountain-card-${kpi.code}`}
      className="surface-card flex flex-col items-stretch gap-4 p-4 sm:p-5 lg:flex-row lg:items-center"
    >
      {/* Left Metric & Metadata Block (30%) */}
      <div
        className="flex shrink-0 flex-col justify-between gap-2.5 lg:w-[30%] lg:border-r lg:pr-5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-metric font-bold" style={{ color: 'var(--accent-blue)' }}>
                {kpi.code}
              </span>
              <span aria-hidden="true" style={{ color: 'var(--ink-muted)' }}>·</span>
              <span className="font-medium" style={{ color: 'var(--ink-secondary)' }}>
                {kpi.pic}
              </span>
              <span aria-hidden="true" style={{ color: 'var(--ink-muted)' }}>·</span>
              <span style={{ color: 'var(--ink-muted)' }}>{kpi.unitPeriod}</span>
            </div>

            <button
              type="button"
              onClick={() => onInspectKpi(kpi.id)}
              aria-label={`Detail dan edit ${kpi.indicator}`}
              className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--accent-blue)' }}
            >
              <span>Detail</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <h3 className="font-heading mt-1.5 text-[16px] leading-snug font-bold">
            <button
              type="button"
              onClick={() => onInspectKpi(kpi.id)}
              className="cursor-pointer text-left hover:underline"
            >
              {kpi.indicator}
            </button>
          </h3>

          <div className="mt-1 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            Target:{' '}
            <span className="font-metric font-semibold">
              {kpi.targetValue !== null
                ? kpi.direction === 'cost_reduction'
                  ? kpi.targetRaw
                  : formatMonitorValue(kpi.targetValue, kpi.format, kpi.indicator)
                : '—'}
            </span>{' '}
            · Sheet: <span className="font-semibold">{kpi.status}</span>
          </div>
          {kpi.isFormulaAnomaly && (
            <div className="mt-1 text-[10.5px] font-semibold text-rose-600 dark:text-rose-400">
              Anomali Achievement Sheet: {kpi.achievementRawSheet}
            </div>
          )}
        </div>

        <div className="flex items-end justify-between gap-2 pt-1">
          <div>
            <div className="font-metric text-[26px] leading-none font-bold">
              <span>{intPart}</span>
              <span style={{ color: 'var(--ink-muted)' }}>{decPart}</span>
            </div>
            <div className="font-metric mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span style={{ color: flowColor }}>Flow {flowText}</span>
              <span aria-hidden="true" style={{ color: 'var(--ink-muted)' }}>·</span>
              <span style={{ color: 'var(--ink-secondary)' }}>Impr {imprText}</span>
            </div>
          </div>

          <span
            className="inline-flex shrink-0 items-center gap-1.5 text-[11.5px] font-semibold"
            style={statusPillStyle(evalRes.badgeText)}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: statusDotColor(evalRes.badgeText) }}
              aria-hidden="true"
            />
            {evalRes.badgeText}
          </span>
        </div>
      </div>

      {/* Right Glassmorphic Bar + Mountain Flow SVG Chart (70%) */}
      <div className="flex flex-1 flex-col gap-2 lg:w-[70%]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.stroke }} />
              <span>Alur {duration}</span>
            </span>
            <span className="font-metric text-[10.5px]" style={{ color: 'var(--ink-muted)' }}>
              Prev:{' '}
              {kpi.prevPeriodValue !== null
                ? formatMonitorValue(kpi.prevPeriodValue, kpi.format, kpi.indicator)
                : '—'}{' '}
              · Curr:{' '}
              {kpi.currentPeriodValue !== null
                ? formatMonitorValue(kpi.currentPeriodValue, kpi.format, kpi.indicator)
                : '—'}
            </span>
          </div>

          {/* Individual Card Granularity Toggle */}
          <div
            role="group"
            aria-label={`Granularitas grafik ${kpi.indicator}`}
            className="flex items-center gap-0.5 rounded-xl border p-0.5"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            {DURATIONS.map((opt) => {
              const isAct = duration === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setHoveredPoint(null);
                    onChangeDuration(opt);
                  }}
                  className="font-metric cursor-pointer rounded-lg px-2.5 py-0.5 text-[10.5px] font-semibold transition"
                  style={{
                    background: isAct
                      ? 'linear-gradient(135deg, #0B2447 0%, #1D4ED8 100%)'
                      : 'transparent',
                    color: isAct ? '#FFFFFF' : 'var(--ink-secondary)',
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative h-[148px] w-full select-none">
          <svg
            viewBox={`0 0 ${chartData.W} ${chartData.H}`}
            className="h-full w-full overflow-visible"
            role="img"
            aria-label={`Grafik alur ${duration} untuk ${kpi.indicator}`}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor={palette.stopTop} stopOpacity="0.04" />
                <stop offset="100%" stopColor={palette.stopTop} stopOpacity="0.38" />
              </linearGradient>
              <linearGradient id={barGradId} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.10" />
                <stop offset="100%" stopColor={palette.stopTop} stopOpacity="0.38" />
              </linearGradient>
            </defs>

            <line
              x1={chartData.padL}
              y1={chartData.baseY}
              x2={chartData.W - chartData.padR}
              y2={chartData.baseY}
              stroke="var(--border-hairline)"
              strokeWidth="1"
            />

            {chartData.targetY !== null && (
              <line
                x1={chartData.padL}
                y1={chartData.targetY}
                x2={chartData.W - chartData.padR}
                y2={chartData.targetY}
                stroke="var(--ink-muted)"
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity="0.55"
              />
            )}

            {chartData.activePts.length === 0 && (
              <text
                x={chartData.W / 2}
                y={chartData.padT + chartData.plotH / 2 - 2}
                textAnchor="middle"
                fill="var(--ink-muted)"
                fontSize="11"
                fontFamily="Poppins"
              >
                Belum ada data aktual pada periode ini
              </text>
            )}

            {/* Frosted Translucent Glass Pillars under Active Points */}
            {chartData.allPts.map((pt) => {
              if (pt.y === null) return null;
              const barW = Math.min(26, Math.max(12, (chartData.plotW / Math.max(1, chartData.allPts.length)) * 0.44));
              const barH = Math.max(4, chartData.baseY - pt.y);
              const isHov = pt.i === hovIdx;
              return (
                <rect
                  key={`bar-${kpi.id}-${duration}-${pt.i}`}
                  x={pt.x - barW / 2}
                  y={pt.y}
                  width={barW}
                  height={barH}
                  rx="6"
                  fill={`url(#${barGradId})`}
                  stroke={palette.stroke}
                  strokeOpacity={isHov ? 0.45 : 0.22}
                  strokeWidth="0.9"
                  opacity={isHov ? 1 : hasHover ? 0.42 : 0.88}
                  pointerEvents="none"
                />
              );
            })}

            {chartData.areaPath && (
              <path d={chartData.areaPath} fill={`url(#${gradId})`} pointerEvents="none" />
            )}

            {chartData.ridgePath && (
              <path
                d={chartData.ridgePath}
                fill="none"
                stroke={palette.stroke}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}

            {hovPt && (
              <line
                x1={hovPt.x}
                y1={chartData.padT}
                x2={hovPt.x}
                y2={chartData.baseY}
                stroke={palette.stroke}
                strokeWidth="1.3"
                strokeDasharray="3 3"
              />
            )}

            {chartData.allPts.map((pt) => {
              const isLast = pt.i === chartData.lastActiveIdx;
              const isHov = pt.i === hovIdx;
              const dimOpacity = hasHover && !isHov ? 0.35 : 1;
              const hitW = chartData.plotW / Math.max(1, chartData.allPts.length);

              return (
                <g
                  key={`${kpi.id}-${duration}-${pt.i}`}
                  className="cursor-pointer"
                  onMouseEnter={(e) =>
                    setHoveredPoint({ idx: pt.i, clientX: e.clientX, clientY: e.clientY })
                  }
                  onMouseMove={(e) =>
                    setHoveredPoint({ idx: pt.i, clientX: e.clientX, clientY: e.clientY })
                  }
                  onMouseLeave={() => setHoveredPoint(null)}
                >
                  <rect
                    x={pt.x - hitW / 2}
                    y={chartData.padT - 8}
                    width={hitW}
                    height={chartData.plotH + 30}
                    fill="transparent"
                  />

                  {pt.y === null ? (
                    <circle
                      cx={pt.x}
                      cy={chartData.baseY - 6}
                      r="2.2"
                      fill="var(--ink-muted)"
                      opacity="0.32"
                    />
                  ) : (
                    <>
                      {(isHov || isLast) && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHov ? 9.5 : 8}
                          fill={palette.stroke}
                          fillOpacity="0.18"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHov ? 5.2 : isLast ? 4.2 : 3}
                        fill="#FFFFFF"
                        stroke={palette.stroke}
                        strokeWidth={isHov || isLast ? 2.5 : 2}
                        opacity={dimOpacity}
                        style={{ transition: 'opacity 0.14s ease' }}
                      />
                    </>
                  )}

                  <text
                    x={pt.x}
                    y={chartData.H - 5}
                    textAnchor="middle"
                    fill={isHov || isLast ? 'var(--ink-primary)' : 'var(--ink-muted)'}
                    fontSize="10"
                    fontWeight={isHov || isLast ? '600' : '400'}
                    fontFamily="Poppins"
                  >
                    {pt.lbl}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Frosted Floating Tooltip */}
      {hoveredPoint && hovPt && (
        <div
          className="pointer-events-none fixed z-50 rounded-xl border px-3 py-2 text-[11px] font-medium shadow-xl backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-surface-solid)',
            color: 'var(--ink-primary)',
            borderColor: 'var(--border-hairline)',
            left: Math.min(
              typeof window !== 'undefined' ? window.innerWidth - 290 : 800,
              Math.max(12, hoveredPoint.clientX + 14),
            ),
            top: Math.max(12, hoveredPoint.clientY - 40),
          }}
        >
          {hovPt.v === null || hovPt.v === undefined ? (
            <div className="flex items-center gap-2">
              <span className="font-semibold">{hovPt.lbl}</span>
              <span style={{ color: 'var(--ink-muted)' }}>· No Data</span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="font-semibold">{hovPt.lbl}</span>
              <span className="font-metric font-bold">
                {formatMonitorValue(hovPt.v, kpi.format, kpi.indicator)}
              </span>
              <span className="font-metric" style={{ color: 'var(--ink-muted)' }}>
                Target{' '}
                {kpi.targetValue !== null
                  ? kpi.direction === 'cost_reduction'
                    ? kpi.targetRaw
                    : formatMonitorValue(kpi.targetValue, kpi.format, kpi.indicator)
                  : '—'}
              </span>
            </div>
          )}
        </div>
      )}
    </article>
  );
};

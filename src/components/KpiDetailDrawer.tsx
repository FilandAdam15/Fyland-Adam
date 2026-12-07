import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { KpiRow, KpiStatus, MonthGroup, WeekSlot } from '../types/kpi';
import { formatWeeklyCell, parseNumericValue } from '../utils/kpiEngine';

interface KpiDetailDrawerProps {
  kpi: KpiRow | null;
  months: MonthGroup[];
  weekSlots: WeekSlot[];
  autoStatusEnabled: boolean;
  onClose: () => void;
  onUpdateWeeklyCell: (kpiId: string, slotKey: string, value: number | null) => void;
  onUpdateStatus: (kpiId: string, newStatus: KpiStatus) => void;
}

export const KpiDetailDrawer: React.FC<KpiDetailDrawerProps> = ({
  kpi,
  months,
  weekSlots,
  autoStatusEnabled,
  onClose,
  onUpdateWeeklyCell,
  onUpdateStatus,
}) => {
  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(1);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const populatedPoints = useMemo(() => {
    if (!kpi) return [];
    return weekSlots
      .map((slot) => ({
        slot,
        value: kpi.weeklyValues[slot.key],
      }))
      .filter((item): item is { slot: WeekSlot; value: number } =>
        item.value !== null && item.value !== undefined && Number.isFinite(item.value),
      );
  }, [kpi, weekSlots]);

  useEffect(() => {
    if (!kpi) return;
    setHoveredIdx(null);
    if (populatedPoints.length > 0) {
      const latestMonth = populatedPoints[populatedPoints.length - 1].slot.monthIndex;
      setActiveMonthIdx(latestMonth);
    } else {
      setActiveMonthIdx(0);
    }
  }, [kpi?.id]);

  if (!kpi) return null;

  const editableMonths = months.slice(0, 6); // Dec through May quick selector
  const monthSlots = weekSlots.filter((s) => s.monthIndex === activeMonthIdx);

  // SVG chart dimensions
  const width = 460;
  const height = 190;
  const padL = 16;
  const padR = 16;
  const padT = 20;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const vals = populatedPoints.map((p) => p.value);
  const maxVal = vals.length > 0 ? Math.max(...vals, 1) : 1;
  const minVal = vals.length > 0 ? Math.min(...vals, 0) : 0;
  const span = Math.max(maxVal - minVal, 1);

  const coords = populatedPoints.map((pt, idx) => {
    const x =
      populatedPoints.length === 1
        ? padL + innerW / 2
        : padL + (idx / (populatedPoints.length - 1)) * innerW;
    const y = padT + innerH - ((pt.value - minVal) / span) * innerH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const labelStep = coords.length > 10 ? Math.ceil(coords.length / 8) : 1;

  const formatHint =
    kpi.format === 'percent' ? '%' : kpi.format === 'multiplier' ? 'x' : 'num';

  const formulaExplanation = (() => {
    if (kpi.unitPeriod === 'Weekly') {
      return 'Weekly Tracking: Current Periode reads the most recent filled week; Prev Periode reads the immediately preceding filled week.';
    }
    if (kpi.unitPeriod === 'Annual') {
      return `Annual ${kpi.aggregation === 'average' ? 'Average' : 'Cumulative Sum'}: Aggregates all filled weekly entries across the active year.`;
    }
    return `Monthly ${kpi.aggregation === 'average' ? 'Average' : 'Sum'}: Current Periode aggregates the latest active month; Prev Periode aggregates the previous active month.`;
  })();

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`KPI Detail: ${kpi.indicator}`}
        className="flex h-full w-full max-w-xl flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface-solid)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--ink-primary)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-4 border-b px-6 py-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--ink-secondary)' }}>
              <span className="font-metric font-bold" style={{ color: 'var(--accent-blue)' }}>
                {kpi.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{kpi.pic}</span>
              <span aria-hidden="true">·</span>
              <span>{kpi.unitPeriod}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Target {kpi.targetRaw}</span>
            </div>
            <h2 className="font-heading mt-1 text-lg font-bold">{kpi.indicator}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail"
            className="cursor-pointer rounded-xl p-1.5 hover:opacity-75"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Key Synchronized Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div
              className="rounded-xl border p-3"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Prev Periode
              </div>
              <div className="font-metric mt-1 text-sm font-semibold tabular-nums">
                {kpi.prevPeriodDisplay || '—'}
              </div>
            </div>
            <div
              className="rounded-xl border p-3"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Current Periode
              </div>
              <div className="font-metric mt-1 text-sm font-semibold tabular-nums">
                {kpi.currentPeriodDisplay || '—'}
              </div>
            </div>
            <div
              className="rounded-xl border p-3"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Improvement Flow
              </div>
              <div
                className={`font-metric mt-1 text-sm font-semibold tabular-nums ${
                  (kpi.improvementFlowPct ?? 0) > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : (kpi.improvementFlowPct ?? 0) < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : ''
                }`}
              >
                {kpi.improvementFlowDisplay || '0.0%'}
              </div>
            </div>
            <div
              className="rounded-xl border p-3"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Target %
              </div>
              <div className="font-metric mt-1 text-sm font-semibold tabular-nums">
                {kpi.percentageDisplay || '—'}
              </div>
            </div>
          </div>

          {/* Status Control */}
          <div
            className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            <div>
              <div className="text-xs font-semibold">KPI Control Status (Sheet)</div>
              <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                {autoStatusEnabled
                  ? 'Auto-evaluated from Target Attainment percentage'
                  : 'Synchronized with sheet status column'}
              </div>
            </div>
            <select
              value={kpi.status}
              disabled={autoStatusEnabled}
              onChange={(e) => onUpdateStatus(kpi.id, e.target.value as KpiStatus)}
              aria-label={`Change status for ${kpi.indicator}`}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            >
              <option value="Green">Green (On Track)</option>
              <option value="Warning">Warning</option>
              <option value="Block">Block / At Risk</option>
            </select>
          </div>

          {/* Weekly Trajectory SVG Chart */}
          <div className="rounded-xl border p-4" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Weekly Performance Trajectory</h3>
              <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                {hoveredIdx !== null && coords[hoveredIdx]
                  ? `${coords[hoveredIdx].slot.monthLabel} ${coords[hoveredIdx].slot.weekLabel}: ${formatWeeklyCell(coords[hoveredIdx].value, kpi.format)}`
                  : `${populatedPoints.length} logged weeks`}
              </span>
            </div>

            {coords.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No weekly data logged yet. Enter weekly values below to plot trajectory.
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="mt-3 w-full overflow-visible"
                role="img"
                aria-label={`${kpi.indicator} weekly trend chart`}
              >
                <line
                  x1={padL}
                  y1={padT + innerH}
                  x2={width - padR}
                  y2={padT + innerH}
                  stroke="var(--border-hairline)"
                  strokeWidth="1"
                />
                <line
                  x1={padL}
                  y1={padT + innerH / 2}
                  x2={width - padR}
                  y2={padT + innerH / 2}
                  stroke="var(--border-hairline)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <path
                  d={linePath}
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {coords.map((c, idx) => (
                  <g
                    key={c.slot.key}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={hoveredIdx === idx ? 5.5 : 3.5}
                      fill={hoveredIdx === idx ? '#1D4ED8' : '#ffffff'}
                      stroke="#1D4ED8"
                      strokeWidth="2"
                    />
                    {(idx % labelStep === 0 || idx === coords.length - 1) && (
                      <text
                        x={c.x}
                        y={height - 6}
                        textAnchor="middle"
                        className="fill-slate-500 text-[9px] font-mono dark:fill-slate-400"
                      >
                        {c.slot.monthLabel.slice(0, 3)} {c.slot.weekLabel}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            )}

            <p
              className="mt-2 border-t pt-2.5 text-xs"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)' }}
            >
              {formulaExplanation}
            </p>
          </div>

          {/* Quick Month Weekly Editor */}
          <div className="rounded-xl border p-4" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Quick Weekly Input</h3>
              <div
                className="flex items-center gap-0.5 rounded-xl border p-1"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                {editableMonths.map((m) => (
                  <button
                    key={m.monthIndex}
                    type="button"
                    onClick={() => setActiveMonthIdx(m.monthIndex)}
                    className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition"
                    style={{
                      backgroundColor:
                        activeMonthIdx === m.monthIndex ? 'var(--bg-surface-solid)' : 'transparent',
                      color:
                        activeMonthIdx === m.monthIndex
                          ? 'var(--ink-primary)'
                          : 'var(--ink-secondary)',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {monthSlots.map((slot) => {
                const currentVal = kpi.weeklyValues[slot.key];
                const formattedPreview =
                  currentVal !== null && currentVal !== undefined
                    ? formatWeeklyCell(currentVal, kpi.format)
                    : 'Empty';
                return (
                  <label key={slot.key} className="block">
                    <span
                      className="flex items-center justify-between text-[11px] font-medium"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      <span>
                        {slot.monthLabel} · {slot.weekLabel}
                      </span>
                      <span className="font-mono text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                        {formatHint}
                      </span>
                    </span>
                    <input
                      type="text"
                      defaultValue={
                        currentVal !== null && currentVal !== undefined
                          ? formatWeeklyCell(currentVal, kpi.format)
                          : ''
                      }
                      key={`${kpi.id}-${slot.key}-${currentVal ?? 'empty'}`}
                      placeholder={formattedPreview}
                      onBlur={(e) => {
                        const raw = e.target.value.trim();
                        const parsed = raw === '' ? null : parseNumericValue(raw);
                        if (raw === '' || parsed !== null) {
                          if (parsed !== currentVal) {
                            onUpdateWeeklyCell(kpi.id, slot.key, parsed);
                          }
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      className="mt-1 w-full rounded-lg border px-2.5 py-1.5 font-mono text-xs tabular-nums focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--ink-primary)',
                      }}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

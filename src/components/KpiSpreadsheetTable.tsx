import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { KpiRow, KpiStatus, MonthGroup, UnitPeriod, WeekSlot } from '../types/kpi';
import { formatWeeklyCell, parseNumericValue } from '../utils/kpiEngine';

export type TimelineWindow = 'active' | '2027' | '2028' | '2029' | '2030' | '2031' | 'all';

interface KpiSpreadsheetTableProps {
  rows: KpiRow[];
  months: MonthGroup[];
  weekSlots: WeekSlot[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedPic: string;
  onPicChange: (pic: string) => void;
  selectedPeriod: UnitPeriod | 'All';
  onPeriodChange: (period: UnitPeriod | 'All') => void;
  selectedStatus: KpiStatus | 'All';
  onStatusFilterChange: (status: KpiStatus | 'All') => void;
  autoStatusEnabled: boolean;
  onToggleAutoStatus: () => void;
  onUpdateWeeklyCell: (kpiId: string, slotKey: string, value: number | null) => void;
  onUpdateTarget: (kpiId: string, newTargetRaw: string, newTargetVal: number | null) => void;
  onUpdateStatus: (kpiId: string, newStatus: KpiStatus) => void;
  onInspectKpi: (kpiId: string) => void;
  onResetFilters: () => void;
}

const TIMELINE_OPTIONS: { id: TimelineWindow; label: string }[] = [
  { id: 'active', label: 'Active (Dec–Mar)' },
  { id: '2027', label: 'Year 2027' },
  { id: '2028', label: 'Year 2028' },
  { id: '2029', label: 'Year 2029' },
  { id: '2030', label: 'Year 2030' },
  { id: '2031', label: 'Year 2031' },
  { id: 'all', label: 'All (60 Months)' },
];

export const KpiSpreadsheetTable: React.FC<KpiSpreadsheetTableProps> = ({
  rows,
  months,
  weekSlots,
  searchQuery,
  onSearchChange,
  selectedPic,
  onPicChange,
  selectedPeriod,
  onPeriodChange,
  selectedStatus,
  onStatusFilterChange,
  autoStatusEnabled,
  onToggleAutoStatus,
  onUpdateWeeklyCell,
  onUpdateTarget,
  onUpdateStatus,
  onInspectKpi,
  onResetFilters,
}) => {
  const [timelineWindow, setTimelineWindow] = useState<TimelineWindow>('active');
  const [editingCell, setEditingCell] = useState<{
    kpiId: string;
    field: 'target' | string; // 'target' or WeekSlot.key
    draft: string;
  } | null>(null);

  const uniquePics = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => set.add(r.pic));
    return ['All', ...Array.from(set)];
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !r.indicator.toLowerCase().includes(q) && !r.pic.toLowerCase().includes(q)) {
        return false;
      }
      if (selectedPic !== 'All' && r.pic !== selectedPic) return false;
      if (selectedPeriod !== 'All' && r.unitPeriod !== selectedPeriod) return false;
      if (selectedStatus !== 'All' && r.status !== selectedStatus) return false;
      return true;
    });
  }, [rows, searchQuery, selectedPic, selectedPeriod, selectedStatus]);

  const visibleMonths = useMemo(() => {
    if (timelineWindow === 'all') return months;
    if (timelineWindow === 'active') return months.slice(0, 4); // Dec, Jan, Feb, Mar
    if (timelineWindow === '2027') return months.slice(0, 13); // Dec .. Dec 2027
    if (timelineWindow === '2028') return months.slice(13, 25);
    if (timelineWindow === '2029') return months.slice(25, 37);
    if (timelineWindow === '2030') return months.slice(37, 49);
    return months.slice(49);
  }, [months, timelineWindow]);

  const visibleSlots = useMemo(() => {
    const monthIndices = new Set(visibleMonths.map((m) => m.monthIndex));
    return weekSlots.filter((s) => monthIndices.has(s.monthIndex));
  }, [visibleMonths, weekSlots]);

  const commitEdit = () => {
    if (!editingCell) return;
    const { kpiId, field, draft } = editingCell;
    const trimmed = draft.trim();
    if (field === 'target') {
      const parsed = parseNumericValue(trimmed);
      if (trimmed) {
        onUpdateTarget(kpiId, trimmed, parsed);
      }
    } else {
      const parsed = trimmed === '' ? null : parseNumericValue(trimmed);
      if (trimmed === '' || parsed !== null) {
        onUpdateWeeklyCell(kpiId, field, parsed);
      }
    }
    setEditingCell(null);
  };

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    selectedPic !== 'All' ||
    selectedPeriod !== 'All' ||
    selectedStatus !== 'All';

  return (
    <section
      aria-label="KPI Control Matrix"
      className="surface-card overflow-hidden"
    >
      {/* Toolbar */}
      <div
        className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative min-w-[210px] flex-1 sm:flex-initial">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search KPI indicator..."
              aria-label="Search KPI indicator"
              className="w-full rounded-xl border border-white/60 bg-white/65 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-500 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-sky-200/15 dark:bg-[#0B1D3A]/80 dark:text-white dark:focus:bg-[#0F2952]"
            />
          </div>

          {/* PIC Segmented Control */}
          <div
            role="group"
            aria-label="Filter by PIC Division"
            className="flex items-center gap-0.5 rounded-xl border p-1"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            {uniquePics.map((pic) => (
              <button
                key={pic}
                type="button"
                onClick={() => onPicChange(pic)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  selectedPic === pic
                    ? 'bg-white text-slate-950 shadow-xs dark:bg-[#1D4ED8] dark:text-white'
                    : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {pic}
              </button>
            ))}
          </div>

          {/* Unit Period */}
          <select
            value={selectedPeriod}
            onChange={(e) => onPeriodChange(e.target.value as UnitPeriod | 'All')}
            aria-label="Filter by Unit Period"
            className="rounded-xl border border-white/60 bg-white/65 px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-sky-200/15 dark:bg-[#0B1D3A]/80 dark:text-slate-100"
          >
            <option value="All">All Periods</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
            <option value="Annual">Annual</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-white/60 bg-white/50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-white hover:text-slate-950 cursor-pointer dark:border-sky-200/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Timeline Window Selector */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="timeline-window-select"
              className="text-xs font-medium whitespace-nowrap text-slate-700 dark:text-slate-300"
            >
              Timeline
            </label>
            <select
              id="timeline-window-select"
              value={timelineWindow}
              onChange={(e) => setTimelineWindow(e.target.value as TimelineWindow)}
              className="rounded-xl border border-white/60 bg-white/65 px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-sky-200/15 dark:bg-[#0B1D3A]/80 dark:text-slate-100"
            >
              {TIMELINE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Auto Status Threshold Toggle */}
          <button
            type="button"
            onClick={onToggleAutoStatus}
            aria-pressed={autoStatusEnabled}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              autoStatusEnabled
                ? 'border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200'
                : 'border-white/60 bg-white/65 text-slate-800 hover:bg-white dark:border-sky-200/15 dark:bg-[#0B1D3A]/80 dark:text-slate-100 dark:hover:bg-[#14366E]'
            }`}
            title="Toggle between exact sheet status and automatic percentage thresholds (>=80% Green, >=50% Warning, <50% Block)"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{autoStatusEnabled ? 'Status: Auto Thresholds' : 'Status: Sheet Synced'}</span>
          </button>
        </div>
      </div>

      {/* Table */}
      {filteredRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No KPI indicators match the current filters
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Clear your search query or division filter to restore all {rows.length} indicators.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 cursor-pointer rounded-full bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="sheet-scroll overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs" data-testid="kpi-matrix-table">
            <thead>
              {/* Row 1: Summary Column Headers + Month Groups */}
              <tr className="border-b border-white/50 bg-white/45 text-[11px] font-semibold text-slate-800 dark:border-sky-200/15 dark:bg-white/[0.04] dark:text-slate-200">
                <th
                  rowSpan={2}
                  scope="col"
                  className="sticky left-0 z-20 min-w-[252px] border-r border-white/50 bg-white/92 px-3.5 py-2.5 text-left font-semibold whitespace-nowrap text-slate-950 backdrop-blur-md dark:border-sky-200/15 dark:bg-[#091830]/94 dark:text-white"
                >
                  KPI Indicator
                </th>
                <th rowSpan={2} scope="col" className="min-w-[88px] border-r border-slate-200 px-3 py-2.5 dark:border-white/10">
                  PIC
                </th>
                <th rowSpan={2} scope="col" className="min-w-[96px] border-r border-slate-200 px-3 py-2.5 text-right dark:border-white/10">
                  Target
                </th>
                <th rowSpan={2} scope="col" className="min-w-[84px] border-r border-slate-200 px-3 py-2.5 dark:border-white/10">
                  Unit Period
                </th>
                <th rowSpan={2} scope="col" className="min-w-[116px] border-r border-slate-200 px-3 py-2.5 dark:border-white/10">
                  Status
                </th>
                <th rowSpan={2} scope="col" className="min-w-[104px] border-r border-slate-200 px-3 py-2.5 text-right dark:border-white/10">
                  Achievement
                </th>
                <th rowSpan={2} scope="col" className="min-w-[104px] border-r border-slate-200 px-3 py-2.5 text-right dark:border-white/10">
                  Prev Periode
                </th>
                <th rowSpan={2} scope="col" className="min-w-[110px] border-r border-slate-200 px-3 py-2.5 text-right dark:border-white/10">
                  Current Periode
                </th>
                <th rowSpan={2} scope="col" className="min-w-[96px] border-r border-slate-200 px-3 py-2.5 text-right dark:border-white/10">
                  Improvement Flow
                </th>
                <th rowSpan={2} scope="col" className="min-w-[92px] border-r border-slate-300 px-3 py-2.5 text-right dark:border-white/15">
                  Percentage
                </th>
                {visibleMonths.map((m) => (
                  <th
                    key={m.monthIndex}
                    colSpan={m.weekCount}
                    scope="colgroup"
                    className="border-r border-white/50 bg-white/45 px-2 py-1.5 text-center font-semibold text-slate-800 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-100"
                  >
                    {m.label}
                  </th>
                ))}
              </tr>
              {/* Row 2: Week Subheaders */}
              <tr className="border-b border-white/50 bg-white/35 text-[11px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
                {visibleSlots.map((slot) => (
                  <th
                    key={slot.key}
                    scope="col"
                    className="min-w-[82px] border-r border-slate-200 px-2 py-1.5 text-right font-mono dark:border-white/10"
                  >
                    {slot.weekLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/10">
              {filteredRows.map((row) => {
                const isEditingTarget =
                  editingCell?.kpiId === row.id && editingCell.field === 'target';

                const flowPositive = (row.improvementFlowPct ?? 0) > 0;
                const flowNegative = (row.improvementFlowPct ?? 0) < 0;
                const pctStrong = (row.percentageValue ?? 0) >= 100;
                const pctMid = (row.percentageValue ?? 0) >= 50 && (row.percentageValue ?? 0) < 100;

                return (
                  <tr
                    key={row.id}
                    data-testid={`kpi-row-${row.id}`}
                    className="group transition-colors hover:bg-sky-50/50 dark:hover:bg-[#14366E]/60"
                  >
                    {/* Sticky KPI Name */}
                    <td className="sticky left-0 z-10 border-r border-white/50 bg-white/92 px-3.5 py-2.5 backdrop-blur-md group-hover:bg-sky-50/95 dark:border-sky-200/15 dark:bg-[#091830]/94 dark:group-hover:bg-[#102A54]/96">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectKpi(row.id)}
                          className="cursor-pointer text-left font-medium whitespace-nowrap text-slate-900 transition-colors hover:text-blue-600 focus-visible:underline focus-visible:outline-none dark:text-slate-100 dark:hover:text-blue-400"
                        >
                          {row.indicator}
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectKpi(row.id)}
                          aria-label={`Inspect ${row.indicator}`}
                          className="cursor-pointer rounded p-1 text-slate-500 opacity-60 transition-opacity group-hover:opacity-100 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>

                    {/* PIC */}
                    <td className="border-r border-slate-200 px-3 py-2.5 whitespace-nowrap text-slate-600 dark:border-white/10 dark:text-slate-300">
                      {row.pic}
                    </td>

                    {/* Target (editable) */}
                    <td className="border-r border-slate-200 px-2 py-1.5 text-right font-mono tabular-nums dark:border-white/10">
                      {isEditingTarget ? (
                        <input
                          type="text"
                          autoFocus
                          aria-label={`Target for ${row.indicator}`}
                          value={editingCell.draft}
                          onChange={(e) =>
                            setEditingCell({ ...editingCell, draft: e.target.value })
                          }
                          onBlur={commitEdit}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit();
                            if (e.key === 'Escape') setEditingCell(null);
                          }}
                          className="w-full rounded border border-blue-500 bg-white px-1.5 py-0.5 text-right text-xs text-slate-900 focus:outline-none dark:bg-[#1D2025] dark:text-white"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCell({
                              kpiId: row.id,
                              field: 'target',
                              draft: row.targetRaw,
                            })
                          }
                          aria-label={`Edit target for ${row.indicator}`}
                          className="w-full cursor-pointer rounded px-1.5 py-0.5 text-right text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                        >
                          {row.targetRaw}
                        </button>
                      )}
                    </td>

                    {/* Unit Period */}
                    <td className="border-r border-slate-200 px-3 py-2.5 whitespace-nowrap text-slate-600 dark:border-white/10 dark:text-slate-300">
                      {row.unitPeriod}
                    </td>

                    {/* Status Selector */}
                    <td className="border-r border-slate-200 px-2.5 py-2 dark:border-white/10">
                      <select
                        value={row.status}
                        disabled={autoStatusEnabled}
                        onChange={(e) => onUpdateStatus(row.id, e.target.value as KpiStatus)}
                        aria-label={`Status for ${row.indicator}`}
                        className={`w-full rounded border px-2 py-1 text-xs font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none ${
                          row.status === 'Green'
                            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : row.status === 'Warning'
                              ? 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                        } ${autoStatusEnabled ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
                      >
                        <option value="Green">Green</option>
                        <option value="Warning">Warning</option>
                        <option value="Block">At Risk</option>
                      </select>
                    </td>

                    {/* Achievement */}
                    <td className="border-r border-slate-200 px-3 py-2.5 text-right font-mono font-medium text-slate-900 tabular-nums dark:border-white/10 dark:text-slate-100">
                      {row.achievementDisplay || '—'}
                    </td>

                    {/* Prev Periode */}
                    <td className="border-r border-slate-200 px-3 py-2.5 text-right font-mono text-slate-500 tabular-nums dark:border-white/10 dark:text-slate-400">
                      {row.prevPeriodDisplay || '—'}
                    </td>

                    {/* Current Periode */}
                    <td className="border-r border-slate-200 px-3 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums dark:border-white/10 dark:text-white">
                      {row.currentPeriodDisplay || '—'}
                    </td>

                    {/* Improvement Flow */}
                    <td
                      className={`border-r border-slate-200 px-3 py-2.5 text-right font-mono font-medium tabular-nums dark:border-white/10 ${
                        flowPositive
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : flowNegative
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {row.improvementFlowDisplay || '—'}
                    </td>

                    {/* Percentage */}
                    <td
                      className={`border-r border-slate-300 px-3 py-2.5 text-right font-mono font-semibold tabular-nums dark:border-white/15 ${
                        pctStrong
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : pctMid
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {row.percentageDisplay || '—'}
                    </td>

                    {/* Weekly Editable Cells */}
                    {visibleSlots.map((slot) => {
                      const val = row.weeklyValues[slot.key];
                      const isEditing =
                        editingCell?.kpiId === row.id && editingCell.field === slot.key;
                      const formatted = formatWeeklyCell(val ?? null, row.format);

                      return (
                        <td
                          key={slot.key}
                          className="border-r border-slate-200 px-1.5 py-1.5 text-right font-mono tabular-nums dark:border-white/10"
                        >
                          {isEditing ? (
                            <input
                              type="text"
                              autoFocus
                              aria-label={`${row.indicator} ${slot.monthLabel} ${slot.weekLabel}`}
                              value={editingCell.draft}
                              onChange={(e) =>
                                setEditingCell({ ...editingCell, draft: e.target.value })
                              }
                              onBlur={commitEdit}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitEdit();
                                if (e.key === 'Escape') setEditingCell(null);
                              }}
                              className="w-full rounded border border-blue-500 bg-white px-1.5 py-0.5 text-right text-xs text-slate-900 focus:outline-none dark:bg-[#1D2025] dark:text-white"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingCell({
                                  kpiId: row.id,
                                  field: slot.key,
                                  draft: val !== null && val !== undefined ? String(val) : '',
                                })
                              }
                              aria-label={`Edit ${row.indicator} ${slot.monthLabel} ${slot.weekLabel}`}
                              className={`w-full cursor-pointer rounded px-1.5 py-0.5 text-right transition-colors ${
                                val !== null && val !== undefined
                                  ? 'text-slate-800 hover:bg-blue-50/70 dark:text-slate-200 dark:hover:bg-blue-500/15'
                                  : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500 dark:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-300'
                              }`}
                            >
                              {formatted || '·'}
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer note */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t bg-white/30 px-4 py-2.5 text-xs text-slate-600 dark:bg-white/[0.03] dark:text-slate-400"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <span>
          Showing {filteredRows.length} of {rows.length} KPIs · Click any weekly cell or target to edit live
        </span>
        <span className="font-mono tabular-nums">
          {visibleMonths[0]?.label} — {visibleMonths[visibleMonths.length - 1]?.label}
        </span>
      </div>
    </section>
  );
};

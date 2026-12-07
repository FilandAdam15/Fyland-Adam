import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  AggregationRule,
  DirectionRule,
  KpiRow,
  KpiStatus,
  MetricFormat,
  UnitPeriod,
} from '../types/kpi';
import { parseNumericValue } from '../utils/kpiEngine';

interface AddKpiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateKpi: (
    row: Omit<
      KpiRow,
      | 'id'
      | 'code'
      | 'achievementRawSheet'
      | 'isFormulaAnomaly'
      | 'achievementDisplay'
      | 'achievementValue'
      | 'prevPeriodDisplay'
      | 'prevPeriodValue'
      | 'currentPeriodDisplay'
      | 'currentPeriodValue'
      | 'improvementFlowDisplay'
      | 'improvementFlowPct'
      | 'percentageDisplay'
      | 'percentageValue'
    >,
  ) => void;
}

export const AddKpiModal: React.FC<AddKpiModalProps> = ({ isOpen, onClose, onCreateKpi }) => {
  const [indicator, setIndicator] = useState('');
  const [pic, setPic] = useState('Sales');
  const [targetRaw, setTargetRaw] = useState('');
  const [unitPeriod, setUnitPeriod] = useState<UnitPeriod>('Monthly');
  const [format, setFormat] = useState<MetricFormat>('number');
  const [aggregation, setAggregation] = useState<AggregationRule>('sum');
  const [direction, setDirection] = useState<DirectionRule>('higher_better');
  const [status, setStatus] = useState<KpiStatus>('Green');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = indicator.trim();
    const targetTrimmed = targetRaw.trim();
    const targetNum = parseNumericValue(targetTrimmed);

    if (!name) {
      setError('KPI Indicator name is required.');
      return;
    }
    if (!targetTrimmed || targetNum === null) {
      setError('Please enter a valid numeric target (e.g., 15,000,000 or 25.0%).');
      return;
    }

    onCreateKpi({
      indicator: name,
      pic: pic.trim() || 'Sales',
      targetRaw: targetTrimmed,
      targetValue: targetNum,
      unitPeriod,
      status,
      format,
      aggregation: unitPeriod === 'Weekly' ? 'latest' : aggregation,
      direction,
      weeklyValues: {},
      weeklyRawStrings: {},
    });

    setIndicator('');
    setTargetRaw('');
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tambah Indikator KPI"
        className="surface-card w-full max-w-md shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface-solid)' }}
      >
        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 className="font-heading text-base font-bold">Tambah Indikator KPI</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog tambah KPI"
            className="cursor-pointer rounded-xl p-1.5 hover:opacity-75"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="new-kpi-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              KPI Indicator
            </label>
            <input
              id="new-kpi-name"
              type="text"
              value={indicator}
              onChange={(e) => setIndicator(e.target.value)}
              placeholder="e.g., Net Retention Rate"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#1D2025] dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-kpi-pic"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                PIC Division
              </label>
              <select
                id="new-kpi-pic"
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#1D2025] dark:text-slate-100"
              >
                <option value="Sales">Sales</option>
                <option value="Marketing">Marketing</option>
                <option value="Production">Production</option>
                <option value="Operations">Operations</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-kpi-target"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Target
              </label>
              <input
                id="new-kpi-target"
                type="text"
                value={targetRaw}
                onChange={(e) => setTargetRaw(e.target.value)}
                placeholder="e.g., 5,000,000 or 25%"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#1D2025] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-kpi-period"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Unit Period
              </label>
              <select
                id="new-kpi-period"
                value={unitPeriod}
                onChange={(e) => setUnitPeriod(e.target.value as UnitPeriod)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#1D2025] dark:text-slate-100"
              >
                <option value="Monthly">Monthly</option>
                <option value="Weekly">Weekly</option>
                <option value="Annual">Annual</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-kpi-format"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Value Format
              </label>
              <select
                id="new-kpi-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as MetricFormat)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#1D2025] dark:text-slate-100"
              >
                <option value="number">Number (1,200)</option>
                <option value="currency">Currency (16,500,000)</option>
                <option value="percent">Percent (40.0%)</option>
                <option value="multiplier">Multiplier (4.0x)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-kpi-agg"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Period Formula
              </label>
              <select
                id="new-kpi-agg"
                value={unitPeriod === 'Weekly' ? 'latest' : aggregation}
                disabled={unitPeriod === 'Weekly'}
                onChange={(e) => setAggregation(e.target.value as AggregationRule)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none disabled:opacity-60 dark:border-white/10 dark:bg-[#1D2025] dark:text-slate-100"
              >
                <option value="sum">Sum of weeks</option>
                <option value="average">Average of weeks</option>
                <option value="latest">Latest week</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-kpi-dir"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Evaluation Rule
              </label>
              <select
                id="new-kpi-dir"
                value={direction}
                onChange={(e) => setDirection(e.target.value as DirectionRule)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#1D2025] dark:text-slate-100"
              >
                <option value="higher_better">Higher is better</option>
                <option value="lower_better">Lower is better</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-kpi-status"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Initial Status
            </label>
            <select
              id="new-kpi-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as KpiStatus)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#1D2025] dark:text-slate-100"
            >
              <option value="Green">Green</option>
              <option value="Warning">Warning</option>
              <option value="Block">Block / At Risk</option>
            </select>
          </div>

          <div
            className="flex justify-end gap-2 border-t pt-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <button
              type="button"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-xl border px-4 text-xs font-semibold hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-secondary)',
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-9 cursor-pointer rounded-xl px-5 text-xs font-semibold text-white hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-blue)' }}
            >
              Tambahkan ke Matriks
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { CsvFeedsConfig, TrackerSheet } from '../types/kpi';
import {
  exportToSheetCsv,
  normalizeGoogleSheetCsvUrl,
  parseTrackerCsv,
} from '../utils/kpiEngine';

interface CsvLinksModalProps {
  isOpen: boolean;
  csvUrls: CsvFeedsConfig;
  currentSheet: TrackerSheet;
  onClose: () => void;
  onSaveUrls: (urls: CsvFeedsConfig) => void;
  onClearUrls: () => void;
  onApplyTrackerSheet: (sheet: TrackerSheet) => void;
  onUploadProjectCsv: (
    feedKey: 'masterProjects' | 'onGoingProjects' | 'filteredTasks',
    csvText: string,
  ) => void;
  onRestoreOriginalSheet: () => void;
}

export const CsvLinksModal: React.FC<CsvLinksModalProps> = ({
  isOpen,
  csvUrls,
  currentSheet,
  onClose,
  onSaveUrls,
  onClearUrls,
  onApplyTrackerSheet,
  onUploadProjectCsv,
  onRestoreOriginalSheet,
}) => {
  const [draft, setDraft] = useState<CsvFeedsConfig>(csvUrls);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const trackerFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(csvUrls);
      setErrorMsg(null);
    }
  }, [isOpen, csvUrls]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUrls({
      kpiTracker: normalizeGoogleSheetCsvUrl(draft.kpiTracker),
      masterProjects: normalizeGoogleSheetCsvUrl(draft.masterProjects),
      onGoingProjects: normalizeGoogleSheetCsvUrl(draft.onGoingProjects),
      filteredTasks: normalizeGoogleSheetCsvUrl(draft.filteredTasks),
    });
    onClose();
  };

  const handleUploadTrackerFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseTrackerCsv(text, file.name);
      if (parsed.rows.length === 0) {
        setErrorMsg('File CSV tidak memuat baris KPI Indicator yang valid.');
        return;
      }
      onApplyTrackerSheet(parsed);
      onClose();
    } catch {
      setErrorMsg('Gagal membaca file CSV.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadCsv = () => {
    const csv = exportToSheetCsv(currentSheet);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Fish_n_Kids_-_KPI_Monitoring_Synced.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Konfigurasi Tautan Google Sheet CSV"
        className="surface-card max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto p-5 shadow-2xl sm:p-6"
        style={{ backgroundColor: 'var(--bg-surface-solid)' }}
      >
        <div
          className="flex items-start justify-between gap-3 border-b pb-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <h3 className="font-heading text-lg font-bold">Konfigurasi Tautan Google Sheet CSV</h3>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
              Sambungkan langsung melalui{' '}
              <strong>File → Bagikan → Publikasikan ke web → pilih tab &amp; format .csv</strong>{' '}
              atau unggah file ekspor CSV lokal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog CSV"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-sm font-bold hover:opacity-75"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          className="space-y-1 rounded-2xl border p-3.5 text-[11.5px]"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--ink-secondary)',
          }}
        >
          <div className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
            Tips Konversi Otomatis:
          </div>
          <div>
            Anda dapat menempelkan tautan <code>.../pub?gid=...&amp;single=true&amp;output=csv</code>{' '}
            maupun tautan browser tab biasa <code>.../edit#gid=...</code> — situs otomatis
            mengubahnya ke format ekspor CSV yang valid.
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label htmlFor="inputCsvKpi" className="mb-1 block font-semibold">
              1. KPI Tracker CSV URL <span className="text-rose-500">*</span>
            </label>
            <input
              id="inputCsvKpi"
              type="url"
              value={draft.kpiTracker}
              onChange={(e) => setDraft({ ...draft, kpiTracker: e.target.value })}
              placeholder="https://docs.google.com/spreadsheets/d/.../pub?gid=0&single=true&output=csv"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-500"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            />
          </div>

          <div>
            <label htmlFor="inputCsvMaster" className="mb-1 block font-semibold">
              2. Master Projects CSV URL
            </label>
            <input
              id="inputCsvMaster"
              type="url"
              value={draft.masterProjects}
              onChange={(e) => setDraft({ ...draft, masterProjects: e.target.value })}
              placeholder="https://docs.google.com/spreadsheets/d/.../pub?gid=...&single=true&output=csv"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-500"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            />
          </div>

          <div>
            <label htmlFor="inputCsvOngoing" className="mb-1 block font-semibold">
              3. On Going Projects CSV URL
            </label>
            <input
              id="inputCsvOngoing"
              type="url"
              value={draft.onGoingProjects}
              onChange={(e) => setDraft({ ...draft, onGoingProjects: e.target.value })}
              placeholder="https://docs.google.com/spreadsheets/d/.../pub?gid=...&single=true&output=csv"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-500"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            />
          </div>

          <div>
            <label htmlFor="inputCsvTasks" className="mb-1 block font-semibold">
              4. Filtered Tasks CSV URL
            </label>
            <input
              id="inputCsvTasks"
              type="url"
              value={draft.filteredTasks}
              onChange={(e) => setDraft({ ...draft, filteredTasks: e.target.value })}
              placeholder="https://docs.google.com/spreadsheets/d/.../pub?gid=...&single=true&output=csv"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-500"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            />
          </div>

          {/* Local CSV Upload & Export Actions */}
          <div
            className="flex flex-wrap items-center gap-2 rounded-2xl border p-3"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            <input
              ref={trackerFileRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleUploadTrackerFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => trackerFileRef.current?.click()}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition hover:opacity-85"
              style={{
                backgroundColor: 'var(--bg-surface-solid)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unggah CSV KPI</span>
            </button>

            <label
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition hover:opacity-85"
              style={{
                backgroundColor: 'var(--bg-surface-solid)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unggah CSV Proyek</span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={async (ev) => {
                  const f = ev.target.files?.[0];
                  if (f) {
                    const txt = await f.text();
                    onUploadProjectCsv('masterProjects', txt);
                    onClose();
                  }
                  ev.target.value = '';
                }}
              />
            </label>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition hover:opacity-85"
              style={{
                backgroundColor: 'var(--bg-surface-solid)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh CSV Tersinkron</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onRestoreOriginalSheet();
                onClose();
              }}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition hover:opacity-85"
              style={{
                backgroundColor: 'var(--bg-surface-solid)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--accent-blue)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pulihkan Sheet Asli</span>
            </button>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <button
              type="button"
              onClick={() => {
                onClearUrls();
                onClose();
              }}
              className="h-9 cursor-pointer rounded-xl border px-3.5 text-xs font-semibold text-rose-600 transition hover:opacity-80 dark:text-rose-400"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              Hapus Tautan
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 cursor-pointer rounded-xl border px-4 text-xs font-semibold transition hover:opacity-80"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--ink-secondary)',
                }}
              >
                Tutup
              </button>
              <button
                type="submit"
                className="h-9 cursor-pointer rounded-xl px-5 text-xs font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-blue)' }}
              >
                Simpan &amp; Sinkronkan
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

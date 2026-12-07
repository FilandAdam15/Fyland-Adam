import React from 'react';
import { EMP_MAP } from '../data/teamMembers';
import { AnomalyItem, CsvFeedsConfig, FeedDiagnostic, ProjectItem } from '../types/kpi';
import { statusDotColor, statusPillStyle } from './TeamPortraitStrip';

interface AuditPortfolioViewProps {
  diagnostics: Record<keyof CsvFeedsConfig, FeedDiagnostic>;
  anomalies: AnomalyItem[];
  projects: ProjectItem[];
  division: string;
  onChangeDivision: (div: string) => void;
  onOpenCsvModal: () => void;
}

const DIAG_ITEMS: Array<{ key: keyof CsvFeedsConfig; title: string }> = [
  { key: 'kpiTracker', title: 'KPI Tracker' },
  { key: 'masterProjects', title: 'Master Projects' },
  { key: 'onGoingProjects', title: 'On Going Projects' },
  { key: 'filteredTasks', title: 'Filtered Tasks' },
];

const DIVISIONS = ['Semua', 'Sales', 'Marketing', 'Production'];

export const AuditPortfolioView: React.FC<AuditPortfolioViewProps> = ({
  diagnostics,
  anomalies,
  projects,
  division,
  onChangeDivision,
  onOpenCsvModal,
}) => {
  const filteredProjects = projects.filter(
    (p) => division === 'Semua' || p.division.toLowerCase() === division.toLowerCase(),
  );

  return (
    <div className="space-y-5">
      {/* 1. CSV Connection Diagnostics Panel */}
      <section className="surface-card space-y-3.5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-[17px] font-bold">
              Diagnostik Koneksi Google Sheet CSV
            </h2>
            <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
              Status pembacaan langsung keempat tab dari sheet terpasang &amp; tautan Publish-to-Web CSV
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCsvModal}
            className="h-8 cursor-pointer rounded-xl border px-3.5 text-xs font-semibold text-sky-800 transition hover:opacity-85 dark:text-sky-300"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            Atur Tautan CSV
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          {DIAG_ITEMS.map((item) => {
            const d = diagnostics[item.key];
            const statusColor =
              d.status === 'Terhubung'
                ? 'text-emerald-600 dark:text-emerald-400'
                : d.status === 'Gagal'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400';

            const dotColor =
              d.status === 'Terhubung' ? '#10B981' : d.status === 'Gagal' ? '#EF4444' : '#94A3B8';

            return (
              <div
                key={item.key}
                className="space-y-1.5 rounded-2xl border p-3.5"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold">{item.title}</span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap ${statusColor}`}
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    />
                    {d.status}
                  </span>
                </div>
                <div className="font-metric text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                  {d.status === 'Terhubung'
                    ? `Baris Header: #${d.headerRow ?? 1} · ${d.rowCount} Baris Data`
                    : d.error || 'Tautan CSV belum dimasukkan'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Automated Sheet Anomaly Audit Cards */}
      <section className="surface-card space-y-3.5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-[17px] font-bold">
              Audit Anomali Otomatis ({anomalies.length})
            </h2>
            <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
              Perbandingan label mentah Sheet terhadap kalkulasi sistem secara real-time
            </p>
          </div>
          <span className="text-[11.5px] font-semibold text-sky-800 dark:text-sky-300">
            Audit Otomatis Aktif
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2 lg:grid-cols-3">
          {anomalies.length > 0 ? (
            anomalies.map((a, idx) => (
              <div
                key={`${a.code}-${idx}`}
                className="space-y-1 rounded-2xl border p-3.5"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                <div
                  className={`font-metric font-bold ${
                    a.severity === 'red'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {a.code}
                </div>
                <div className="font-semibold">{a.title}</div>
                <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                  {a.detail}
                </div>
              </div>
            ))
          ) : (
            <div
              className="col-span-full rounded-2xl border p-4 text-center text-xs"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-muted)',
              }}
            >
              Tidak ditemukan anomali rumus atau jadwal pada data Sheet saat ini.
            </div>
          )}
        </div>
      </section>

      {/* 3. Full Portfolio Table */}
      <section className="surface-card space-y-3.5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-[17px] font-bold">
              Portofolio Proyek ({filteredProjects.length})
            </h2>
            <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
              Status Sistem vs. Override Sheet · Identitas berbasis Employee ID
            </p>
          </div>

          <div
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
                  }}
                >
                  {div}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr
                className="border-b text-[11px] font-semibold"
                style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}
              >
                <th className="py-2.5 pr-3">Proyek</th>
                <th className="px-3 py-2.5">Divisi</th>
                <th className="px-3 py-2.5">PIC Utama</th>
                <th className="px-3 py-2.5">Tim</th>
                <th className="px-3 py-2.5">Jadwal</th>
                <th className="px-3 py-2.5">Status Sistem</th>
                <th className="px-3 py-2.5">Override Sheet</th>
                <th className="py-2.5 pl-3 text-right">Deliverable</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
                    Belum ada data proyek · Hubungkan Master Projects / On Going Projects CSV melalui Tautan CSV.
                  </td>
                </tr>
              ) : (
                filteredProjects.map((p) => {
                  const picObj = EMP_MAP[p.pic];
                  const teamNames =
                    p.teamLabel ||
                    (p.team.length > 0
                      ? p.team.map((id) => EMP_MAP[id]?.name.split(' ')[0] || id).join(', ')
                      : '—');
                  return (
                    <tr key={`${p.id}-${p.name}`} className="hover:opacity-90">
                      <td className="py-3 pr-3">
                        <div className="font-semibold">{p.name}</div>
                        {p.anomalyNote ? (
                          <div className="mt-0.5 text-[10.5px] text-amber-600 dark:text-amber-400">
                            {p.anomalyNote}
                          </div>
                        ) : (
                          <div className="mt-0.5 text-[10.5px]" style={{ color: 'var(--ink-muted)' }}>
                            Created {p.created}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 font-medium">{p.division}</td>
                      <td className="px-3 py-3">
                        <div className="font-medium">{picObj?.name || p.pic}</div>
                        <div className="font-metric text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                          {p.pic}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                        {teamNames}
                      </td>
                      <td className="font-metric px-3 py-3 text-[11px]">
                        <div>{p.start}</div>
                        <div style={{ color: 'var(--ink-muted)' }}>→ {p.deadline}</div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                          style={statusPillStyle(p.systemStatus)}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: statusDotColor(p.systemStatus) }}
                            aria-hidden="true"
                          />
                          {p.systemStatus}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className="inline-flex items-center text-[11px] font-semibold"
                          style={statusPillStyle(p.override || 'Auto')}
                        >
                          {p.override || 'Auto'}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        {p.link ? (
                          <a
                            href={p.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold hover:underline"
                            style={{ color: 'var(--accent-blue)' }}
                          >
                            Link ↗
                          </a>
                        ) : (
                          <span style={{ color: 'var(--ink-muted)' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

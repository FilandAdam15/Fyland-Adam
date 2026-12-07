import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { EMP_MAP, TEAM_MEMBERS } from '../data/teamMembers';
import { KpiRow, ProjectItem, TeamMember } from '../types/kpi';
import { evaluateKpiMonitor, formatSplitHeadline } from '../utils/kpiEngine';

interface TeamPortraitStripProps {
  division: string;
  projects: ProjectItem[];
  tasks: ProjectItem[];
  kpis: KpiRow[];
  hasProjectFeeds: boolean;
  onInspectKpi: (kpiId: string) => void;
  onOpenCsvModal: () => void;
}

const PersonPortraitSvg: React.FC<{ person: TeamMember; sizeClass?: string }> = ({
  person,
  sizeClass = 'w-11 h-11',
}) => {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${sizeClass} shrink-0 rounded-xl shadow-xs`}
      style={{ backgroundColor: person.bg }}
      aria-hidden="true"
    >
      {person.hairStyle === 'longWave' && (
        <path d="M18 28 C16 42, 18 54, 24 56 L40 56 C46 54, 48 42, 46 28 Z" fill={person.hair} />
      )}
      {person.hairStyle === 'bobCut' && (
        <path d="M19 26 C18 38, 20 46, 24 47 L40 47 C44 46, 46 38, 45 26 Z" fill={person.hair} />
      )}
      {person.hairStyle === 'hijabCream' && (
        <path d="M17 28 C17 14, 47 14, 47 28 L49 52 L15 52 Z" fill="#FFF7ED" />
      )}
      {person.hairStyle === 'hijabSage' && (
        <path d="M17 28 C17 14, 47 14, 47 28 L49 52 L15 52 Z" fill="#ECFDF5" />
      )}
      {person.hairStyle === 'bunUp' && <circle cx="32" cy="13" r="6.5" fill={person.hair} />}

      <path d="M12 62 C13 48, 22 44, 32 44 C42 44, 51 48, 52 62 Z" fill={person.shirt} />
      <rect x="28" y="37" width="8" height="9" rx="3" fill={person.skin} />
      <rect x="21" y="18" width="22" height="23" rx="11" fill={person.skin} />

      {person.hairStyle === 'longWave' && (
        <path d="M20 27 C20 16, 44 16, 44 27 C40 21, 24 21, 20 27 Z" fill={person.hair} />
      )}
      {person.hairStyle === 'bobCut' && (
        <path d="M20 26 C21 16, 43 16, 44 26 C38 22, 26 22, 20 26 Z" fill={person.hair} />
      )}
      {person.hairStyle === 'hijabCream' && (
        <path d="M20 27 C21 17, 43 17, 44 27 C42 20, 22 20, 20 27 Z" fill="#FED7AA" />
      )}
      {person.hairStyle === 'hijabSage' && (
        <path d="M20 27 C21 17, 43 17, 44 27 C42 20, 22 20, 20 27 Z" fill="#A7F3D0" />
      )}
      {person.hairStyle === 'bunUp' && (
        <path d="M20 26 C21 16, 43 16, 44 26 C38 21, 26 21, 20 26 Z" fill={person.hair} />
      )}
      {person.hairStyle === 'shortPart' && (
        <path d="M20 25 C20 15, 44 15, 44 25 C39 19, 25 20, 20 25 Z" fill={person.hair} />
      )}

      <circle cx="27" cy="30" r="1.4" fill="#1E293B" />
      <circle cx="37" cy="30" r="1.4" fill="#1E293B" />
      <path d="M29 35.2 Q32 37.5 35 35.2" stroke="#9A3412" strokeWidth="1.4" strokeLinecap="round" fill="none" />

      {person.glasses && (
        <>
          <rect
            x="23.5"
            y="27.5"
            width="7"
            height="5"
            rx="1.5"
            stroke="#1E293B"
            strokeWidth="1.3"
            fill="rgba(255,255,255,0.2)"
          />
          <rect
            x="33.5"
            y="27.5"
            width="7"
            height="5"
            rx="1.5"
            stroke="#1E293B"
            strokeWidth="1.3"
            fill="rgba(255,255,255,0.2)"
          />
          <line x1="30.5" y1="29.8" x2="33.5" y2="29.8" stroke="#1E293B" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
};

export function statusPillStyle(statusText: string): React.CSSProperties {
  const map: Record<string, React.CSSProperties> = {
    'On Track': { color: 'var(--st-green)' },
    Done: { color: 'var(--st-green)' },
    Warning: { color: 'var(--st-yellow)' },
    'At Risk': { color: 'var(--st-orange)' },
    Block: { color: 'var(--st-red)' },
    Blocked: { color: 'var(--st-red)' },
    Overdue: { color: 'var(--st-red)' },
    'Invalid Rumus': { color: 'var(--st-orange)' },
    Invalid: { color: 'var(--st-orange)' },
    'On Going': { color: 'var(--st-blue)' },
    'To Do': { color: 'var(--st-orange)' },
    'No Data': { color: 'var(--ink-muted)' },
    Auto: { color: 'var(--ink-muted)' },
  };
  return map[statusText] ?? map.Auto;
}

export function statusDotColor(statusText: string): string {
  const map: Record<string, string> = {
    'On Track': '#10B981',
    Done: '#10B981',
    Warning: '#EAB308',
    'At Risk': '#F59E0B',
    Block: '#EF4444',
    Blocked: '#EF4444',
    Overdue: '#EF4444',
    'Invalid Rumus': '#F97316',
    Invalid: '#F97316',
    'On Going': '#0284C7',
    'To Do': '#F97316',
  };
  return map[statusText] ?? '#94A3B8';
}

const ProjectCard: React.FC<{ project: ProjectItem; roleTag: string }> = ({ project, roleTag }) => {
  const daysText =
    project.systemStatus === 'Done'
      ? 'Selesai'
      : project.deadline === '—'
        ? 'Tanpa tenggat'
        : project.daysLeft < 0
          ? `Lewat ${Math.abs(project.daysLeft)} hari`
          : `Sisa ${project.daysLeft} hari`;

  const daysColor =
    project.systemStatus === 'Done'
      ? '#059669'
      : project.daysLeft < 0
        ? '#DC2626'
        : project.daysLeft <= 5 && project.deadline !== '—'
          ? '#D97706'
          : 'var(--ink-secondary)';

  return (
    <div
      className="flex flex-col gap-2 rounded-2xl border p-3.5"
      style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold">{project.name}</span>
            <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              · {project.division} · {project.priority}
            </span>
          </div>
          <div className="font-metric mt-0.5 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            {project.start} – {project.deadline} ·{' '}
            <span className="font-semibold" style={{ color: daysColor }}>
              {daysText}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
            style={statusPillStyle(project.systemStatus)}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: statusDotColor(project.systemStatus) }}
              aria-hidden="true"
            />
            {project.systemStatus}
          </span>
          {project.override && project.override !== 'Auto' && (
            <span className="text-[10.5px] font-medium text-sky-700 dark:text-sky-300">
              Override: {project.override}
            </span>
          )}
        </div>
      </div>

      <div
        className="flex items-center justify-between border-t pt-2 text-[11px]"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <span style={{ color: 'var(--ink-muted)' }}>
          {project.anomalyNote || `${roleTag} · PIC: ${EMP_MAP[project.pic]?.name || project.pic}`}
        </span>
        {project.link ? (
          <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 font-semibold hover:underline"
            style={{ color: 'var(--accent-blue)' }}
          >
            Buka Deliverable ↗
          </a>
        ) : (
          <span style={{ color: 'var(--ink-muted)' }}>—</span>
        )}
      </div>
    </div>
  );
};

export const TeamPortraitStrip: React.FC<TeamPortraitStripProps> = ({
  division,
  projects,
  tasks,
  kpis,
  hasProjectFeeds,
  onInspectKpi,
  onOpenCsvModal,
}) => {
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const allItems = [...projects, ...tasks];

  const selectedPerson = selectedPersonId ? EMP_MAP[selectedPersonId] ?? null : null;
  const selectedPicItems = selectedPerson
    ? allItems.filter((p) => p.pic === selectedPerson.id)
    : [];
  const selectedSupportItems = selectedPerson
    ? allItems.filter((p) => p.pic !== selectedPerson.id && p.team.includes(selectedPerson.id))
    : [];
  const selectedDivisionKpis = selectedPerson
    ? kpis.filter((k) => k.pic.toLowerCase() === selectedPerson.division.toLowerCase())
    : [];

  return (
    <section className="surface-card space-y-4 p-4 sm:p-5" aria-label="Tim dan Tugas Individu">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-[17px] font-bold">Tim &amp; Tugas Individu</h2>
          <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
            Klik anggota tim untuk melihat penugasan proyek &amp; KPI divisi terkait
          </p>
        </div>
        <span className="font-metric text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
          7 Anggota Terverifikasi
        </span>
      </div>

      {/* 7 Interactive Glass Portrait Tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {TEAM_MEMBERS.map((emp) => {
          const isSelected = selectedPersonId === emp.id;
          const isDimmed = division !== 'Semua' && emp.division !== division;
          const picItems = allItems.filter((p) => p.pic === emp.id);
          const supportItems = allItems.filter((p) => p.pic !== emp.id && p.team.includes(emp.id));
          const totalAssigned = picItems.length + supportItems.length;
          const hasRisk = [...picItems, ...supportItems].some((p) =>
            ['Overdue', 'Blocked', 'At Risk'].includes(p.systemStatus),
          );
          const divKpiCount = kpis.filter(
            (k) => k.pic.toLowerCase() === emp.division.toLowerCase(),
          ).length;

          const countLabel = hasProjectFeeds ? `${totalAssigned} Tugas` : `${divKpiCount} KPI`;

          return (
            <button
              key={emp.id}
              type="button"
              onClick={() => setSelectedPersonId(isSelected ? null : emp.id)}
              aria-expanded={isSelected}
              data-testid={`team-card-${emp.id}`}
              style={{
                backgroundColor: isSelected ? 'var(--bg-surface-solid)' : undefined,
                borderColor: isSelected ? 'var(--accent-blue)' : undefined,
                opacity: isDimmed && !isSelected ? 0.45 : 1,
              }}
              className={`glass-tile flex cursor-pointer flex-col justify-between gap-2.5 rounded-2xl p-3 text-left transition-all hover:-translate-y-0.5 ${
                isSelected ? 'person-card-active' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <PersonPortraitSvg person={emp} sizeClass="w-11 h-11" />
                <span
                  className={`font-metric text-[11px] font-bold whitespace-nowrap ${
                    hasProjectFeeds && totalAssigned === 0
                      ? 'text-slate-600 dark:text-slate-400'
                      : hasRisk
                        ? 'text-orange-600 dark:text-amber-300'
                        : 'text-sky-800 dark:text-sky-300'
                  }`}
                >
                  {countLabel}
                </span>
              </div>
              <div>
                <div
                  className="text-[12.5px] leading-snug font-semibold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {emp.name}
                </div>
                <div className="mt-0.5 truncate text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                  {emp.division}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Inline Expandable Panel */}
      {selectedPerson && (
        <div
          data-testid="selected-person-panel"
          className="space-y-4 rounded-2xl border p-4 transition-all"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-3">
              <PersonPortraitSvg person={selectedPerson} sizeClass="w-10 h-10" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-base font-bold">{selectedPerson.name}</h3>
                  <span className="font-metric text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                    · {selectedPerson.id} · {selectedPerson.division}
                  </span>
                </div>
                <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                  {selectedPicItems.length} PIC Utama · {selectedSupportItems.length} Anggota Pendukung ·{' '}
                  {selectedDivisionKpis.length} KPI Divisi {selectedPerson.division}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedPersonId(null)}
              className="h-8 cursor-pointer rounded-xl border px-3 text-xs font-semibold transition hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-secondary)',
              }}
            >
              Tutup Panel ✕
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                PIC Utama ({selectedPicItems.length})
              </div>
              <div className="space-y-2">
                {selectedPicItems.length > 0 ? (
                  selectedPicItems.map((p) => (
                    <ProjectCard key={`${p.id}-${p.name}`} project={p} roleTag="PIC Utama" />
                  ))
                ) : (
                  <div
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-4 text-center text-xs"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <span>
                      {hasProjectFeeds
                        ? 'Tidak ada proyek/tugas sebagai PIC Utama.'
                        : 'Tab Master Projects / On Going belum dihubungkan.'}
                    </span>
                    {!hasProjectFeeds && (
                      <button
                        type="button"
                        onClick={onOpenCsvModal}
                        className="cursor-pointer font-semibold hover:underline"
                        style={{ color: 'var(--accent-blue)' }}
                      >
                        Hubungkan CSV Proyek →
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Anggota Pendukung ({selectedSupportItems.length})
              </div>
              <div className="space-y-2">
                {selectedSupportItems.length > 0 ? (
                  selectedSupportItems.map((p) => (
                    <ProjectCard
                      key={`${p.id}-${p.name}-sup`}
                      project={p}
                      roleTag="Anggota Pendukung"
                    />
                  ))
                ) : (
                  <div
                    className="rounded-2xl border p-4 text-center text-xs"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {hasProjectFeeds
                      ? 'Tidak ada proyek sebagai Anggota Pendukung.'
                      : 'Menunggu data tab Master Projects / Filtered Tasks.'}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Synchronized Division KPIs for this Team Member */}
          {selectedDivisionKpis.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="block text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                KPI Divisi {selectedPerson.division} Tersinkronisasi ({selectedDivisionKpis.length})
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {selectedDivisionKpis.map((kpi) => {
                  const evalRes = evaluateKpiMonitor(kpi);
                  const { intPart, decPart } = formatSplitHeadline(kpi);
                  return (
                    <button
                      key={kpi.id}
                      type="button"
                      onClick={() => onInspectKpi(kpi.id)}
                      className="flex cursor-pointer flex-col justify-between gap-1.5 rounded-2xl border p-3 text-left transition hover:border-sky-500/60"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold">{kpi.indicator}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-metric text-sm font-bold">
                          {intPart}
                          <span style={{ color: 'var(--ink-muted)' }}>{decPart}</span>
                        </span>
                        <span
                          className="inline-flex items-center gap-1 text-[10.5px] font-semibold"
                          style={statusPillStyle(evalRes.badgeText)}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: statusDotColor(evalRes.badgeText) }}
                            aria-hidden="true"
                          />
                          {evalRes.badgeText}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

import React from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  FolderCheck,
  Link2,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { KpiRow, MonitorView } from '../types/kpi';

interface MonitorSidebarProps {
  activeView: MonitorView;
  onChangeView: (view: MonitorView) => void;
  division: string;
  onChangeDivision: (div: string) => void;
  rows: KpiRow[];
  connectedFeedsCount: number;
  isSyncing: boolean;
  isDark: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenCsvModal: () => void;
  onReloadSync: () => void;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{
  id: MonitorView;
  label: string;
  desc: string;
  Icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'beranda', label: 'Beranda', desc: 'Pulse & Alur KPI', Icon: BarChart3 },
  { id: 'audit', label: 'Proyek & Audit', desc: 'Diagnostik & Anomali', Icon: FolderCheck },
  { id: 'matrix', label: 'Matriks Sheet', desc: 'Editor 60 Bulan', Icon: FileSpreadsheet },
];

const DIVISIONS = ['Semua', 'Sales', 'Marketing', 'Production'];

export const MonitorSidebar: React.FC<MonitorSidebarProps> = ({
  activeView,
  onChangeView,
  division,
  onChangeDivision,
  rows,
  connectedFeedsCount,
  isSyncing,
  isDark,
  isMobileOpen,
  onCloseMobile,
  onOpenCsvModal,
  onReloadSync,
  onToggleTheme,
}) => {
  const countByDivision = (div: string) => {
    if (div === 'Semua') return rows.length;
    return rows.filter((r) => r.pic.toLowerCase() === div.toLowerCase()).length;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-6">
        {/* Brand Lockup */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-sm"
              style={{
                background: 'linear-gradient(135deg, #0B2447 0%, #1D4ED8 55%, #F97316 100%)',
              }}
            >
              <svg viewBox="0 0 40 40" className="h-6 w-6" fill="none" aria-hidden="true">
                <circle cx="20" cy="20" r="16.5" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1.4" />
                <path d="M8.5 21C13 14 22.2 13 28.2 19C25 24.4 16.6 26.2 8.5 21Z" fill="#FFFFFF" />
                <path d="M27.2 19L32.8 14.5V23.5L27.2 19Z" fill="#FDBA74" />
                <path d="M15.8 15L19.4 11.2L21.4 15.2" fill="#F97316" />
                <circle cx="14" cy="19" r="1.45" fill="#1E3A8A" />
                <path
                  d="M10.5 28.2C13.5 26.7 16.5 29.7 19.5 28.2C22.5 26.7 25.5 29.7 28.5 28.2"
                  stroke="#BAE6FD"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="font-metric text-[15px] font-bold tracking-tight whitespace-nowrap">
                FISH <span style={{ color: 'var(--accent-orange)' }}>n</span> KIDS
              </div>
              <div className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                KPI Monitor
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg lg:hidden"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Primary View Navigation */}
        <nav aria-label="Navigasi Utama" className="space-y-1">
          <div
            className="px-2.5 pb-1 text-[11px] font-semibold"
            style={{ color: 'var(--ink-muted)' }}
          >
            Menu Utama
          </div>
          {NAV_ITEMS.map(({ id, label, desc, Icon }) => {
            const isAct = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onChangeView(id);
                  onCloseMobile();
                }}
                aria-current={isAct ? 'page' : undefined}
                className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all"
                style={{
                  background: isAct
                    ? 'linear-gradient(135deg, #0B2447 0%, #1D4ED8 100%)'
                    : 'transparent',
                  color: isAct ? '#FFFFFF' : 'var(--ink-secondary)',
                  boxShadow: isAct
                    ? '0 10px 22px -6px rgba(11, 36, 71, 0.50), inset 0 1px 0 rgba(255, 255, 255, 0.38)'
                    : 'none',
                }}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold whitespace-nowrap">{label}</div>
                  <div
                    className="truncate text-[10.5px]"
                    style={{ color: isAct ? 'rgba(255,255,255,0.82)' : 'var(--ink-muted)' }}
                  >
                    {desc}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Division Focus Filter */}
        <div className="space-y-1">
          <div
            className="px-2.5 pb-1 text-[11px] font-semibold"
            style={{ color: 'var(--ink-muted)' }}
          >
            Divisi Fokus
          </div>
          <div role="group" aria-label="Filter Divisi Sidebar" className="space-y-1">
            {DIVISIONS.map((div) => {
              const isAct = division === div;
              const cnt = countByDivision(div);
              return (
                <button
                  key={div}
                  type="button"
                  onClick={() => {
                    onChangeDivision(div);
                    onCloseMobile();
                  }}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-[12.5px] font-medium transition-colors"
                  style={{
                    backgroundColor: isAct ? 'var(--bg-surface)' : 'transparent',
                    color: isAct ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    border: isAct ? '1px solid var(--border-hairline)' : '1px solid transparent',
                  }}
                >
                  <span className="truncate">{div}</span>
                  <span
                    className="font-metric text-[11px] font-semibold tabular-nums"
                    style={{ color: isAct ? 'var(--accent-blue)' : 'var(--ink-muted)' }}
                  >
                    {cnt}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sidebar Bottom Controls */}
      <div
        className="space-y-2 border-t pt-4"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <button
          type="button"
          onClick={() => {
            onOpenCsvModal();
            onCloseMobile();
          }}
          className="flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition hover:opacity-90"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--ink-primary)',
          }}
        >
          <span className="flex items-center gap-2">
            <Link2 className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300" aria-hidden="true" />
            <span>Tautan CSV</span>
          </span>
          <span className="font-metric text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            {connectedFeedsCount}/4 Tab
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onReloadSync}
            disabled={isSyncing}
            className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #0B2447 0%, #1D4ED8 100%)' }}
            aria-label="Muat Ulang Sinkronisasi"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Sinkron</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition hover:opacity-85"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-primary)',
            }}
            aria-label={`Ubah tema ke ${isDark ? 'Terang' : 'Gelap'}`}
          >
            {isDark ? (
              <Moon className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            )}
            <span>{isDark ? 'Gelap' : 'Terang'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Frosted Glass Sidebar */}
      <aside
        aria-label="Sidebar Navigasi"
        className="hidden w-[232px] shrink-0 border-r backdrop-blur-2xl lg:block"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="sticky top-0 h-[calc(100vh-2rem)] max-h-[880px] overflow-y-auto xl:h-[calc(100vh-2.5rem)]">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Menu Navigasi Mobile"
            className="relative z-10 h-full w-[264px] border-r shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface-solid)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};

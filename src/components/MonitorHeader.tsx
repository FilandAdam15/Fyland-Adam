import React from 'react';
import { Link2, Menu, Moon, RefreshCw, Search, Sun } from 'lucide-react';
import { DurationGranularity, MonitorView } from '../types/kpi';

interface MonitorHeaderProps {
  activeView: MonitorView;
  onChangeView: (view: MonitorView) => void;
  globalDuration: DurationGranularity;
  onChangeGlobalDuration: (dur: DurationGranularity) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  syncStatusText: string;
  isSyncing: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenCsvModal: () => void;
  onReloadSync: () => void;
  onOpenMobileMenu: () => void;
}

const VIEW_TITLES: Record<MonitorView, string> = {
  beranda: 'Dashboard Operasional',
  audit: 'Proyek & Audit CSV',
  matrix: 'Matriks Kontrol KPI',
};

const DURATIONS: DurationGranularity[] = ['Weekly', 'Monthly', 'Annually'];

export const MonitorHeader: React.FC<MonitorHeaderProps> = ({
  activeView,
  onChangeView,
  globalDuration,
  onChangeGlobalDuration,
  searchQuery,
  onSearchChange,
  syncStatusText,
  isSyncing,
  isDark,
  onToggleTheme,
  onOpenCsvModal,
  onReloadSync,
  onOpenMobileMenu,
}) => {
  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-2xl"
      style={{
        backgroundColor: 'var(--bg-header)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Mobile Drawer Button + Contextual View Heading */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border lg:hidden"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-primary)',
            }}
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="min-w-0 leading-tight">
            <h1
              className="font-heading truncate text-[18px] font-bold tracking-tight sm:text-[20px]"
              style={{ color: 'var(--ink-primary)' }}
            >
              {VIEW_TITLES[activeView]}
            </h1>
            <div
              className="max-w-[240px] truncate text-[11px] font-medium sm:max-w-[360px]"
              style={{ color: 'var(--ink-muted)' }}
              title={syncStatusText}
            >
              {syncStatusText}
            </div>
          </div>
        </div>

        {/* Right: Search Input + Granularity Segmented Control + Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Functional KPI Search */}
          <div className="relative hidden w-[210px] md:block xl:w-[250px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--ink-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari KPI atau divisi..."
              aria-label="Cari indikator KPI"
              className="h-9 w-full rounded-xl border pr-3 pl-8.5 text-xs outline-none transition focus:ring-2 focus:ring-sky-500/40"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
              }}
            />
          </div>

          {/* Global Granularity Control */}
          <div
            role="group"
            aria-label="Granularitas Global Header"
            className="hidden items-center gap-0.5 rounded-xl border p-1 sm:flex"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            {DURATIONS.map((dur) => {
              const isAct = globalDuration === dur;
              return (
                <button
                  key={dur}
                  type="button"
                  onClick={() => onChangeGlobalDuration(dur)}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-[11.5px] font-semibold whitespace-nowrap transition"
                  style={{
                    backgroundColor: isAct ? 'var(--bg-surface-solid)' : 'transparent',
                    color: isAct ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    boxShadow: isAct ? '0 1px 3px rgba(15, 23, 42, 0.08)' : 'none',
                  }}
                >
                  {dur}
                </button>
              );
            })}
          </div>

          {/* Quick CSV & Reload Actions */}
          <button
            type="button"
            onClick={onOpenCsvModal}
            className="hidden h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition hover:opacity-85 sm:inline-flex"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-primary)',
            }}
          >
            <Link2 className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300" aria-hidden="true" />
            <span>Tautan CSV</span>
          </button>

          <button
            type="button"
            onClick={onReloadSync}
            disabled={isSyncing}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
            style={{
              background: 'linear-gradient(135deg, #0B2447 0%, #1D4ED8 100%)',
            }}
            aria-label="Muat Ulang Sinkronisasi"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Muat Ulang</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition hover:opacity-85 lg:hidden"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-primary)',
            }}
            aria-label={`Ubah tema ke ${isDark ? 'Terang' : 'Gelap'}`}
          >
            {isDark ? (
              <Moon className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Compact Mobile Navigation Strip */}
      <div
        className="flex items-center justify-between gap-2 overflow-x-auto border-t px-4 py-2 text-xs lg:hidden"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <nav aria-label="Navigasi Mobile" className="flex shrink-0 items-center gap-1">
          {(
            [
              { id: 'beranda', label: 'Beranda' },
              { id: 'audit', label: 'Proyek & Audit' },
              { id: 'matrix', label: 'Matriks Sheet' },
            ] as Array<{ id: MonitorView; label: string }>
          ).map((item) => {
            const isAct = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className="cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition"
                style={{
                  backgroundColor: isAct ? 'var(--accent-blue)' : 'var(--bg-subtle)',
                  color: isAct ? '#FFFFFF' : 'var(--ink-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          {DURATIONS.map((dur) => {
            const isAct = globalDuration === dur;
            return (
              <button
                key={dur}
                type="button"
                onClick={() => onChangeGlobalDuration(dur)}
                className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: isAct ? 'var(--bg-surface-solid)' : 'transparent',
                  color: isAct ? 'var(--ink-primary)' : 'var(--ink-muted)',
                }}
              >
                {dur}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};

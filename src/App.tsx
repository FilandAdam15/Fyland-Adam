import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { AddKpiModal } from './components/AddKpiModal';
import { AuditPortfolioView } from './components/AuditPortfolioView';
import { CsvLinksModal } from './components/CsvLinksModal';
import { KpiDetailDrawer } from './components/KpiDetailDrawer';
import { KpiMountainSection } from './components/KpiMountainSection';
import { KpiSpreadsheetTable } from './components/KpiSpreadsheetTable';
import { MonitorHeader } from './components/MonitorHeader';
import { MonitorSidebar } from './components/MonitorSidebar';
import { PulseStrip } from './components/PulseStrip';
import { TeamPortraitStrip } from './components/TeamPortraitStrip';
import { fetchOriginalAssetSheet, getInitialFallbackSheet } from './data/defaultSheet';
import {
  CsvFeedsConfig,
  DurationGranularity,
  FeedDiagnostic,
  KpiEvalStatus,
  KpiRow,
  KpiStatus,
  MonitorView,
  ProjectItem,
  TrackerSheet,
  UnitPeriod,
} from './types/kpi';
import {
  collectSheetAnomalies,
  computeSummaryStats,
  detectSmartHeaderRow,
  evaluateAutoStatus,
  normalizeGoogleSheetCsvUrl,
  parseCsvMatrix,
  parseProjectsAndTasks,
  parseTrackerCsv,
  recalculateKpiRow,
} from './utils/kpiEngine';

const STORAGE_KEY_SHEET = 'fish_n_kids_kpi_sheet_v1';
const STORAGE_KEY_CSV = 'fnk_csv_urls_v1';
const STORAGE_KEY_THEME = 'fnk_theme_v1';

const EMPTY_FEEDS: CsvFeedsConfig = {
  kpiTracker: '',
  masterProjects: '',
  onGoingProjects: '',
  filteredTasks: '',
};

function loadInitialSheet(): TrackerSheet {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_SHEET);
    if (saved) {
      const parsed = JSON.parse(saved) as TrackerSheet;
      if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
        return {
          ...parsed,
          summary: computeSummaryStats(parsed.rows),
        };
      }
    }
  } catch {
    // ignore storage errors and fall back to baseline sheet
  }
  return getInitialFallbackSheet();
}

function loadSavedCsvUrls(): CsvFeedsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CSV);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CsvFeedsConfig>;
      return {
        kpiTracker: parsed.kpiTracker || '',
        masterProjects: parsed.masterProjects || '',
        onGoingProjects: parsed.onGoingProjects || '',
        filteredTasks: parsed.filteredTasks || '',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...EMPTY_FEEDS };
}

function formatSyncTimestamp(isoOrDate: Date | string): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return 'Tersinkron';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${dd} ${months[d.getMonth()]} ${d.getFullYear()} · ${hh}:${mm}`;
}

export default function App() {
  const [sheet, setSheet] = useState<TrackerSheet>(() => loadInitialSheet());
  const [manualStatuses, setManualStatuses] = useState<Record<string, KpiStatus>>(() => {
    const initial = loadInitialSheet();
    const map: Record<string, KpiStatus> = {};
    for (const r of initial.rows) map[r.id] = r.status;
    return map;
  });
  const [autoStatusEnabled, setAutoStatusEnabled] = useState(false);

  // Operational Monitor UI state
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) === 'dark';
    } catch {
      return false;
    }
  });
  const [activeView, setActiveView] = useState<MonitorView>('beranda');
  const [division, setDivision] = useState<string>('Semua');
  const [kpiStatusFilter, setKpiStatusFilter] = useState<KpiEvalStatus | 'Semua'>('Semua');
  const [globalDuration, setGlobalDuration] = useState<DurationGranularity>('Weekly');
  const [perKpiDuration, setPerKpiDuration] = useState<Record<string, DurationGranularity>>({});

  // Matrix filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<UnitPeriod | 'All'>('All');
  const [selectedMatrixStatus, setSelectedMatrixStatus] = useState<KpiStatus | 'All'>('All');

  // External CSV feeds + Projects/Tasks state
  const [csvUrls, setCsvUrls] = useState<CsvFeedsConfig>(() => loadSavedCsvUrls());
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [tasks, setTasks] = useState<ProjectItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [diagnostics, setDiagnostics] = useState<Record<keyof CsvFeedsConfig, FeedDiagnostic>>({
    kpiTracker: {
      status: 'Terhubung',
      headerRow: 6,
      rowCount: 13,
      error: '',
    },
    masterProjects: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
    onGoingProjects: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
    filteredTasks: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
  });

  // Modals, Drawer, Toast
  const [inspectedKpiId, setInspectedKpiId] = useState<string | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Apply light/dark root class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('light', !isDark);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage write errors
    }
  }, [isDark]);

  // Persist KPI sheet changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SHEET, JSON.stringify(sheet));
    } catch {
      // ignore quota errors
    }
  }, [sheet]);

  // Fetch single Google Sheet / CSV feed
  const fetchCsvText = useCallback(async (url: string) => {
    const cleanUrl = normalizeGoogleSheetCsvUrl(url);
    if (!cleanUrl) return null;
    const cacheBuster = (cleanUrl.includes('?') ? '&' : '?') + '_t=' + Date.now();
    const res = await fetch(cleanUrl + cacheBuster, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${res.statusText || 'Gagal mengakses URL'})`);
    }
    const text = await res.text();
    if (/^\s*<!doctype html/i.test(text) || /<html/i.test(text.slice(0, 300))) {
      throw new Error('URL mengembalikan halaman HTML, bukan CSV. Pastikan Sheet dipublikasikan sebagai .csv.');
    }
    return text;
  }, []);

  const syncRemoteFeeds = useCallback(
    async (urls: CsvFeedsConfig, notifyUser = false) => {
      const hasAnyRemote = Object.values(urls).some((u) => u.trim() !== '');
      if (!hasAnyRemote) {
        // Refresh baseline attached asset if no localStorage edits exist, or re-read attached sheet when requested
        if (notifyUser) {
          setIsSyncing(true);
          try {
            const baseline = await fetchOriginalAssetSheet();
            setSheet(baseline);
            const map: Record<string, KpiStatus> = {};
            for (const r of baseline.rows) map[r.id] = r.status;
            setManualStatuses(map);
            setDiagnostics((prev) => ({
              ...prev,
              kpiTracker: {
                status: 'Terhubung',
                headerRow: 6,
                rowCount: baseline.rows.length,
                error: '',
              },
            }));
            showToast(`Disinkronkan dengan ${baseline.sourceLabel} (${baseline.rows.length} KPI)`);
          } catch {
            showToast('Menggunakan data sheet lokal Fish n Kids');
          } finally {
            setIsSyncing(false);
          }
        }
        return;
      }

      setIsSyncing(true);
      const nextDiag: Record<keyof CsvFeedsConfig, FeedDiagnostic> = {
        kpiTracker: diagnostics.kpiTracker,
        masterProjects: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
        onGoingProjects: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
        filteredTasks: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
      };

      try {
        // 1. KPI Tracker URL if configured
        if (urls.kpiTracker.trim()) {
          try {
            const text = await fetchCsvText(urls.kpiTracker);
            if (text) {
              const parsed = parseTrackerCsv(text, 'Google Sheet CSV');
              if (parsed.rows.length === 0) {
                throw new Error('Tidak ditemukan baris KPI Indicator pada CSV');
              }
              setSheet(parsed);
              const map: Record<string, KpiStatus> = {};
              for (const r of parsed.rows) map[r.id] = r.status;
              setManualStatuses(map);
              nextDiag.kpiTracker = {
                status: 'Terhubung',
                headerRow: 6,
                rowCount: parsed.rows.length,
                error: '',
              };
            }
          } catch (err) {
            nextDiag.kpiTracker = {
              status: 'Gagal',
              headerRow: null,
              rowCount: 0,
              error: err instanceof Error ? err.message : 'Gagal memuat KPI Tracker CSV',
            };
          }
        }

        // 2-4. Project & Task tabs
        const loadProjectFeed = async (
          key: 'masterProjects' | 'onGoingProjects' | 'filteredTasks',
          keywords: string[],
        ): Promise<Record<string, string>[]> => {
          const url = urls[key];
          if (!url.trim()) return [];
          try {
            const text = await fetchCsvText(url);
            if (!text) return [];
            const matrix = parseCsvMatrix(text);
            const { headerIndex, dataRows } = detectSmartHeaderRow(matrix, keywords);
            nextDiag[key] = {
              status: 'Terhubung',
              headerRow: headerIndex + 1,
              rowCount: dataRows.length,
              error: '',
            };
            return dataRows;
          } catch (err) {
            nextDiag[key] = {
              status: 'Gagal',
              headerRow: null,
              rowCount: 0,
              error: err instanceof Error ? err.message : 'Gagal memuat CSV',
            };
            return [];
          }
        };

        const [masterRows, ongoingRows, taskRows] = await Promise.all([
          loadProjectFeed('masterProjects', ['project', 'status', 'division', 'pic']),
          loadProjectFeed('onGoingProjects', ['project', 'start', 'deadline', 'pic']),
          loadProjectFeed('filteredTasks', ['task', 'project', 'pic', 'status']),
        ]);

        if (masterRows.length > 0 || ongoingRows.length > 0 || taskRows.length > 0) {
          const parsedPT = parseProjectsAndTasks(masterRows, ongoingRows, taskRows);
          setProjects(parsedPT.projects);
          setTasks(parsedPT.tasks);
        }

        setDiagnostics(nextDiag);
        if (notifyUser) {
          showToast('Data CSV berhasil diperbarui');
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [diagnostics.kpiTracker, fetchCsvText, showToast],
  );

  // Initial mount: hydrate from attached Fish_n_Kids_-_KPI_Monitoring CSV asset if no localStorage edits, and sync any saved CSV URLs
  useEffect(() => {
    const hasSavedSheet = Boolean(localStorage.getItem(STORAGE_KEY_SHEET));
    if (!hasSavedSheet) {
      fetchOriginalAssetSheet()
        .then((assetSheet) => {
          setSheet(assetSheet);
          const statusMap: Record<string, KpiStatus> = {};
          for (const r of assetSheet.rows) statusMap[r.id] = r.status;
          setManualStatuses(statusMap);
          setDiagnostics((prev) => ({
            ...prev,
            kpiTracker: {
              status: 'Terhubung',
              headerRow: 6,
              rowCount: assetSheet.rows.length,
              error: '',
            },
          }));
        })
        .catch(() => {
          // Fallback sheet already loaded synchronously
        });
    }

    const savedUrls = loadSavedCsvUrls();
    if (Object.values(savedUrls).some((u) => u.trim() !== '')) {
      void syncRemoteFeeds(savedUrls, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applySheetUpdate = useCallback((updater: (prev: TrackerSheet) => TrackerSheet) => {
    setSheet((prev) => {
      const next = updater(prev);
      return {
        ...next,
        summary: computeSummaryStats(next.rows),
        lastSyncedAt: new Date().toISOString(),
      };
    });
  }, []);

  const handleToggleAutoStatus = () => {
    const nextAuto = !autoStatusEnabled;
    setAutoStatusEnabled(nextAuto);
    applySheetUpdate((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => ({
        ...r,
        status: nextAuto ? evaluateAutoStatus(r.percentageValue) : (manualStatuses[r.id] ?? r.status),
      })),
    }));
  };

  const handleUpdateWeeklyCell = (kpiId: string, slotKey: string, value: number | null) => {
    applySheetUpdate((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => {
        if (r.id !== kpiId) return r;
        const updated = recalculateKpiRow(
          {
            ...r,
            weeklyValues: { ...r.weeklyValues, [slotKey]: value },
          },
          prev.months,
          prev.weekSlots,
        );
        if (autoStatusEnabled) {
          updated.status = evaluateAutoStatus(updated.percentageValue);
        }
        return updated;
      }),
    }));
  };

  const handleUpdateTarget = (kpiId: string, newTargetRaw: string, newTargetVal: number | null) => {
    applySheetUpdate((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => {
        if (r.id !== kpiId) return r;
        const updated = recalculateKpiRow(
          {
            ...r,
            targetRaw: newTargetRaw,
            targetValue: newTargetVal,
          },
          prev.months,
          prev.weekSlots,
        );
        if (autoStatusEnabled) {
          updated.status = evaluateAutoStatus(updated.percentageValue);
        }
        return updated;
      }),
    }));
  };

  const handleUpdateStatus = (kpiId: string, newStatus: KpiStatus) => {
    setManualStatuses((prev) => ({ ...prev, [kpiId]: newStatus }));
    applySheetUpdate((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => (r.id === kpiId ? { ...r, status: newStatus } : r)),
    }));
  };

  const handleApplyTrackerSheet = (nextSheet: TrackerSheet) => {
    const statusMap: Record<string, KpiStatus> = {};
    for (const r of nextSheet.rows) statusMap[r.id] = r.status;
    setManualStatuses(statusMap);
    setAutoStatusEnabled(false);
    setSheet(nextSheet);
    setDiagnostics((prev) => ({
      ...prev,
      kpiTracker: {
        status: 'Terhubung',
        headerRow: 6,
        rowCount: nextSheet.rows.length,
        error: '',
      },
    }));
    showToast(`Berhasil sinkronisasi ${nextSheet.rows.length} indikator dari ${nextSheet.sourceLabel}`);
  };

  const handleUploadProjectCsv = (
    feedKey: 'masterProjects' | 'onGoingProjects' | 'filteredTasks',
    csvText: string,
  ) => {
    const matrix = parseCsvMatrix(csvText);
    const { headerIndex, dataRows } = detectSmartHeaderRow(matrix, [
      'project',
      'task',
      'status',
      'division',
      'pic',
    ]);
    const parsedPT = parseProjectsAndTasks(
      feedKey === 'masterProjects' ? dataRows : [],
      feedKey === 'onGoingProjects' ? dataRows : [],
      feedKey === 'filteredTasks' ? dataRows : [],
    );
    setProjects(parsedPT.projects);
    setTasks(parsedPT.tasks);
    setDiagnostics((prev) => ({
      ...prev,
      [feedKey]: {
        status: 'Terhubung',
        headerRow: headerIndex + 1,
        rowCount: dataRows.length,
        error: '',
      },
    }));
    showToast(`Berhasil memuat ${dataRows.length} baris proyek dari CSV`);
  };

  const handleRestoreOriginalSheet = async () => {
    localStorage.removeItem(STORAGE_KEY_SHEET);
    try {
      const baseline = await fetchOriginalAssetSheet();
      handleApplyTrackerSheet(baseline);
    } catch {
      handleApplyTrackerSheet(getInitialFallbackSheet());
    }
  };

  const handleSaveCsvUrls = (nextUrls: CsvFeedsConfig) => {
    setCsvUrls(nextUrls);
    try {
      localStorage.setItem(STORAGE_KEY_CSV, JSON.stringify(nextUrls));
    } catch {
      // ignore storage errors
    }
    void syncRemoteFeeds(nextUrls, true);
  };

  const handleClearCsvUrls = () => {
    setCsvUrls({ ...EMPTY_FEEDS });
    setProjects([]);
    setTasks([]);
    try {
      localStorage.removeItem(STORAGE_KEY_CSV);
    } catch {
      // ignore
    }
    setDiagnostics((prev) => ({
      ...prev,
      masterProjects: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
      onGoingProjects: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
      filteredTasks: { status: 'Belum Diatur', headerRow: null, rowCount: 0, error: '' },
    }));
    showToast('Tautan Google Sheet eksternal dihapus — menampilkan sheet Fish n Kids terpasang');
  };

  const handleCreateKpi = (
    draft: Omit<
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
  ) => {
    const id = `kpi-${Date.now()}-${draft.indicator.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const code = `KPI-${String(sheet.rows.length + 1).padStart(2, '0')}`;
    const newRow = recalculateKpiRow(
      {
        ...draft,
        id,
        code,
        achievementRawSheet: '',
        isFormulaAnomaly: false,
        achievementDisplay: '',
        achievementValue: null,
        prevPeriodDisplay: '',
        prevPeriodValue: null,
        currentPeriodDisplay: '',
        currentPeriodValue: null,
        improvementFlowDisplay: '',
        improvementFlowPct: null,
        percentageDisplay: '',
        percentageValue: null,
      },
      sheet.months,
      sheet.weekSlots,
    );
    setManualStatuses((prev) => ({ ...prev, [id]: newRow.status }));
    applySheetUpdate((prev) => ({
      ...prev,
      rows: [...prev.rows, newRow],
    }));
    showToast(`Menambahkan "${newRow.indicator}" ke matriks KPI`);
  };

  const anomalies = useMemo(
    () => collectSheetAnomalies(sheet.rows, projects),
    [sheet.rows, projects],
  );

  const inspectedKpi = useMemo(
    () => sheet.rows.find((r) => r.id === inspectedKpiId) ?? null,
    [sheet.rows, inspectedKpiId],
  );

  const hasProjectFeeds =
    diagnostics.masterProjects.status === 'Terhubung' ||
    diagnostics.onGoingProjects.status === 'Terhubung' ||
    diagnostics.filteredTasks.status === 'Terhubung';

  const connectedFeedsCount = Object.values(diagnostics).filter(
    (d) => d.status === 'Terhubung',
  ).length;

  const syncStatusText = `${sheet.sourceLabel} · ${sheet.rows.length} Indikator · ${formatSyncTimestamp(sheet.lastSyncedAt)}`;

  const matrixPic = division === 'Semua' ? 'All' : division;

  return (
    <div id="top" className="fnk-ambient-canvas relative min-h-screen overflow-x-clip lg:p-4 xl:p-5">
      {/* Ambient Light & Glass Orbs refracted behind the frosted shell */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {!isDark ? (
          <>
            {/* Dark Blue -> Soft Blue ocean glass orb top-right */}
            <div
              className="absolute -top-20 right-[8%] h-[340px] w-[340px] rounded-full opacity-85"
              style={{
                background:
                  'radial-gradient(circle at 32% 30%, #E0F2FE 0%, #38BDF8 36%, #1D4ED8 74%, #0B2447 100%)',
                boxShadow:
                  'inset -18px -22px 45px rgba(11, 36, 71, 0.42), inset 16px 16px 32px rgba(255, 255, 255, 0.78), 0 24px 60px rgba(29, 78, 216, 0.26)',
                filter: 'blur(2px)',
              }}
            />
            {/* Soft Orange -> Soft Yellow sunset glass orb bottom-left */}
            <div
              className="absolute -bottom-24 left-[4%] h-[310px] w-[310px] rounded-full opacity-82"
              style={{
                background:
                  'radial-gradient(circle at 34% 32%, #FEF9C3 0%, #FDBA74 44%, #F97316 84%, #C2410C 100%)',
                boxShadow:
                  'inset -14px -18px 36px rgba(154, 52, 18, 0.30), inset 14px 14px 28px rgba(255, 255, 255, 0.72)',
                filter: 'blur(3px)',
              }}
            />
            {/* Soft Blue center-top diffusion */}
            <div
              className="absolute top-[34%] left-[38%] h-[420px] w-[420px] -translate-x-1/2 rounded-full opacity-50"
              style={{
                background:
                  'radial-gradient(circle, rgba(125, 211, 252, 0.62) 0%, rgba(186, 230, 253, 0.35) 55%, transparent 75%)',
                filter: 'blur(54px)',
              }}
            />
            {/* Soft Yellow & Soft Orange lower-right warm diffusion */}
            <div
              className="absolute right-[16%] bottom-[10%] h-[380px] w-[380px] rounded-full opacity-52"
              style={{
                background:
                  'radial-gradient(circle, rgba(254, 240, 138, 0.55) 0%, rgba(253, 186, 116, 0.38) 55%, transparent 76%)',
                filter: 'blur(56px)',
              }}
            />
          </>
        ) : (
          <>
            {/* Soft Orange & Soft Yellow warm light bleed behind dark blue glass */}
            <div
              className="absolute -top-28 -right-12 h-[460px] w-[460px] rounded-full opacity-75"
              style={{
                background:
                  'radial-gradient(circle at 45% 45%, rgba(253, 224, 71, 0.58) 0%, rgba(251, 146, 60, 0.44) 45%, rgba(194, 65, 12, 0.16) 72%, transparent 82%)',
                filter: 'blur(46px)',
              }}
            />
            {/* Soft Blue ocean refraction */}
            <div
              className="absolute top-[34%] left-[12%] h-[400px] w-[400px] rounded-full opacity-55"
              style={{
                background:
                  'radial-gradient(circle, rgba(56, 189, 248, 0.44) 0%, rgba(29, 78, 216, 0.28) 55%, transparent 78%)',
                filter: 'blur(56px)',
              }}
            />
            {/* Warm Soft Orange lower glow */}
            <div
              className="absolute -bottom-24 right-[24%] h-[340px] w-[340px] rounded-full opacity-45"
              style={{
                background:
                  'radial-gradient(circle, rgba(251, 146, 60, 0.36) 0%, rgba(250, 204, 21, 0.20) 55%, transparent 76%)',
                filter: 'blur(54px)',
              }}
            />
          </>
        )}
      </div>

      <div className="glass-shell relative z-10 mx-auto flex min-h-screen w-full max-w-[1480px] overflow-x-clip lg:min-h-[calc(100vh-2.5rem)] lg:overflow-hidden lg:rounded-[30px]">
        <MonitorSidebar
          activeView={activeView}
          onChangeView={setActiveView}
          division={division}
          onChangeDivision={setDivision}
          rows={sheet.rows}
          connectedFeedsCount={connectedFeedsCount}
          isSyncing={isSyncing}
          isDark={isDark}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onOpenCsvModal={() => setIsCsvModalOpen(true)}
          onReloadSync={() => void syncRemoteFeeds(csvUrls, true)}
          onToggleTheme={() => setIsDark((d) => !d)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <MonitorHeader
            activeView={activeView}
            onChangeView={setActiveView}
            globalDuration={globalDuration}
            onChangeGlobalDuration={(dur) => {
              setGlobalDuration(dur);
              setPerKpiDuration({});
            }}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            syncStatusText={syncStatusText}
            isSyncing={isSyncing}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            onOpenCsvModal={() => setIsCsvModalOpen(true)}
            onReloadSync={() => void syncRemoteFeeds(csvUrls, true)}
            onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          />

          <main className="w-full flex-1 space-y-5 px-4 pt-5 pb-12 sm:px-6">
        {activeView === 'beranda' && (
          <>
            <PulseStrip rows={sheet.rows} projects={projects} division={division} />

            <TeamPortraitStrip
              division={division}
              projects={projects}
              tasks={tasks}
              kpis={sheet.rows}
              hasProjectFeeds={hasProjectFeeds}
              onInspectKpi={(id) => setInspectedKpiId(id)}
              onOpenCsvModal={() => setIsCsvModalOpen(true)}
            />

            <KpiMountainSection
              rows={sheet.rows}
              months={sheet.months}
              weekSlots={sheet.weekSlots}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              division={division}
              onChangeDivision={setDivision}
              kpiStatusFilter={kpiStatusFilter}
              onChangeKpiStatusFilter={setKpiStatusFilter}
              globalDuration={globalDuration}
              onChangeGlobalDuration={(dur) => {
                setGlobalDuration(dur);
                setPerKpiDuration({});
              }}
              perKpiDuration={perKpiDuration}
              onChangeSingleDuration={(id, dur) =>
                setPerKpiDuration((prev) => ({ ...prev, [id]: dur }))
              }
              onInspectKpi={(id) => setInspectedKpiId(id)}
            />
          </>
        )}

        {activeView === 'audit' && (
          <AuditPortfolioView
            diagnostics={diagnostics}
            anomalies={anomalies}
            projects={projects}
            division={division}
            onChangeDivision={setDivision}
            onOpenCsvModal={() => setIsCsvModalOpen(true)}
          />
        )}

        {activeView === 'matrix' && (
          <section className="space-y-4">
            <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <h2 className="font-heading text-[17px] font-bold">
                  Matriks Kontrol KPI Mingguan &amp; Bulanan (Dec 2026 – Nov 2031)
                </h2>
                <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
                  Klik sel mingguan atau target untuk mengedit langsung — seluruh grafik &amp; Pulse otomatis terhitung ulang
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-blue)' }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah KPI</span>
              </button>
            </div>

            <KpiSpreadsheetTable
              rows={sheet.rows}
              months={sheet.months}
              weekSlots={sheet.weekSlots}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedPic={matrixPic}
              onPicChange={(pic) => setDivision(pic === 'All' ? 'Semua' : pic)}
              selectedPeriod={selectedPeriod}
              onPeriodChange={setSelectedPeriod}
              selectedStatus={selectedMatrixStatus}
              onStatusFilterChange={setSelectedMatrixStatus}
              autoStatusEnabled={autoStatusEnabled}
              onToggleAutoStatus={handleToggleAutoStatus}
              onUpdateWeeklyCell={handleUpdateWeeklyCell}
              onUpdateTarget={handleUpdateTarget}
              onUpdateStatus={handleUpdateStatus}
              onInspectKpi={(id) => setInspectedKpiId(id)}
              onResetFilters={() => {
                setSearchQuery('');
                setDivision('Semua');
                setSelectedPeriod('All');
                setSelectedMatrixStatus('All');
              }}
            />
          </section>
        )}
          </main>
        </div>
      </div>

      <KpiDetailDrawer
        kpi={inspectedKpi}
        months={sheet.months}
        weekSlots={sheet.weekSlots}
        autoStatusEnabled={autoStatusEnabled}
        onClose={() => setInspectedKpiId(null)}
        onUpdateWeeklyCell={handleUpdateWeeklyCell}
        onUpdateStatus={handleUpdateStatus}
      />

      <CsvLinksModal
        isOpen={isCsvModalOpen}
        csvUrls={csvUrls}
        currentSheet={sheet}
        onClose={() => setIsCsvModalOpen(false)}
        onSaveUrls={handleSaveCsvUrls}
        onClearUrls={handleClearCsvUrls}
        onApplyTrackerSheet={handleApplyTrackerSheet}
        onUploadProjectCsv={handleUploadProjectCsv}
        onRestoreOriginalSheet={() => void handleRestoreOriginalSheet()}
      />

      <AddKpiModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCreateKpi={handleCreateKpi}
      />

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-lg"
          style={{ backgroundColor: '#111827' }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

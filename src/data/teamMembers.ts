import { TeamMember } from '../types/kpi';

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'EMP-01',
    name: 'Melvin Octavilano Adam',
    division: 'Sales',
    aliases: ['melvin', 'melvin octavilano', 'melvin octavilano adam', 'emp-01'],
    bg: '#DBEAFE',
    skin: '#F5CBA7',
    hair: '#1E293B',
    shirt: '#2563EB',
    glasses: true,
    hairStyle: 'shortPart',
  },
  {
    id: 'EMP-02',
    name: 'Anis Rismayanti',
    division: 'Sales',
    aliases: ['anis', 'anis rismayanti', 'emp-02'],
    bg: '#D1FAE5',
    skin: '#E6B89C',
    hair: '#1E293B',
    shirt: '#059669',
    glasses: false,
    hairStyle: 'hijabSage',
  },
  {
    id: 'EMP-03',
    name: 'Siti Sariah',
    division: 'Sales',
    aliases: ['siti', 'siti sariah', 'sariah', 'emp-03'],
    bg: '#EDE9FE',
    skin: '#F8D5B8',
    hair: '#292524',
    shirt: '#7C3AED',
    glasses: true,
    hairStyle: 'bobCut',
  },
  {
    id: 'EMP-04',
    name: 'Febrianti Putri',
    division: 'Marketing',
    aliases: ['febri', 'febrianti', 'febrianti putri', 'emp-04'],
    bg: '#FCE7F3',
    skin: '#F5CBA7',
    hair: '#1F2937',
    shirt: '#DB2777',
    glasses: false,
    hairStyle: 'longWave',
  },
  {
    id: 'EMP-05',
    name: 'Tuti',
    division: 'Marketing',
    aliases: ['tuti', 'emp-05'],
    bg: '#FEF3C7',
    skin: '#E0AC8B',
    hair: '#111827',
    shirt: '#D97706',
    glasses: false,
    hairStyle: 'hijabCream',
  },
  {
    id: 'EMP-06',
    name: 'Karima Fakhral',
    division: 'Marketing',
    aliases: ['karima', 'karima fakhral', 'emp-06'],
    bg: '#E0F2FE',
    skin: '#F3C6A5',
    hair: '#1E293B',
    shirt: '#0284C7',
    glasses: false,
    hairStyle: 'bunUp',
  },
  {
    id: 'EMP-07',
    name: 'Yoliska',
    division: 'Production',
    aliases: ['yoliska', 'emp-07'],
    bg: '#FFEDD5',
    skin: '#F8D5B8',
    hair: '#3B2314',
    shirt: '#EA580C',
    glasses: false,
    hairStyle: 'hijabCream',
  },
];

export const EMP_MAP: Record<string, TeamMember> = Object.fromEntries(
  TEAM_MEMBERS.map((m) => [m.id, m]),
);

export function normalizeEmployeeId(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const clean = String(raw).trim().toLowerCase();
  if (!clean) return null;
  for (const emp of TEAM_MEMBERS) {
    if (
      emp.id.toLowerCase() === clean ||
      emp.name.toLowerCase() === clean ||
      emp.aliases.includes(clean)
    ) {
      return emp.id;
    }
  }
  for (const emp of TEAM_MEMBERS) {
    if (emp.aliases.some((a) => clean.includes(a))) {
      return emp.id;
    }
  }
  return null;
}

export function parseTeamList(raw: string | undefined | null): { ids: string[]; label: string } {
  if (!raw) return { ids: [], label: '' };
  const clean = String(raw).trim();
  if (!clean) return { ids: [], label: '' };
  if (/^all\b/i.test(clean) || /^semua\b/i.test(clean)) {
    return { ids: TEAM_MEMBERS.map((m) => m.id), label: 'All (7)' };
  }
  const parts = clean
    .split(/[,;/&|\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const ids: string[] = [];
  for (const part of parts) {
    const id = normalizeEmployeeId(part);
    if (id && !ids.includes(id)) ids.push(id);
  }
  return { ids, label: '' };
}

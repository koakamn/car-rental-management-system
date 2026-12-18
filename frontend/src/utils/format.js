export const DRIVER_DAILY_RATE = 25;

export const money = (n) =>
    '$' + Number(n || 0).toLocaleString('ru-RU', { maximumFractionDigits: 2 });

export const fmtDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' });
};

function parseISODateParts(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const [y, m, d] = iso.split('-').map(Number);
    return { y, m, d };
}

export const todayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

export const addDaysISO = (iso, days) => {
    const parts = parseISODateParts(iso);
    if (!parts) return '';
    const utc = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + days));
    return utc.toISOString().slice(0, 10);
};

export const daysBetween = (a, b) => {
    const pa = parseISODateParts(a);
    const pb = parseISODateParts(b);
    if (!pa || !pb) return 0;
    const ta = Date.UTC(pa.y, pa.m - 1, pa.d);
    const tb = Date.UTC(pb.y, pb.m - 1, pb.d);
    return Math.round((tb - ta) / 86400000);
};

export const maxDobFor18ISO = () => {
    const parts = parseISODateParts(todayISO());
    const targetYear = parts.y - 18;
    const isLeap = (targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0;
    const maxDay = parts.m === 2 && parts.d === 29 && !isLeap ? 28 : parts.d;
    return `${targetYear}-${String(parts.m).padStart(2, '0')}-${String(maxDay).padStart(2, '0')}`;
};

export const isAtLeast18 = (dobIso) => {
    const dob = parseISODateParts(dobIso);
    const now = parseISODateParts(todayISO());
    if (!dob || !now) return false;
    let years = now.y - dob.y;
    if (now.m < dob.m || (now.m === dob.m && now.d < dob.d)) {
        years -= 1;
    }
    return years >= 18;
};

export const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

export const parsePositiveInt = (value) => {
    const trimmed = String(value ?? '').trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isSafeInteger(n) && n >= 1 ? n : null;
};

export const hashCode = (str) => {
    let h = 0;
    for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return Math.abs(h);
};

/* Automotive Metallic Paint Palette */
const PALETTE = [
    ['#ff5e1a', '#d92626', 'Magma Orange'],
    ['#2563eb', '#06b6d4', 'Le Mans Blue'],
    ['#10b981', '#047857', 'British Racing Green'],
    ['#eab308', '#ca8a04', 'Speed Yellow'],
    ['#e11d48', '#9f1239', 'Rosso Corsa'],
    ['#94a3b8', '#475569', 'Liquid Titanium'],
    ['#8b5cf6', '#4f46e5', 'Ultraviolet GT'],
    ['#14b8a6', '#0f766e', 'Miami Teal'],
];

export const colorsFor = (seed) => PALETTE[hashCode(seed) % PALETTE.length];

export const initials = (name) =>
    String(name || '?')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() || '')
        .join('') || '?';

export const matchesQuery = (query, ...fields) => {
    const q = (query || '').trim().toLowerCase();
    if (!q) return true;
    return fields.some((f) => String(f ?? '').toLowerCase().includes(q));
};

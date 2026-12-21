import type { CalendarEventItem, CalendarStatus } from '../types.ts';

export function sanitizeExternalUrl(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  // Allow same-origin relative asset paths safely (no protocol-relative //)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'item';
}

export interface CalendarCell {
  dateKey: string; // YYYY-MM-DD
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEventItem[];
}

export function formatDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function buildCalendarMonthGrid(
  year: number,
  monthIndex: number,
  events: CalendarEventItem[],
  todayKey: string,
): CalendarCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstDayOfMonth.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const eventMap = new Map<string, CalendarEventItem[]>();
  for (const ev of events) {
    const startKey = ev.eventDate;
    const endKey = ev.endDate && ev.endDate >= ev.eventDate ? ev.endDate : ev.eventDate;
    // Populate each day spanned (cap range defensively at 62 days)
    const start = new Date(`${startKey}T00:00:00`);
    const end = new Date(`${endKey}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    const cursor = new Date(start);
    let safety = 0;
    while (cursor <= end && safety < 62) {
      const k = formatDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      const existing = eventMap.get(k) ?? [];
      existing.push(ev);
      eventMap.set(k, existing);
      cursor.setDate(cursor.getDate() + 1);
      safety += 1;
    }
  }

  const cells: CalendarCell[] = [];

  for (let i = startWeekday - 1; i >= 0; i -= 1) {
    const prevDate = new Date(year, monthIndex - 1, daysInPrevMonth - i);
    const key = formatDateKey(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate());
    cells.push({
      dateKey: key,
      dayNumber: prevDate.getDate(),
      inCurrentMonth: false,
      isToday: key === todayKey,
      events: eventMap.get(key) ?? [],
    });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = formatDateKey(year, monthIndex, d);
    cells.push({
      dateKey: key,
      dayNumber: d,
      inCurrentMonth: true,
      isToday: key === todayKey,
      events: eventMap.get(key) ?? [],
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const nextDate = new Date(year, monthIndex + 1, nextDay);
    const key = formatDateKey(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate());
    cells.push({
      dateKey: key,
      dayNumber: nextDate.getDate(),
      inCurrentMonth: false,
      isToday: key === todayKey,
      events: eventMap.get(key) ?? [],
    });
    nextDay += 1;
  }

  return cells;
}

export function redactCalendarEventForPublic(ev: CalendarEventItem): CalendarEventItem {
  if (!ev.isPublic) {
    return {
      id: ev.id,
      title: statusDisplayLabel(ev.status),
      eventDate: ev.eventDate,
      endDate: ev.endDate,
      status: ev.status === 'available' ? 'busy' : ev.status,
      publicSummary: 'Reserved schedule block',
      isPublic: false,
    };
  }
  return {
    id: ev.id,
    title: ev.title,
    eventDate: ev.eventDate,
    endDate: ev.endDate,
    status: ev.status,
    publicSummary: ev.publicSummary,
    isPublic: true,
  };
}

export function statusDisplayLabel(status: CalendarStatus): string {
  switch (status) {
    case 'available':
      return 'Available';
    case 'busy':
      return 'Busy';
    case 'scheduled':
      return 'Scheduled';
    case 'deadline':
      return 'Deadline';
    case 'consultation':
      return 'Consultation Open';
    default:
      return 'Scheduled';
  }
}

export interface InquiryValidationInput {
  clientName: string;
  clientEmail: string;
  serviceCategory: string;
  projectDescription: string;
  referenceLinks?: string;
}

export function validateInquiryInput(input: InquiryValidationInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.clientName.trim() || input.clientName.trim().length < 2) {
    errors.clientName = 'Please enter your full name (at least 2 characters).';
  }
  const email = input.clientEmail.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.clientEmail = 'Please enter a valid email address.';
  }
  if (!input.serviceCategory.trim()) {
    errors.serviceCategory = 'Please choose a service or engagement category.';
  }
  if (!input.projectDescription.trim() || input.projectDescription.trim().length < 15) {
    errors.projectDescription = 'Please share at least a brief description (15+ characters).';
  }
  if (input.referenceLinks?.trim()) {
    const tokens = input.referenceLinks
      .split(/[\s,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const bad = tokens.find((t) => !sanitizeExternalUrl(t));
    if (bad) {
      errors.referenceLinks = 'Reference links must use valid http:// or https:// URLs.';
    }
  }
  return errors;
}

export function formatPhpUnitPrice(value: string | number | null | undefined, currency = 'PHP'): string {
  if (value === null || value === undefined || value === '') return 'By inquiry';
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 'By inquiry';
  const prefix = currency === 'PHP' ? '₱' : `${currency} `;
  return `${prefix}${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.md',
]);

export function isAllowedUploadFilename(filename: string): boolean {
  const lower = filename.toLowerCase().trim();
  const dot = lower.lastIndexOf('.');
  if (dot <= 0) return false;
  return ALLOWED_UPLOAD_EXTENSIONS.has(lower.slice(dot));
}

export function getMonthLabel(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatDisplayDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

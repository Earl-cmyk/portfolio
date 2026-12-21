import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CalendarEventItem, CalendarStatus } from '../types.ts';
import {
  buildCalendarMonthGrid,
  formatDateKey,
  formatDisplayDate,
  getMonthLabel,
  statusDisplayLabel,
} from '../utils/portfolioLogic.ts';

interface CalendarViewProps {
  events: CalendarEventItem[];
  onOpenInquiry: (type: 'hire' | 'commission', category?: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_STYLE: Record<CalendarStatus, string> = {
  available: 'bg-blue-600/15 text-blue-800 dark:bg-blue-500/20 dark:text-blue-200',
  consultation: 'bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  scheduled: 'bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200',
  deadline: 'bg-red-500/15 text-red-800 dark:bg-red-500/20 dark:text-red-200',
  busy: 'bg-zinc-300/60 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
};

export function CalendarView({ events, onOpenInquiry }: CalendarViewProps) {
  const now = new Date();
  const todayKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const cells = useMemo(
    () => buildCalendarMonthGrid(viewYear, viewMonth, events, todayKey),
    [viewYear, viewMonth, events, todayKey],
  );

  const selectedCell = cells.find((c) => c.dateKey === selectedKey);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedKey(todayKey);
  };

  return (
    <div className="space-y-8">
      <header className="pb-6 border-b border-zinc-200 dark:border-zinc-800/80 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
            Availability Calendar
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl leading-relaxed">
            Public schedule view showing open windows, consultation hours, deadlines, and reserved
            blocks. Private appointment notes remain hidden to visitors.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenInquiry('commission')}
          className="px-4 py-2 rounded-md text-xs font-medium bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer whitespace-nowrap"
        >
          Request a date
        </button>
      </header>

      {/* Legend (with explicit text labels, no hue-only signaling) */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-600 dark:text-zinc-400">
        {(['available', 'consultation', 'scheduled', 'deadline', 'busy'] as CalendarStatus[]).map(
          (st) => (
            <span key={st} className="inline-flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_STYLE[st]}`}>
                {statusDisplayLabel(st)}
              </span>
            </span>
          ),
        )}
      </div>

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
          {/* Calendar Toolbar */}
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-display text-lg font-medium tracking-tight">
              {getMonthLabel(viewYear, viewMonth)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="w-8 h-8 flex items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={jumpToday}
                className="px-3 h-8 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="w-8 h-8 flex items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-medium text-zinc-500">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2.5 px-2 text-center">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {cells.map((cell) => {
              const selected = cell.dateKey === selectedKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedKey(cell.dateKey)}
                  aria-label={`${formatDisplayDate(cell.dateKey)} — ${cell.events.length} schedule entries`}
                  className={`min-h-[76px] sm:min-h-[92px] p-1.5 sm:p-2 border-b border-r border-zinc-100 dark:border-zinc-800/70 text-left align-top flex flex-col gap-1 transition-colors cursor-pointer ${
                    !cell.inCurrentMonth ? 'opacity-40' : ''
                  } ${
                    selected
                      ? 'bg-blue-600/8 dark:bg-blue-500/12 ring-1 ring-inset ring-blue-500/40'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/30'
                  }`}
                >
                  <span
                    className={`font-mono-num text-[11px] w-6 h-6 inline-flex items-center justify-center rounded-full ${
                      cell.isToday
                        ? 'bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] font-semibold'
                        : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  <div className="space-y-0.5 w-full min-w-0 overflow-hidden">
                    {cell.events.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        title={ev.title}
                        className={`text-[10px] leading-tight px-1.5 py-0.5 rounded truncate font-medium ${STATUS_STYLE[ev.status]}`}
                      >
                        {ev.status === 'consultation' ? 'Consult' : statusDisplayLabel(ev.status)}
                      </div>
                    ))}
                    {cell.events.length > 2 && (
                      <div className="text-[10px] text-zinc-500 px-1">
                        +{cell.events.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details Panel */}
        <aside className="xl:col-span-4 p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div>
            <p className="text-xs text-zinc-500">Selected date</p>
            <h3 className="font-display text-xl font-medium mt-0.5">
              {formatDisplayDate(selectedKey)}
            </h3>
          </div>

          {selectedCell && selectedCell.events.length > 0 ? (
            <ul className="space-y-3 pt-2">
              {selectedCell.events.map((ev) => (
                <li
                  key={ev.id}
                  className="p-4 rounded-lg bg-zinc-50 dark:bg-[#111215] border border-zinc-200 dark:border-zinc-800 space-y-1.5"
                >
                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_STYLE[ev.status]}`}>
                    {statusDisplayLabel(ev.status)}
                  </span>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-[#F0EFEA]">
                    {ev.title}
                  </p>
                  {ev.publicSummary && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {ev.publicSummary}
                    </p>
                  )}
                  {ev.endDate && ev.endDate !== ev.eventDate && (
                    <p className="font-mono-num text-[11px] text-zinc-500">
                      {formatDisplayDate(ev.eventDate)} – {formatDisplayDate(ev.endDate)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4 leading-relaxed">
              No scheduled entries posted for this date. Feel free to send a commission or
              consultation inquiry.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

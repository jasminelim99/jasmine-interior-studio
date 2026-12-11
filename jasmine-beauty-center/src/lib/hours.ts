import { formatTime, type DayHours } from '../../shared/types';

const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

const label = (h: DayHours) => (h.closed ? 'Closed' : `${formatTime(h.open)} – ${formatTime(h.close)}`);

/** Group consecutive days with identical hours: [["Tue – Sat", "10 am – 8 pm"], ...] */
export function summariseHours(hours: DayHours[]): [string, string][] {
  const groups: { days: number[]; text: string }[] = [];
  for (const d of ORDER) {
    const text = label(hours[d]);
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.days.push(d);
    else groups.push({ days: [d], text });
  }
  return groups.map((g) => [
    g.days.length > 1 ? `${SHORT[g.days[0]]} – ${SHORT[g.days[g.days.length - 1]]}` : SHORT[g.days[0]],
    g.text,
  ]);
}

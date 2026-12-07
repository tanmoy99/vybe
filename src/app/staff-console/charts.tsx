import { formatLocal } from "@/lib/time";

const dayLabel = (day: string, opts: Intl.DateTimeFormatOptions) => formatLocal(`${day}T12:00:00+10:00`, opts);

/** One series of daily counts: thin bars from a shared baseline, with the value on hover and a table for screen readers. */
export function DayBars({ days, unit }: { days: { day: string; value: number }[]; unit: string }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  const sum = days.reduce((s, d) => s + d.value, 0);
  const plural = (n: number) => `${n.toLocaleString()} ${unit}${n === 1 ? "" : "s"}`;
  return (
    <figure>
      <div className="flex items-baseline justify-between text-xs text-muted-foreground">
        <span>
          <span className="text-2xl font-semibold text-foreground tabular-nums">{sum.toLocaleString()}</span> in 30 days
        </span>
        <span className="tabular-nums">peak {max.toLocaleString()}</span>
      </div>
      <div className="relative mt-3 flex h-36 items-end gap-[2px] border-b border-ink/15" aria-hidden="true">
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-ink/8" />
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-[4px] bg-violet/80 transition-colors group-hover:bg-violet"
              style={{ height: d.value ? `${Math.max(3, (d.value / max) * 100)}%` : "0" }}
            />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-foreground px-2 py-1 text-[11px] whitespace-nowrap text-background shadow-lg group-hover:block">
              {dayLabel(d.day, { weekday: "short", day: "numeric", month: "short" })}: <b>{plural(d.value)}</b>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted-foreground" aria-hidden="true">
        <span>{dayLabel(days[0].day, { day: "numeric", month: "short" })}</span>
        <span>Today</span>
      </div>
      <table className="sr-only">
        <caption>{unit}s per day</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row">{d.day}</th>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Ranked horizontal bars with the count and share of members written out. */
export function BarList({ items, total }: { items: { name: string; n: number }[]; total: number }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No data yet.</p>;
  const max = Math.max(1, ...items.map((i) => i.n));
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.name} className="text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate">{i.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              <b className="font-medium text-foreground">{i.n.toLocaleString()}</b>
              {total > 0 && ` · ${Math.round((i.n / total) * 100)}%`}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/5" aria-hidden="true">
            <div className="h-full rounded-full bg-violet" style={{ width: `${(i.n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

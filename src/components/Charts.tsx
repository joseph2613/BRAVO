import { cx } from "./ui";

/** Barres horizontales : une ligne par qualité. */
export function QualityBars({ items, dark = false }: { items: { key: string; label: string; pct: number; count: number }[]; dark?: boolean }) {
  const max = Math.max(1, ...items.map((i) => i.pct));
  return (
    <ul className="grid gap-3">
      {items.map((q, i) => (
        <li key={q.key}>
          <div className="mb-1 flex items-baseline justify-between text-[14px]">
            <span className={cx("font-medium", i === 0 && "font-display font-bold")}>{q.label}</span>
            <span className={cx("tabular-nums", dark ? "text-white/60" : "text-muted")}>{q.pct} %</span>
          </div>
          <div className={cx("h-2.5 overflow-hidden rounded-full", dark ? "bg-white/10" : "bg-sand/70 ring-1 ring-ink")}>
            <div
              className={cx("h-full rounded-full transition-[width] duration-700", i === 0 ? "bg-tomato" : dark ? "bg-white/60" : "bg-ink")}
              style={{ width: `${(q.pct / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Petit histogramme vertical (14 derniers jours). */
export function MiniBars({
  data,
  value,
  dark = false,
  height = 64,
}: {
  data: { label: string; count: number; tips: number }[];
  value: "count" | "tips";
  dark?: boolean;
  height?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d[value]));
  return (
    <div className="flex items-end gap-[3px]" style={{ height }} aria-hidden>
      {data.map((d, i) => (
        <div key={i} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1">
          <div
            className={cx(
              "w-full rounded-[4px]",
              i === data.length - 1 ? "bg-tomato" : dark ? "bg-white/25" : "bg-ink/15",
            )}
            style={{ height: `${Math.max(4, (d[value] / max) * 100)}%` }}
          />
          <span className={cx("text-center text-[10px]", dark ? "text-white/40" : "text-muted")}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

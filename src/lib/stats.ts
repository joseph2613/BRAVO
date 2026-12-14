import { QUALITIES, type Feedback } from "./types";
import { isThisMonth } from "./format";

export function computeStats(list: Feedback[]) {
  const visible = list.filter((f) => !f.hidden);
  const n = visible.length;
  const avg = n ? visible.reduce((s, f) => s + f.rating, 0) / n : 0;
  const recommend = n ? Math.round((visible.filter((f) => f.rating >= 4).length / n) * 100) : 0;
  const month = list.filter((f) => isThisMonth(f.created_at));
  const tipsMonth = month.reduce((s, f) => s + (f.tip_status === "failed" ? 0 : f.tip_cents), 0);
  const tipsTotal = list.reduce((s, f) => s + (f.tip_status === "failed" ? 0 : f.tip_cents), 0);
  const qualities = QUALITIES.map((q) => {
    const count = visible.filter((f) => f.qualities.includes(q.key)).length;
    return { ...q, count, pct: n ? Math.round((count / n) * 100) : 0 };
  }).sort((a, b) => b.count - a.count);
  return { count: n, avg, recommend, monthCount: month.length, tipsMonth, tipsTotal, qualities };
}

/** Nombre d'interactions par jour sur les `days` derniers jours (du plus ancien au plus récent). */
export function perDay(list: Feedback[], days = 14) {
  const out: { label: string; count: number; tips: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const items = list.filter((f) => {
      const t = new Date(f.created_at);
      return t >= d && t < next;
    });
    out.push({
      label: d.toLocaleDateString("fr-FR", { weekday: "narrow" }),
      count: items.length,
      tips: items.reduce((s, f) => s + f.tip_cents, 0),
    });
  }
  return out;
}

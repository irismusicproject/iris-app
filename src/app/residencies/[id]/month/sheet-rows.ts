import type { CardSession } from "./session-card";

// The schedule sheet's rows (D21, docs/SCHEDULE-SHEET.md), grouped exactly as
// the partner calendar groups them (src/shared/domain/calendar.ts):
// "Special events", then one block per weekly or monthly program (by weekday,
// then time) with a blank row between, then other one-time dates.

export type SheetDateRow = {
  kind: "date";
  card: CardSession;
  /** "calc": calculated by the workbook (grey). "typed": typed by hand (white). */
  dayRole: "calc" | "typed";
  /** "block-first": the block's Time, set on the weekly program (pale yellow). */
  timeRole: "block-first" | "calc" | "typed";
};
export type SheetRow = SheetDateRow | { kind: "section"; label: string } | { kind: "blank" };

export type SheetInput = {
  id: string;
  series_id: string | null;
  starts_at: string;
  is_special_event: boolean;
  series: { weekdays: number[]; start_time: string | null } | null;
};

export function sheetRows<S extends SheetInput>(sessions: S[], siteName: string, toCard: (s: S, withWeekday: boolean) => CardSession): SheetRow[] {
  const sorted = [...sessions].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const special = sorted.filter((s) => s.is_special_event);
  const bySeries = new Map<string, S[]>();
  for (const s of sorted.filter((x) => !x.is_special_event && x.series_id)) bySeries.set(s.series_id!, [...(bySeries.get(s.series_id!) ?? []), s]);
  const blocks = [...bySeries.values()].sort((a, b) => {
    const wa = Math.min(...(a[0].series?.weekdays ?? [9])), wb = Math.min(...(b[0].series?.weekdays ?? [9]));
    return wa - wb || (a[0].series?.start_time ?? "99").localeCompare(b[0].series?.start_time ?? "99");
  });
  const others = sorted.filter((s) => !s.is_special_event && !s.series_id);

  const rows: SheetRow[] = [{ kind: "section", label: "Special events" }];
  for (const s of special) rows.push({ kind: "date", card: toCard(s, false), dayRole: "typed", timeRole: "typed" });
  rows.push({ kind: "blank" }, { kind: "section", label: `Regular programming, ${siteName}` });
  blocks.forEach((b, i) => {
    if (i > 0) rows.push({ kind: "blank" });
    b.forEach((s, j) => rows.push({ kind: "date", card: toCard(s, true), dayRole: "calc", timeRole: j === 0 ? "block-first" : "calc" }));
  });
  if (others.length) {
    if (blocks.length) rows.push({ kind: "blank" });
    for (const s of others) rows.push({ kind: "date", card: toCard(s, true), dayRole: "typed", timeRole: "typed" });
  }
  return rows;
}

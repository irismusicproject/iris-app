import Link from "next/link";
import type { SessionKind } from "@/shared/domain/scheduling";
import { formatDay, formatMonth, formatTime, shiftMonth } from "@/shared/domain/time";

// The schedule sheet (D21, docs/SCHEDULE-SHEET.md v0.2), step 1: read-only.
// A building's month laid out like the monthly workbook tab: a month cell,
// a header row, "Special events", then one block per weekly or monthly
// program with a blank row between, the workbook's grey, white and yellow
// cells, and an empty leader cell highlighted ("needs a leader").
// Columns (Lauren, Nov 29, 2026): Day | Time | Program Title |
// Program Leader | Musicians Absent | Participating Musicians | Location | Notes.
// Editing comes in step 2; until then the date cards below the sheet edit.

export type SheetSession = {
  id: string;
  series_id: string | null;
  kind: SessionKind;
  title: string;
  starts_at: string;
  has_set_time: boolean;
  is_special_event: boolean;
  schedule_state: "draft" | "published" | "canceled";
  internal_note: string | null;
  location: { display_name: string } | null;
  series: { title: string; weekdays: number[]; start_time: string | null } | null;
  session_assignment: { person_id: string; role: "leader" | "participant"; status: "assigned" | "absent" | "substitute" }[];
};

type DateRow = {
  kind: "date";
  id: string;
  day: string;
  time: string;
  /** "block-first": the block's Time, set on the weekly program (pale yellow). "calc": repeated or calculated (grey). "typed": special events (white). */
  dayRole: "calc" | "typed";
  timeRole: "block-first" | "calc" | "typed";
  title: string;
  noProgram: boolean;
  draft: boolean;
  leader: string;
  needsLeader: boolean;
  absent: string;
  playing: string;
  room: string;
  notes: string;
};
type Row = DateRow | { kind: "section"; label: string } | { kind: "blank" };

const COLUMNS = ["Day", "Time", "Program Title", "Program Leader", "Musicians Absent", "Participating Musicians", "Location", "Notes"] as const;
// Workbook widths (Day 30, Time 13, Title ~60, Leader 17, Notes ~30), ~7 px a unit; the three new columns sized to fit names.
const WIDTHS = ["12.5rem", "5.5rem", "18rem", "7.5rem", "8rem", "12rem", "8rem", "12rem"];

const firstName = (n: string) => n.split(" ")[0];

function dateRow(s: SheetSession, tz: string, nameOf: (id: string) => string, withWeekday: boolean, dayRole: DateRow["dayRole"], timeRole: DateRow["timeRole"]): DateRow {
  const noProgram = s.schedule_state === "canceled";
  const leaderRow = s.session_assignment.find((a) => a.role === "leader" && a.status !== "absent");
  const noLeaderNeeded = noProgram || s.kind !== "group_session";
  const playing = s.session_assignment
    .filter((a) => a.status !== "absent")
    .sort((a, b) => Number(b.role === "leader") - Number(a.role === "leader") || nameOf(a.person_id).localeCompare(nameOf(b.person_id)))
    .map((a) => firstName(nameOf(a.person_id)));
  const absent = s.session_assignment.filter((a) => a.status === "absent").map((a) => firstName(nameOf(a.person_id))).sort();
  return {
    kind: "date",
    id: s.id,
    day: formatDay(s.starts_at, tz, withWeekday),
    time: s.has_set_time ? formatTime(s.starts_at, tz) : "",
    dayRole,
    timeRole,
    title: s.title,
    noProgram,
    draft: s.schedule_state === "draft",
    leader: noLeaderNeeded ? "-" : leaderRow ? firstName(nameOf(leaderRow.person_id)) : "",
    needsLeader: !noLeaderNeeded && !leaderRow,
    absent: absent.join(", "),
    playing: noProgram ? "" : playing.join(", "),
    room: s.location?.display_name ?? "",
    notes: s.internal_note ?? "",
  };
}

/** The sheet's rows, grouped exactly as the partner calendar groups them (src/shared/domain/calendar.ts). */
export function sheetRows(sessions: SheetSession[], siteName: string, tz: string, nameOf: (id: string) => string): Row[] {
  const sorted = [...sessions].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const special = sorted.filter((s) => s.is_special_event);
  const bySeries = new Map<string, SheetSession[]>();
  for (const s of sorted.filter((x) => !x.is_special_event && x.series_id)) bySeries.set(s.series_id!, [...(bySeries.get(s.series_id!) ?? []), s]);
  const blocks = [...bySeries.values()].sort((a, b) => {
    const wa = Math.min(...(a[0].series?.weekdays ?? [9])), wb = Math.min(...(b[0].series?.weekdays ?? [9]));
    return wa - wb || (a[0].series?.start_time ?? "99").localeCompare(b[0].series?.start_time ?? "99");
  });
  const others = sorted.filter((s) => !s.is_special_event && !s.series_id);

  const rows: Row[] = [{ kind: "section", label: "Special events" }];
  for (const s of special) rows.push(dateRow(s, tz, nameOf, false, "typed", "typed"));
  rows.push({ kind: "blank" }, { kind: "section", label: `Regular programming, ${siteName}` });
  blocks.forEach((b, i) => {
    if (i > 0) rows.push({ kind: "blank" });
    b.forEach((s, j) => rows.push(dateRow(s, tz, nameOf, true, "calc", j === 0 ? "block-first" : "calc")));
  });
  if (others.length) {
    if (blocks.length) rows.push({ kind: "blank" });
    for (const s of others) rows.push(dateRow(s, tz, nameOf, true, "typed", "typed"));
  }
  return rows;
}

const cell = "border border-[var(--sheet-line)] px-2 py-1 align-top";
const bg = {
  grey: "bg-[var(--sheet-grey)]",
  white: "bg-[var(--sheet-white)]",
  yellow: "bg-[var(--sheet-yellow)]",
};

function DateCells({ r }: { r: DateRow }) {
  const quiet = r.noProgram ? "text-[var(--sheet-quiet)]" : "";
  return (
    <>
      <th scope="row" className={`${cell} sticky left-0 z-10 whitespace-nowrap text-left font-normal ${r.dayRole === "calc" ? bg.grey : bg.white}`}>{r.day}</th>
      <td className={`${cell} whitespace-nowrap ${r.timeRole === "block-first" ? bg.yellow : r.timeRole === "calc" ? bg.grey : bg.white}`}>{r.time}</td>
      <td className={`${cell} ${bg.white} ${quiet}`}>
        {r.title}
        {r.draft && !r.noProgram && <span className="sheet-noprint ml-2 text-xs text-[var(--sheet-quiet)]">(draft)</span>}
      </td>
      <td
        className={`${cell} ${r.needsLeader ? "bg-[var(--sheet-needs)]" : bg.white} ${r.leader === "-" ? "text-[var(--sheet-quiet)]" : ""}`}
        title={r.needsLeader ? "Needs a leader" : undefined}
      >
        {r.needsLeader ? <span className="sr-only">Needs a leader</span> : r.leader}
      </td>
      <td className={`${cell} ${bg.white}`}>{r.absent}</td>
      <td className={`${cell} ${bg.white}`}>{r.playing}</td>
      <td className={`${cell} ${bg.white} ${quiet}`}>{r.room}</td>
      <td className={`${cell} ${bg.white} whitespace-pre-line`}>{r.notes}</td>
    </>
  );
}

/** One building's month as a sheet. `monthHref` builds the link for another month (◂ ▸); omitted on the All tab's lower sheets. */
export function ScheduleSheet({
  siteName,
  month,
  rows,
  monthHref,
}: {
  siteName: string;
  month: string;
  rows: Row[];
  monthHref?: (month: string) => string;
}) {
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const short = (m: string) => {
    const [y, mo] = m.split("-").map(Number);
    return new Date(Date.UTC(y, mo - 1, 15)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  };
  const span = COLUMNS.length;
  return (
    <div className="overflow-x-auto rounded-md border border-[var(--sheet-line)]">
      <table className="w-max min-w-full border-collapse text-[13px] leading-snug text-[var(--sheet-text)]">
        <caption className="sr-only">
          {siteName} programming, {formatMonth(month)}
        </caption>
        <colgroup>
          {WIDTHS.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <td className={`${cell} ${bg.grey} sticky left-0 z-10 font-bold`}>Month:</td>
            <td className={`${cell} bg-[var(--sheet-month)] whitespace-nowrap font-medium`} colSpan={2}>
              {monthHref ? (
                <span className="flex items-center gap-2">
                  <Link href={monthHref(prev)} className="sheet-noprint rounded px-1 hover:bg-black/10" aria-label={`Previous month, ${formatMonth(prev)}`}>
                    ◂
                  </Link>
                  <span>{short(month)}</span>
                  <Link href={monthHref(next)} className="sheet-noprint rounded px-1 hover:bg-black/10" aria-label={`Next month, ${formatMonth(next)}`}>
                    ▸
                  </Link>
                </span>
              ) : (
                short(month)
              )}
            </td>
            <td className={`${cell} ${bg.white} text-[15px] font-bold`} colSpan={span - 3}>
              {siteName} Programming
            </td>
          </tr>
          <tr>
            {COLUMNS.map((c, i) => (
              <th key={c} scope="col" className={`${cell} ${bg.grey} text-left font-bold ${i === 0 ? "sticky left-0 z-10" : ""}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) =>
            r.kind === "section" ? (
              <tr key={`s${i}`}>
                <td colSpan={span} className={`${cell} ${bg.grey} italic`}>
                  {r.label}
                </td>
              </tr>
            ) : r.kind === "blank" ? (
              <tr key={`b${i}`} aria-hidden="true">
                <td colSpan={span} className={`${cell} ${bg.white} h-6`} />
              </tr>
            ) : (
              <tr key={r.id}>
                <DateCells r={r} />
              </tr>
            ),
          )}
          <tr aria-hidden="true">
            <td colSpan={span} className={`${cell} ${bg.grey} h-6`} />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Building tabs under the sheet, as in a spreadsheet, plus "All" (read-only). */
export function SheetTabs({ tabs, current, href }: { tabs: { id: string; label: string }[]; current: string; href: (id: string) => string }) {
  return (
    <nav aria-label="Buildings" className="sheet-noprint -mt-px flex flex-wrap gap-1 overflow-x-auto text-sm">
      {tabs.map((t) => {
        const on = t.id === current;
        return (
          <Link
            key={t.id}
            href={href(t.id)}
            aria-current={on ? "page" : undefined}
            className={`rounded-b-md border border-t-0 border-[var(--sheet-line)] px-3 py-1.5 ${on ? "bg-[var(--sheet-white)] font-semibold text-iris" : "bg-[var(--sheet-grey)] text-muted hover:text-foreground"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}


"use client";

import Link from "next/link";
import { Fragment, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { formatMonth, shiftMonth } from "@/shared/domain/time";
import {
  addMusician,
  deleteOneTimeSession,
  removeMusician,
  restoreSession,
  setLeader,
  setSessionNote,
  setSessionRoom,
  setSessionTitle,
  setMusicianAbsent,
  setSessionWhen,
  type ScheduleResult,
} from "../../schedule-actions";
import { askForSub, proposeLeader, setUnavailable, type CycleResult } from "../../month-cycle-actions";
import type { CardSession } from "./session-card";
import type { SheetDateRow, SheetRow } from "./sheet-rows";
import type { Stage } from "./stage-panel";

// The schedule sheet (D21, docs/SCHEDULE-SHEET.md), step 2: editable.
// A building's month laid out like the monthly workbook tab. Columns
// (Lauren, Nov 29, 2026): Day | Time | Program Title | Program Leader |
// Musicians Absent | Participating Musicians | Location | Notes, plus a ⋯
// menu per row. Each cell saves on its own through the same server actions
// the date cards used, so the database's rules decide; who may change what
// is the same as on the cards (DOMAIN-MODEL v0.18, v0.41, D20).

type Option = { id: string; label: string };
export type SheetEditing = {
  residencyId: string;
  timeZone: string;
  rooms: Option[];
  roster: Option[];
  onRoster: boolean;
  /** Iris Supervisor or admin. */
  canSchedule: boolean;
  isAdminLead: boolean;
  myId: string;
  monthReviewed: boolean;
  stage: Stage | null;
  myOpenRequests: string[];
  /** For "Email the Iris Supervisor" once the calendar is sent (Lauren, Nov 29: from the musician's own email; nothing recorded). */
  supervisorEmail: string | null;
};

const COLUMNS = ["Day", "Time", "Program Title", "Program Leader", "Musicians Absent", "Participating Musicians", "Location", "Notes"] as const;
const WIDTHS = ["12.5rem", "5.5rem", "18rem", "7.5rem", "8.5rem", "12rem", "8rem", "12rem", "2.5rem"];
const SPAN = COLUMNS.length + 1;

const cell = "border border-[var(--sheet-line)] px-2 py-1 align-top";
const editCell = "border border-[var(--sheet-line)] p-0 align-top";
const bg = { grey: "bg-[var(--sheet-grey)]", white: "bg-[var(--sheet-white)]", yellow: "bg-[var(--sheet-yellow)]" };
const field =
  "block w-full min-h-[1.9rem] bg-transparent px-2 py-1 text-inherit outline-none focus:bg-[var(--sheet-white)] focus:ring-2 focus:ring-inset focus:ring-iris disabled:opacity-60";
const small = "rounded-full border border-border bg-surface px-3 py-1 text-xs hover:bg-iris-soft disabled:opacity-60";

/** Notes grow taller as they get longer, so the whole note shows (Lauren, Nov 29). */
function grow(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

/** Who may change what on a date: the same rules as the date cards (session-card.tsx). */
function rulesFor(s: CardSession, e: SheetEditing) {
  const isDraft = s.state === "draft";
  const canceled = s.state === "canceled";
  const playing = s.assignments.filter((a) => a.status !== "absent");
  const leader = playing.find((a) => a.role === "leader");
  const mine = s.assignments.find((a) => a.personId === e.myId);
  const playingMe = !!mine && mine.status !== "absent";
  const final = e.stage === "final";
  const sent = e.stage === "sent_to_partner" || e.stage === "partner_changes";
  const canEdit = isDraft && !final && (e.canSchedule || (e.onRoster && playingMe && (!e.monthReviewed || e.isAdminLead)));
  const canEditPublished = (e.canSchedule || (e.isAdminLead && !final)) && s.state === "published";
  const canEditDetails = canEdit || canEditPublished;
  const iLead = !!leader && leader.personId === e.myId;
  const teamEditing = e.stage === "team_editing" || (!e.stage && !e.monthReviewed);
  const canEditTitle = canEditDetails && (e.canSchedule || !isDraft || iLead || (e.isAdminLead && !teamEditing));
  const canPickLeader = e.canSchedule || (e.isAdminLead && canEditDetails);
  const canRestore = e.canSchedule || e.isAdminLead;
  const asked = e.myOpenRequests.includes(s.id);
  const canMarkOff = e.stage === "team_editing" && isDraft && !!mine && mine.status !== "substitute";
  const canPropose = e.stage === "team_editing" && isDraft && playingMe && !!leader && !e.canSchedule && !asked && playing.some((a) => a.role !== "leader");
  const canAskSub = (final || (sent && !e.isAdminLead)) && playingMe && s.state === "published" && !e.canSchedule && !asked;
  const canEmailSupervisor = (sent || final) && !!mine && !e.canSchedule && !!e.supervisorEmail;
  const why = final
    ? "This month is final. Ask the Iris Supervisor for changes."
    : sent && !e.isAdminLead && !e.canSchedule
      ? "The calendar has gone to the partner. Ask the Iris Supervisor for any change."
      : !playingMe && !e.canSchedule && !e.isAdminLead
        ? "You don't play this date."
        : "";
  return {
    isDraft, canceled, playing, leader, mine, playingMe, canEdit, canEditDetails, canEditPublished, canEditTitle, canPickLeader,
    canRestore, asked, canMarkOff, canPropose, canAskSub, canEmailSupervisor, final,
    titleWhy: why || (isDraft && teamEditing ? "While the team edits, only this date's leader changes its title." : ""),
    leaderWhy: why || "The Iris Supervisor sets leaders. To change one, propose a different leader in the date's ⋯ menu.",
    detailWhy: why,
  };
}

export function ScheduleSheet({
  siteName,
  month,
  rows,
  monthBase,
  siteId,
  editing,
}: {
  siteName: string;
  month: string;
  rows: SheetRow[];
  /** "/residencies/<id>/month": ◂ ▸ open `${monthBase}/<month>?site=<siteId>`. */
  monthBase: string;
  siteId: string;
  editing: SheetEditing;
}) {
  const monthHref = (m: string) => `${monthBase}/${m}?site=${siteId}`;
  const table = useRef<HTMLTableElement>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [pending, start] = useTransition();
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const short = (m: string) => {
    const [y, mo] = m.split("-").map(Number);
    return new Date(Date.UTC(y, mo - 1, 15)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  };

  const run = (fn: () => Promise<ScheduleResult | CycleResult>, done?: string) =>
    start(async () => {
      const r = await fn();
      const error = "status" in r ? r.status === "error" : !r.ok;
      setMessage({ text: error ? (r.message ?? "Something went wrong.") : (done ?? r.message ?? "Saved."), error });
    });

  /** Moves focus to the same column in the next or previous date row (arrows, Enter). */
  const move = (from: HTMLElement, dir: 1 | -1) => {
    const col = from.dataset.col;
    const row = Number(from.dataset.row);
    const all = [...(table.current?.querySelectorAll<HTMLElement>(`[data-col="${col}"]`) ?? [])].filter((el) => !(el as HTMLInputElement).disabled);
    const target = dir === 1 ? all.find((el) => Number(el.dataset.row) > row) : all.reverse().find((el) => Number(el.dataset.row) < row);
    target?.focus();
  };
  const keys = (original: string) => (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      el.blur();
      move(el, 1);
    } else if (e.key === "Escape") {
      el.value = original;
      el.blur();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      el.blur();
      move(el, e.key === "ArrowDown" ? 1 : -1);
    }
  };
  const selectKeys = (e: KeyboardEvent<HTMLSelectElement>) => {
    if (e.altKey) return; // Alt+↓ opens the list
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move(e.currentTarget, e.key === "ArrowDown" ? 1 : -1);
    }
  };

  let n = 0;
  return (
    <div>
      <p role="status" aria-live="polite" className={`sheet-noprint mb-2 min-h-5 text-right text-xs ${message?.error ? "text-brand-orange" : "text-muted"}`}>
        {pending ? "Saving…" : message ? message.text : "Click a cell to change it. Enter moves down, Tab moves right, Escape cancels."}
      </p>
      <div className="overflow-x-auto rounded-md border border-[var(--sheet-line)]">
        <table ref={table} className="w-max min-w-full border-collapse text-[13px] leading-snug text-[var(--sheet-text)]">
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
                <span className="flex items-center gap-2">
                  <Link href={monthHref(prev)} className="sheet-noprint rounded px-1 hover:bg-black/10" aria-label={`Previous month, ${formatMonth(prev)}`}>◂</Link>
                  <span>{short(month)}</span>
                  <Link href={monthHref(next)} className="sheet-noprint rounded px-1 hover:bg-black/10" aria-label={`Next month, ${formatMonth(next)}`}>▸</Link>
                </span>
              </td>
              <td className={`${cell} ${bg.white} text-[15px] font-bold`} colSpan={SPAN - 3}>{siteName} Programming</td>
            </tr>
            <tr>
              {COLUMNS.map((c, i) => (
                <th key={c} scope="col" className={`${cell} ${bg.grey} text-left font-bold ${i === 0 ? "sticky left-0 z-10" : ""}`}>{c}</th>
              ))}
              <th scope="col" className={`${cell} ${bg.grey} sheet-noprint`}><span className="sr-only">More</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              if (r.kind === "section")
                return (
                  <tr key={`s${i}`}>
                    <td colSpan={SPAN} className={`${cell} ${bg.grey} italic`}>{r.label}</td>
                  </tr>
                );
              if (r.kind === "blank")
                return (
                  <tr key={`b${i}`} aria-hidden="true">
                    <td colSpan={SPAN} className={`${cell} ${bg.white} h-6`} />
                  </tr>
                );
              n += 1;
              return (
                <DateRow
                  key={r.card.id}
                  row={r}
                  index={n}
                  editing={editing}
                  pending={pending}
                  run={run}
                  keys={keys}
                  selectKeys={selectKeys}
                  menuOpen={menuOpen === r.card.id}
                  toggleMenu={() => setMenuOpen((m) => (m === r.card.id ? null : r.card.id))}
                />
              );
            })}
            <tr aria-hidden="true">
              <td colSpan={SPAN} className={`${cell} ${bg.grey} h-6`} />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DateRow({
  row,
  index,
  editing: e,
  pending,
  run,
  keys,
  selectKeys,
  menuOpen,
  toggleMenu,
}: {
  row: SheetDateRow;
  index: number;
  editing: SheetEditing;
  pending: boolean;
  run: (fn: () => Promise<ScheduleResult | CycleResult>, done?: string) => void;
  keys: (original: string) => (ev: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  selectKeys: (ev: KeyboardEvent<HTMLSelectElement>) => void;
  menuOpen: boolean;
  toggleMenu: () => void;
}) {
  const s = row.card;
  const r = rulesFor(s, e);
  const [swapTo, setSwapTo] = useState("");
  const [subWho, setSubWho] = useState("");
  const day = s.dayLabel;
  const noLeaderNeeded = r.canceled || s.kind !== "group_session";
  const needsLeader = !noLeaderNeeded && !r.leader;
  const absent = s.assignments.filter((a) => a.status === "absent").map((a) => a.name).sort();
  const playingNames = r.canceled ? "" : r.playing.map((a) => `${a.name}${a.status === "substitute" ? " (sub)" : ""}`).join(", ");
  const notOnIt = e.roster.filter((x) => !s.assignments.some((a) => a.personId === x.id));
  const quiet = r.canceled ? "text-[var(--sheet-quiet)]" : "";
  const attrs = (col: string) => ({ "data-row": index, "data-col": col });

  const titleEditable = r.canceled ? r.canRestore && s.title === "No Program" : r.canEditTitle;
  const saveTitle = (value: string) => {
    if (!value.trim() || value === s.title) return;
    run(() => setSessionTitle(e.residencyId, s.id, value), /^\W*no\W*program\W*$/i.test(value) ? "Marked “No Program”." : "Title saved.");
  };
  const saveNote = (value: string) => {
    if (value !== (s.internalNote ?? "")) run(() => setSessionNote(e.residencyId, s.id, value), "Note saved.");
  };
  const mailto = e.supervisorEmail
    ? `mailto:${e.supervisorEmail}?subject=${encodeURIComponent(`Can't play ${day}`)}&body=${encodeURIComponent(`I can't play ${s.title} on ${day}${s.timeLabel ? ` at ${s.timeLabel}` : ""}.`)}`
    : "";

  return (
    <>
      <tr data-session={s.id} className="group">
        <th scope="row" className={`${cell} sticky left-0 z-10 whitespace-nowrap text-left font-normal ${row.dayRole === "calc" ? bg.grey : bg.white}`}>{day}</th>
        <td className={`${cell} whitespace-nowrap ${row.timeRole === "block-first" ? bg.yellow : row.timeRole === "calc" ? bg.grey : bg.white}`}>{s.timeLabel ?? ""}</td>

        <td className={`${titleEditable ? editCell : cell} ${bg.white} ${quiet}`} title={titleEditable ? (r.canceled ? "Type a title to bring this date back as a draft" : "Type “No Program” to cancel this date") : r.titleWhy || undefined}>
          {titleEditable ? (
            <input
              key={s.title}
              {...attrs("title")}
              aria-label={`Title for ${day}`}
              defaultValue={s.title}
              disabled={pending}
              onBlur={(ev) => saveTitle(ev.currentTarget.value)}
              onKeyDown={keys(s.title)}
              className={field}
            />
          ) : (
            <>
              {s.title}
              {r.isDraft && <span className="sheet-noprint ml-2 text-xs text-[var(--sheet-quiet)]">(draft)</span>}
            </>
          )}
        </td>

        <td
          className={`${r.canPickLeader && !noLeaderNeeded ? editCell : cell} ${needsLeader ? "bg-[var(--sheet-needs)]" : bg.white} ${noLeaderNeeded ? "text-[var(--sheet-quiet)]" : ""}`}
          title={needsLeader ? "Needs a leader" : !r.canPickLeader && !noLeaderNeeded ? r.leaderWhy : undefined}
        >
          {noLeaderNeeded ? (
            "-"
          ) : r.canPickLeader ? (
            <select
              {...attrs("leader")}
              aria-label={`Leader for ${day}`}
              value={r.leader?.personId ?? ""}
              disabled={pending || r.playing.length === 0}
              onKeyDown={selectKeys}
              onChange={(ev) => run(() => setLeader(e.residencyId, s.id, ev.target.value), ev.target.value ? "Leader set." : "Leader cleared.")}
              className={`${field} cursor-pointer appearance-none`}
            >
              <option value="">{r.playing.length ? "" : "No musicians"}</option>
              {r.playing.map((a) => <option key={a.personId} value={a.personId}>{a.name}</option>)}
            </select>
          ) : needsLeader ? (
            <span className="sr-only">Needs a leader</span>
          ) : (
            r.leader?.name
          )}
        </td>

        <td className={`${cell} ${bg.white}`} data-col-name="absent">
          {e.canSchedule && !r.canceled ? (
            <NameList
              names={s.assignments.filter((a) => a.status === "absent").map((a) => ({ id: a.id, name: a.name }))}
              removeLabel={(n) => `${n} can play after all on ${day}`}
              onRemove={(id) => run(() => setMusicianAbsent(e.residencyId, id, false), "Back as playing.")}
              addLabel={`Mark a musician absent on ${day}`}
              addPrompt="+"
              options={r.playing.map((a) => ({ id: a.id, label: a.name }))}
              onAdd={(id) => run(() => setMusicianAbsent(e.residencyId, id, true), "Marked absent.")}
              pending={pending}
            />
          ) : (
            absent.join(", ")
          )}
          {r.canMarkOff && (
            <button
              type="button"
              disabled={pending}
              className="sheet-noprint block text-xs text-iris underline-offset-2 hover:underline disabled:opacity-60"
              onClick={() => run(() => setUnavailable(s.id, r.mine?.status !== "absent"))}
            >
              {r.mine?.status === "absent" ? "Undo: I can play" : "Mark me absent"}
            </button>
          )}
          {r.canEmailSupervisor && (
            <a href={mailto} className="sheet-noprint block text-xs text-iris underline-offset-2 hover:underline">
              Email the Iris Supervisor
            </a>
          )}
        </td>

        <td className={`${cell} ${bg.white} ${quiet}`}>
          {r.canEditDetails && !r.canceled ? (
            <NameList
              names={r.playing.map((a) => ({ id: a.id, name: `${a.name}${a.status === "substitute" ? " (sub)" : ""}`, locked: !r.canEdit || (a.role === "leader" && !e.canSchedule) }))}
              removeLabel={(n) => `Remove ${n} from ${day}`}
              onRemove={(id) => run(() => removeMusician(e.residencyId, id), "Musician removed.")}
              addLabel={`Add a musician to ${day}`}
              addPrompt="+"
              options={notOnIt}
              onAdd={(id) => run(() => addMusician(e.residencyId, s.id, id), "Musician added.")}
              pending={pending}
            />
          ) : (
            playingNames
          )}
        </td>

        <td className={`${r.canEditDetails && !r.canceled ? editCell : cell} ${bg.white} ${quiet}`} title={!r.canEditDetails ? r.detailWhy || undefined : undefined}>
          {r.canEditDetails && !r.canceled ? (
            <select
              {...attrs("room")}
              aria-label={`Room for ${day}`}
              value={s.locationId}
              disabled={pending}
              onKeyDown={selectKeys}
              onChange={(ev) => run(() => setSessionRoom(e.residencyId, s.id, ev.target.value), "Room saved.")}
              className={`${field} cursor-pointer appearance-none`}
            >
              {!e.rooms.some((x) => x.id === s.locationId) && <option value={s.locationId}>{s.roomLabel}</option>}
              {e.rooms.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          ) : (
            s.roomLabel
          )}
        </td>

        <td className={`${r.canEditDetails ? editCell : cell} ${bg.white} whitespace-pre-line`} title={!r.canEditDetails ? r.detailWhy || undefined : undefined}>
          {r.canEditDetails ? (
            <textarea
              key={s.internalNote ?? ""}
              {...attrs("notes")}
              aria-label={`Notes for ${day}`}
              defaultValue={s.internalNote ?? ""}
              rows={1}
              disabled={pending}
              ref={grow}
              onInput={(ev) => grow(ev.currentTarget)}
              onBlur={(ev) => saveNote(ev.currentTarget.value)}
              onKeyDown={keys(s.internalNote ?? "")}
              className={`${field} resize-none overflow-hidden`}
            />
          ) : (
            s.internalNote
          )}
        </td>

        <td className={`${cell} ${bg.white} sheet-noprint text-center`}>
          <button type="button" aria-expanded={menuOpen} aria-label={`More for ${day}`} onClick={toggleMenu} className="rounded px-1.5 text-base leading-none hover:bg-iris-soft">
            ⋯
          </button>
        </td>
      </tr>

      {menuOpen && (
        <tr className="sheet-noprint">
          <td colSpan={SPAN} className={`${cell} bg-iris-soft/60 px-3 py-3`}>
            <RowMenu s={s} r={r} e={e} pending={pending} run={run} notOnIt={notOnIt} swapTo={swapTo} setSwapTo={setSwapTo} subWho={subWho} setSubWho={setSubWho} />
          </td>
        </tr>
      )}
    </>
  );
}

/** Names in a cell, each with ×, and a small "+ Add…" list (Participating Musicians, Musicians Absent). */
function NameList({
  names,
  removeLabel,
  onRemove,
  addLabel,
  addPrompt,
  options,
  onAdd,
  pending,
}: {
  names: { id: string; name: string; locked?: boolean }[];
  removeLabel: (name: string) => string;
  onRemove: (id: string) => void;
  addLabel: string;
  addPrompt: string;
  options: Option[];
  onAdd: (id: string) => void;
  pending: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
      {names.map((n, i) => (
        <span key={n.id} className="whitespace-nowrap">
          {n.name}
          {!n.locked && (
            <button
              type="button"
              disabled={pending}
              aria-label={removeLabel(n.name)}
              onClick={() => onRemove(n.id)}
              className="sheet-noprint ml-0.5 text-[var(--sheet-quiet)] hover:text-foreground focus:inline disabled:opacity-60 [@media(hover:hover)]:hidden [@media(hover:hover)]:group-hover:inline [@media(hover:hover)]:group-focus-within:inline"
            >
              ×
            </button>
          )}
          {i < names.length - 1 && ","}
        </span>
      ))}
      {options.length > 0 && (
        <select
          aria-label={addLabel}
          value=""
          disabled={pending}
          onChange={(ev) => ev.target.value && onAdd(ev.target.value)}
          title={addLabel}
          className="sheet-noprint w-6 cursor-pointer appearance-none rounded bg-transparent text-center text-sm font-semibold text-iris outline-none hover:bg-iris-soft focus:ring-2 focus:ring-iris [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100"
        >
          <option value="">{addPrompt}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      )}
    </div>
  );
}

function RowMenu({
  s,
  r,
  e,
  pending,
  run,
  notOnIt,
  swapTo,
  setSwapTo,
  subWho,
  setSubWho,
}: {
  s: CardSession;
  r: ReturnType<typeof rulesFor>;
  e: SheetEditing;
  pending: boolean;
  run: (fn: () => Promise<ScheduleResult | CycleResult>, done?: string) => void;
  notOnIt: Option[];
  swapTo: string;
  setSwapTo: (v: string) => void;
  subWho: string;
  setSubWho: (v: string) => void;
}) {
  const select = "rounded-lg border border-border bg-surface px-2 py-1 text-sm";
  const nothing = !r.canceled && !r.canEdit && !r.canEditDetails && !r.canPropose && !r.canAskSub && !r.asked && !(e.canSchedule && s.isOneTime);
  return (
    <div className="flex flex-col gap-3 text-sm text-foreground">
      {!r.canceled && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">Musicians:</span>
          {s.assignments.map((a) => (
            <Fragment key={a.id}>
              <span className={`flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 ${a.status === "absent" ? "text-muted line-through" : ""}`}>
                {a.name}
                {a.role === "leader" && a.status !== "absent" && <span className="text-xs text-iris">(leader)</span>}
                {a.status === "substitute" && <span className="text-xs text-muted">(sub)</span>}
                {r.canEdit && a.status !== "absent" && (a.role !== "leader" || e.canSchedule) && (
                  <button type="button" disabled={pending} aria-label={`Remove ${a.name} from ${s.dayLabel}`} className="ml-1 text-muted hover:text-foreground" onClick={() => run(() => removeMusician(e.residencyId, a.id), `${a.name} removed.`)}>
                    ×
                  </button>
                )}
              </span>
            </Fragment>
          ))}
          {r.canEditDetails && notOnIt.length > 0 && (
            <select aria-label={`Add a musician to ${s.dayLabel}`} value="" disabled={pending} onChange={(ev) => ev.target.value && run(() => addMusician(e.residencyId, s.id, ev.target.value), "Musician added.")} className={select}>
              <option value="">Add a musician…</option>
              {notOnIt.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          )}
        </div>
      )}

      {!r.canceled && r.canEditDetails && (s.isSpecialEvent || e.canSchedule || r.canEditPublished) && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            const f = new FormData(ev.currentTarget);
            run(() => setSessionWhen(e.residencyId, s.id, String(f.get("date")), String(f.get("time")), e.timeZone), "Date and time saved.");
          }}
        >
          <span className="font-medium">Move to:</span>
          <input name="date" type="date" defaultValue={s.localDate} aria-label="Event date" className={select} />
          <input name="time" type="time" defaultValue={s.localTime} aria-label="Event time" className={select} />
          <button disabled={pending} className={small}>Move</button>
        </form>
      )}

      {r.canPropose && (
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label={`Propose a leader for ${s.dayLabel}`} value={swapTo} onChange={(ev) => setSwapTo(ev.target.value)} className={select}>
            <option value="">Propose a different leader…</option>
            {r.playing.filter((a) => a.role !== "leader").map((a) => <option key={a.personId} value={a.personId}>{a.name}</option>)}
          </select>
          <button type="button" disabled={pending || !swapTo} className={small} onClick={() => run(() => proposeLeader(s.id, swapTo))}>Send to the Iris Supervisor</button>
        </div>
      )}

      {r.canAskSub && (
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label={`Sub for ${s.dayLabel}`} value={subWho} onChange={(ev) => setSubWho(ev.target.value)} className={select}>
            <option value="">Ask for a sub…</option>
            {notOnIt.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
          <button type="button" disabled={pending || !subWho} className={small} onClick={() => run(() => askForSub(s.id, subWho))}>Ask the Iris Supervisor</button>
        </div>
      )}
      {r.asked && <p className="text-xs text-muted">You&apos;ve asked the Iris Supervisor about this date; they&apos;ll decide.</p>}

      {r.canceled && r.canRestore && (
        <div>
          <ConfirmButton
            disabled={pending}
            className={small}
            label="Restore"
            question={`Bring ${s.dayLabel} back as a draft?`}
            confirmLabel="Yes, restore"
            onConfirm={() => run(() => restoreSession(e.residencyId, s.id), "Restored as a draft.")}
          />
        </div>
      )}

      {e.canSchedule && s.isOneTime && (
        <div className="flex flex-wrap items-center gap-2">
          <ConfirmButton
            disabled={pending}
            className={`${small} border-red-600/50 text-red-700 dark:text-red-400`}
            label={s.isSpecialEvent ? "Delete event" : "Delete date"}
            question={`Delete “${s.title}” on ${s.dayLabel}${r.isDraft ? "" : ", which is already on the published calendar"}? This can't be undone.`}
            confirmLabel="Yes, delete"
            onConfirm={() => run(() => deleteOneTimeSession(e.residencyId, s.id), "Deleted.")}
          />
          <span className="text-xs text-muted">Once it&apos;s documented, make it “No Program” instead.</span>
        </div>
      )}

      {nothing && <p className="text-xs text-muted">{r.detailWhy || "Nothing more to change on this date."}</p>}
    </div>
  );
}

/** Building tabs under the sheet, as in a spreadsheet. */
export function SheetTabs({ tabs, current, base }: { tabs: { id: string; label: string }[]; current: string; /** "/residencies/<id>/month/<month>" */ base: string }) {
  const href = (id: string) => `${base}?site=${id}`;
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

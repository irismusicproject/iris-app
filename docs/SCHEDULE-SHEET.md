# The schedule sheet (D21)

_Draft v0.3, November 29, 2026 (v0.3: steps 1 and 2 built (no copy and paste yet; Participating Musicians and Musicians Absent are edited in their cells, and the Iris Supervisor and admins mark anyone absent, with no email, through the existing rules for who may change who plays); Lauren dropped the All tab and moved weekly programs and special events to one section at the bottom of the page instead of a side panel; v0.2: Lauren's answers, section 10; the sheet's columns are Day, Time, Program Title, Program Leader, Musicians Absent, Participating Musicians, Location, Notes). Draft v0.1, November 28, 2026. A design for Lauren's approval; no feature
code until she approves it. Decided Nov 28 (Lauren and Ryan): the website's
scheduling page becomes a sheet that looks, feels and works like Iris's
monthly workbook tabs. Website only; the phone app (`mobile/`) doesn't
change. DOMAIN-MODEL.md stays the authority for what is built; it changes
in the same pull requests as the code._

**In one paragraph.** Musicians and staff already know one layout by heart:
the building tab of the monthly workbook (Day, Time, Program Title, Program
Leader, Notes; special events, then a block per weekly program). The app's
Site Details page copies that layout as a stack of cards with fields and
"More" buttons, so it reads like the workbook but doesn't work like it. D21
makes the page a real sheet: click a cell, type, press Enter or Tab, and
the cell saves itself. Behind the cells nothing changes: the schedule stays
in the app's own tables (`Session`, `Series`, `SessionAssignment`), every
edit goes through the same database rules and is logged, and documentation,
hours, invoices, billing and the partner calendar PDF keep working as they
do today.

Contents: 1. The workbook tab, checked · 2. Layout · 3. The mapping ·
4. Editing · 5. Permissions as the sheet shows them · 6. The grid: which
one · 7. What the current pages do, and where each part goes · 8. Decisions
the sheet revises · 9. Pull requests, in order · 10. Open questions.

Mock-up (January 2027 at Ring House: the seed's weekly programs and made-up people; a static page, not the app):

![Ring House, November 2026, as the Iris Supervisor sees it](images/schedule-sheet-supervisor.png)

![The same sheet as a musician sees it, with a date's menu open](images/schedule-sheet-musician.png)

---

## 1. The workbook tab, checked

The Ring tab of the November 2026 CESLC workbook was read for layout only,
and compared with January and December and with the other building tabs.
The workbooks hold real names (residents' names on the Documentation
tabs); none is copied here, in the mock-up or anywhere in the repository.

- **Row 1:** "Month:" in bold on grey, then the **month cell** (pale
  yellow, `#FFE599`, a date shown as the month), then "Ring House
  Programming" in bold, 12 point. The other building tabs don't have their
  own month: their month cell is a formula pointing at the Ring tab's
  (`=Ring!B1`), so **one cell drives the whole file**.
- **Row 2**, bold on grey (`#EFEFEF`): **Day | Time | Program Title |
  Program Leader | Notes**. Column widths on the Ring tab: 30, 13, 55–65,
  17, 28–44 (the title and notes columns vary by month; the others don't).
- **Section rows**, italic on grey: "Special events" first, then "Regular
  programming, Ring House". The Landow tab holds two buildings, each with
  its own "Regular programming, [building]" section; the Hebrew Home tabs
  do the same.
- **Special events:** Day and Time typed by hand, on white.
- **One block per weekly program**, every date of the month, a blank row
  between blocks:
  - **Day** is calculated (a formula lists every Monday, or every
    Wednesday, of the month), so it's grey. Format: "Monday, November 23".
  - **Time** is typed once, on the block's first row, in **pale yellow**
    (`#FFF2CC`); the rows below repeat it by formula (`=B10`) and are grey.
  - **Title, Program Leader and Notes** are white: those are the cells
    people type in.
- **Conventions:** "No Program" as the title for a date that won't happen;
  "-" in Program Leader for no leader; the reason in Notes ("Thxg",
  "Conference", "[initials] PTO"). The blank rows between blocks carry a
  "-" in the leader column too, so the highlight below skips them.
- **A blank leader cell is highlighted** by conditional formatting
  ("cell is empty"), in Google Sheets' pale green (`#B7E1CD`). In use it
  means "needs a leader".
- **Below the last row**, a few grey rows close the sheet.
- **Tabs:** one per building or building group, an **"All" tab** (hidden,
  built from formulas, so nobody types in it) that stacks every building's
  tab, plus documentation and instruction tabs. One file per month.
- **Font:** Arial in the file (Google Sheets' default). The app uses
  Montserrat, as asked; see question 9.

---

## 2. Layout

> **Columns, Lauren, Nov 29, 2026:** **Day | Time | Program Title |
> Program Leader | Musicians Absent | Participating Musicians | Location |
> Notes.** This replaces the greyed "with [names]" after the title
> (question 1) and puts rooms in a column (question 2). The table below
> still shows the workbook's five columns; the three new ones sit between
> Program Leader and Notes.

The page keeps its address (`/residencies/[id]/month/[month]?site=…`), so
every link to it (Home, To do, the Calendar page, emails) keeps working.
Iris's colors and the app's header frame the page; inside the frame, the
sheet looks like the workbook.

**Above the sheet (app frame):**
- Back link to the program, then the page title: **"Site Details · Ring
  House"**.
- **The month's stage**, one line: "January at Ring House: stage 1 of 3,
  Team editing. The Lead Musician sends it Thu, Dec 10." with **View PDF**,
  **Download PDF**, and for the Lead Musician, Iris Supervisor and admins
  **Send calendar to partner**, **Mark final and send** or **Email it
  again** (today's stage panel, made compact; section 7).
- A **Weekly programs** button and, for admins and the Iris Supervisor,
  **Leaders this month** (section 7). Each opens the side panel.
- A quiet **save indicator** at the right: "All changes saved", "Saving…",
  or "1 change didn't save" (click it to see which and why).

**The sheet (workbook look):**

| Row | Day (30) | Time (13) | Program Title (60) | Program Leader (17) | Notes (30) |
|---|---|---|---|---|---|
| 1 | **Month:** (grey) | **◂ Jan 2027 ▸** (yellow) | **Ring House Programming** | | |
| 2 | **Day** | **Time** | **Program Title** | **Program Leader** | **Notes** |
| 3 | _Special events_ (italic, grey) | | | | |
| 4 | Friday, January 22 | 3:00 PM | Winter Concert _with Fern, Piers, Vera_ | Fern | Call time 2:15 |
| 5 | _(blank: type a title to add an event)_ | | | | |
| 6 | (blank row) | | | | |
| 7 | _Regular programming, Ring House_ | | | | |
| 8 | Wednesday, January 6 (grey) | 1:30 PM (pale yellow) | Open Rehearsal _with Fern, Vera_ | Fern | |
| 9 | Wednesday, January 13 (grey) | 1:30 PM (grey) | Open Rehearsal _with Fern, Vera, Piers_ | Vera | |
| … | | | | | |
| | (blank row between blocks) | | | | |
| | Thursday, January 7 | 3:00 PM (pale yellow) | Interdisciplinary _with Piers, Bea_ | _(highlighted: needs a leader)_ | |

(Column widths in workbook units; ~ 7 pixels each. "_with …_" is the
app's own text, greyed, not part of the title: question 1.)

- **The month cell** shows the viewed month with **◂** and **▸** for the
  previous and next month (the keyboard shortcuts are Alt+← and Alt+→).
  Clicking the month itself opens a small month picker.
- **Sections and blocks** follow the partner calendar PDF exactly
  (`src/shared/domain/calendar.ts`): special events; then one block per
  weekly or monthly program, by weekday and time; then other one-time dates
  as a last block under Regular programming. "No Program" dates stay in
  place.
- **Building tabs below the sheet**, as in a spreadsheet: one tab per
  building the residency serves, then **All**. On a phone the tabs scroll
  sideways.
- **The "All" tab** stacks every building's sheet in tab order: row 1
  repeats per building ("Landow House Programming"), with its own sections
  and blocks, like the workbook's All tab. Read-only (question 3).
- **Cell roles, faithful to the workbook:** grey `#EFEFEF` for headers,
  section rows and calculated cells (Day, repeated Time); pale yellow
  `#FFF2CC` for the block's Time (set once, on the weekly program); white
  for cells people type in; the empty-leader highlight (question 8 on its
  color). Thin grey gridlines; bold header row; italic section rows.
- **Read-only cells** look like the workbook's but with muted text and a
  not-allowed cursor; hovering or focusing one shows why ("Only this date's
  leader changes its title while the team edits").
- **Dark mode:** the sheet keeps its roles with dark equivalents (grey
  becomes a dark grey, white becomes the app's dark surface, yellow a muted
  amber), so nobody gets a white glare at night (question 10).
- **Print** (Ctrl+P): only the sheet, landscape, workbook widths, the
  header rows repeated on each page, the app frame and menus hidden, and a
  footer line "Internal schedule, with leaders and notes. The partner gets
  the PDF." Fits a letter page for a typical building month.
- **Phone:** the same sheet, scrolling sideways, with the Day column fixed
  on the left. Musicians mostly use the phone app (unchanged); the web sheet
  only has to work on a phone, not shine there.

---

## 3. The mapping

Said back in the CLAUDE.md way: workbook words on the left, the one object
each resolves to on the right.

| Workbook | App object | Notes |
|---|---|---|
| A building's tab | `Site` within the `Residency` | `residency_site`. A workbook tab with two buildings (Landow) is two tabs in the app, one per `Site` |
| "All" tab | Every `Site` of the residency, stacked | Read-only |
| Month cell | The viewed month (`YYYY-MM` in the address) | With previous and next |
| A block | One `Series` (weekly or monthly) at that `Site` | Grouped as the PDF groups them |
| A block's rows | That `Series`' `Session`s in the month | Made automatically (D20, v0.49, v0.52); the sheet never adds or removes them |
| "Special events" rows | One-time `Session`s with `is_special_event` | Other one-time `Session`s go in the last block of Regular programming, as in the PDF |
| Day | `Session.starts_at`, local date at the `Site`'s time zone | Calculated; for a block, comes from the `Series` |
| Time | `Session.starts_at` local time; blank when `has_set_time` is false | The block's first row is pale yellow: it's set on the `Series` |
| Program Title | `Session.title` | "No Program" makes the date No Program (`schedule_state = canceled`, `cancellation_reason = other`, D20, v0.50) |
| Program Leader | The playing `SessionAssignment` with `role = leader` | "-" = none; blank = needs a leader (highlighted). One-to-ones and other relationship building show "-" (no leader needed) |
| Notes | `Session.internal_note` | Never prints on the partner calendar |
| Musicians Absent (v0.2) | The date's `SessionAssignment`s with `status = absent`, first names | Replaces the "I can't play" button on the web. A musician adds only their own name; the Iris Supervisor and admins anyone; before the calendar is sent. After sending, the cell offers "Email the Iris Supervisor" (the musician's own email; nothing recorded) |
| Participating Musicians (v0.2) | The date's playing `SessionAssignment`s (not absent), first names | Never stored in the title (D12) |
| Location (v0.2) | `Session.location_id` → `Location` (the room) | Edited by whoever may edit rooms today |

Nothing in the table is a new object, attribute or enum value.

---

## 4. Editing

**Moving around**
- Click a cell to **select** it (a purple outline, the app's color). Arrow
  keys move the selection; Tab and Shift+Tab move right and left; Home and
  End go to the row's ends; Ctrl+Home goes to the first date.
- Section rows, blank rows and the header can't be selected; the arrows
  skip them.

**Typing**
- With a cell selected, **start typing** to replace its contents, or press
  **Enter** or **F2** (or double-click) to edit what's there.
- **Enter** saves and moves down; **Tab** saves and moves right; **Escape**
  cancels and puts the old value back; clicking elsewhere saves.
- **Delete** or **Backspace** on a selected cell clears it (a title can't be
  empty: the database refuses, and the cell says so).
- **Leader cell:** a dropdown (opened by typing, Enter or Alt+↓) listing the
  date's playing musicians by first name, plus **"-"**. Typing filters it
  ("Fe" → Fern). For one-to-ones and "No Program" dates the cell shows "-"
  and doesn't open.
- **Copy** (Ctrl+C) copies the selected cell or a dragged range as plain
  text with tabs, so it pastes into Excel or Google Sheets.
- **Paste** (Ctrl+V) from Excel, Google Sheets or the sheet itself: a block
  of cells pastes cell by cell from the selected cell. Each cell is saved on
  its own; cells the person may not change, and leader names that don't
  match a musician on that date, are skipped and listed ("2 cells weren't
  pasted: you don't play Nov 12; no Cal on Nov 19").

**Saving**
- **Each cell saves on its own** when it's left, through the same server
  actions the page uses today (`setSessionTitle`, `setSessionNote`,
  `setLeader`), which run as the signed-in person, so the database's rules
  (Row Level Security, the stage triggers) decide. No Save button, no page
  reload.
- While a cell saves it shows a small spinner; when done, a brief check
  mark. If the database refuses, the old value comes back, the cell is
  outlined in orange, and its tooltip and the save indicator give the plain
  reason the action already returns ("The calendar has gone to the partner:
  ask the Iris Supervisor").
- Typing "No Program" turns the row into a No Program row at once (title
  greyed, leader "-"); typing another title brings it back (D20).
- **Two people, one cell:** the last save wins, both are in `AuditLog`, and
  the sheet fetches fresh rows when the window regains focus and after each
  save (question 7 on live updates).

**The date's menu** (a ⋯ at the row's end, or the context menu key,
Shift+F10 or right-click on any cell of the row). Everything the "More"
button does today, in a short list; each item appears only for people who
may use it:
- Musicians playing: names, add a musician, remove one (drafts).
- Room: the building's rooms (drafts; the Lead Musician on published dates).
- "I can't play this date" / "Undo: I can play".
- Propose a different leader (until D19-c is built; then the leader cell
  opens for musicians on the date and this item goes away).
- Ask the Iris Supervisor for a sub (after sending).
- Move (a special event's date and time).
- Restore (a "No Program" date, for the Lead Musician, Iris Supervisor and
  admins).
- Delete (a one-time date, for the Iris Supervisor and admins).
- "Canceling today? Call [Iris Supervisor] at [phone]."

**Adding a special event** (PR 3)
- The **blank white row** at the end of "Special events" is for adding one.
  Shown only to people who may add one-time dates today (the Iris
  Supervisor, admins and the Lead Musician).
- Type in its Day ("Nov 20", "11/20" or "Friday 20"), Time ("2", "2pm",
  "14:00") and Title, in any order. Until all three are filled, the row
  says "Not saved yet: add a day, time and title"; Escape on an empty row
  discards it.
- When the row is complete it's created as a draft **group** special event
  through `addOneTimeSession`, with the building's usual room (question 4)
  and 60 minutes, and a new blank row appears below it.
- Its menu then offers what the current form offers: **What kind**
  (program or event with a leader, or one-to-ones / other relationship
  building, no leader; PR #122), call time, extra program, room, minutes.
  The full "Add a one-time date" form stays in the side panel for anyone who
  prefers it.

---

## 5. Permissions as the sheet shows them

**Nothing changes in who may do what.** The sheet shows the rules that are
built today, so it can only open a cell the database would accept. The
rules below are DOMAIN-MODEL sections 3 and 7 as revised by D20 (v0.48–
v0.54), checked against `session-card.tsx` and the migrations. Where the
CLAUDE.md table and SCHEDULING-REVISION.md disagree, the later decision
wins: D20 (Nov 27) built D19-g, h and i in a simpler form; D19-b, c, d, e,
f and j are **decided but not built**, so the sheet follows today's rules
and opens more cells as each lands.

Who may edit each cell, by the building month's stage (D20's three steps):

| Cell | Team editing (draft dates) | Sent to partner | Final |
|---|---|---|---|
| Title | The **date's leader**; Iris Supervisor; admins. Typing "No Program" counts | Lead Musician; Iris Supervisor; admins | Iris Supervisor; admins |
| Program Leader | Iris Supervisor; admins; the **Lead Musician on dates they play**. Musicians: "Propose a different leader" in the menu, until D19-c | Lead Musician; Iris Supervisor; admins | Iris Supervisor; admins |
| Notes | **Any musician playing the date**; Iris Supervisor; admins | Lead Musician; Iris Supervisor; admins | Iris Supervisor; admins |
| Day, Time | Never in the cell (they come from the weekly program). Special events: moved from the menu by musicians playing them, the Iris Supervisor, admins | Lead Musician; Iris Supervisor; admins (menu) | Iris Supervisor; admins (menu) |
| Menu: "I can't play" | Any musician on the date | (Ask for a sub) | (Ask for a sub) |

The reasons shown on hover, one per case:
- "You don't play this date."
- "While the team edits, only this date's leader changes its title."
- "The Iris Supervisor sets leaders. To change one, propose a different
  leader in the date's menu."
- "The calendar has gone to the partner. Ask the Iris Supervisor for any
  change."
- "This month is final. Ask the Iris Supervisor for changes."
- "Comes from the weekly program." (Day and the block's Time; for the Iris
  Supervisor and admins: "Change it in Weekly programs.")
- "Read-only here. Open the building's tab to edit." (the All tab)

What stays the same underneath:
- **Every edit goes through the existing actions and database functions**,
  as the signed-in person; the sheet adds no new path to the data.
- **Every change is logged** in `AuditLog` by the existing triggers (titles,
  notes, leaders, rooms, who plays on published dates), with the known gap
  that removing a musician from a draft isn't (v0.28; SCHEDULING-REVISION
  point 7 proposes closing it).
- **The sheet shows no resident data** and no pay.

One weakness to fix first (Ryan's side): `setLeader` changes a leader in
**two writes** (demote the old leader, then promote the new one). If the
second write is refused, the date is left with no leader. A sheet makes
leader changes quick and frequent, so PR 2 replaces it with one database
function that swaps the role in a single step (D19-c already plans
`set_session_leader`). That's a database change, so it needs Lauren's yes
with the plan.

---

## 6. The grid: which one

**Recommendation: a hand-built sheet.** A plain HTML table, styled like the
workbook, with its own keyboard handling, following the W3C's grid pattern
for accessibility (the "ARIA Authoring Practices" data grid). No grid
library.

Sizes measured Nov 28, 2026: each library bundled and minified on its own,
React left out, then gzip-compressed (what a browser downloads).

| Option | Licence | Download | Keyboard and screen readers | Workbook look | One cell, one save |
|---|---|---|---|---|---|
| **Hand-built table** | Ours | **~5 KB** (our code) | Native table semantics plus `role="grid"`; we write and test the keys | Exact: plain CSS | Natural: each cell calls its server action |
| react-datasheet-grid 4.11 | MIT | 31 KB | Spreadsheet keys built in; no grid roles, weak for screen readers | Per-cell classes; no full-width section rows, so sections and blank rows are faked | Hands back the whole table on each change; we'd work out which cell changed |
| Glide Data Grid 6.0 | MIT | 110 KB | Draws on a canvas: text isn't real text, screen-reader support is a hidden copy, and printing is poor | Theme per cell, custom drawing | Per-cell edit event. Its React peer stops at 18 (the app uses 19) |
| AG Grid Community 36.3 | MIT | 245 KB (needed modules), 339 KB (all) | The best of the libraries: full grid roles and keys | Possible with cell rules and full-width rows, but its theme fights the workbook look | Per-cell "value changed" event |
| RevoGrid 4.32 | MIT | 111 KB | Partial | Possible | Per-cell event; a web component inside React |
| Handsontable 19 | Paid, or free only for non-commercial, evaluation and personal use | – | Good | Good | Good |

Why hand-built:
- **The sheet is small.** A building month is 20–60 rows; the All tab
  under 200. Libraries earn their size by scrolling thousands of rows;
  ours needs none of that.
- **The look is the point.** Section rows across the full width, blank rows
  between blocks, grey and yellow cell roles and a print layout are plain
  CSS on a table, and a fight inside a library's own theme.
- **Saving is already per cell.** The server actions exist; a library
  would add a layer between the cell and the action.
- **Accessibility we control.** A real table reads properly in screen
  readers and prints; Glide's canvas doesn't, and react-datasheet-grid has
  no grid roles. AG Grid is good here, but at 50 times the size.
- **Handsontable** is ruled out: Iris runs its programs under contracts, so
  its free "non-commercial" terms don't clearly fit.
- **The cost:** we write the keyboard handling (about 300 lines: selection,
  edit mode, Enter/Tab/arrows/Escape, the leader dropdown, copy and paste)
  and test it. Ryan's side covers it with browser tests and an automated
  accessibility check (`@axe-core/playwright`, already installed).
- **If the hand-built keys turn out fragile**, AG Grid Community is the
  fallback: MIT, accessible, per-cell events.

---

## 7. What the current pages do, and where each part goes

**How the pages were checked.** `npm run dev:local` needs Docker, which isn't
installed on this Mac, so the pages weren't clicked through. Instead the
Site Details page (`src/app/residencies/[id]/month/[month]/page.tsx`), the
date cards (`month/session-card.tsx`), the stage panel, the add-date form,
the Season page and the website Calendar page were traced in the code on
`main` (after PR #122 and #124).

| What it does today | Where | Goes to |
|---|---|---|
| Previous and next month | Site Details | **The month cell** (◂ ▸) |
| Building tabs | Site Details | **Tabs under the sheet**, plus All |
| Each date: day, time, title, leader, notes | Date cards | **Columns** |
| Each date: who plays, room (small line under the row) | Date cards | **"with [names]" greyed after the title** (question 1); room on the **date's menu** (question 2) |
| "More": add or remove musicians, room, move a special event | Date cards | **Date's menu** |
| "I can't play this date" / undo | Date cards (More) | **Date's menu**; the row shows my name struck through in the "with" text |
| Propose a different leader | Date cards (More) | **Date's menu** (until D19-c) |
| Ask the Iris Supervisor for a sub | Date cards (More) | **Date's menu** |
| Restore a "No Program" date | Date cards | **Date's menu** (and typing a title, as now) |
| Delete a one-time date | Date cards (More) | **Date's menu** |
| Count of drafts, "needs a leader" | Site Details, top | **Stage line** above the sheet ("3 need a leader": click to jump to the first) |
| Stage panel: stage 1–3, due dates, Send, Mark final, Email it again | Site Details | **Stage line above the sheet**, same buttons |
| **View PDF, Download PDF** (PR #122) | Stage panel; Calendar page | **Stage line above the sheet**; the Calendar page keeps its own |
| Add a one-time date, with **What kind** (PR #122) | Form at the bottom | **Blank row in Special events** (PR 3); the full form in the **side panel** |
| Weekly programs at this building: list, edit, end, delete, add | Card on Site Details | **Side panel** ("Weekly programs"), opened from the button or from the pale-yellow Time cell's menu |
| Messages after ending or deleting a program | Site Details | Message above the sheet (as now) |
| "Coming up this season" (later special events) | Site Details | **Side panel**, under Weekly programs; month switching covers the rest |
| "Done reviewing" and the older review-and-publish panel | Site Details, months not opened through the cycle | **Off the sheet page** (question 6) |
| Leader tally (D19-d) | Not built | **Side panel**, "Leaders this month", for admins and the Iris Supervisor only |
| Candidate dates (D19-f) | Not built | Later: rows in Special events marked "Candidate", never sent |
| Rooms: add and rename (D20 v0.53) | The program's page | **Stays** on the program's page |
| Collaboration target | Admin Site details page (v0.52) | **Stays** there |
| Season page: month-by-month counts, the season's usual leader per weekly program, special events this season | Season page | **Stays for now** (question 5); its month links open the sheet |
| Calendar page: my month at a glance, each building's stage, View PDF | Calendar page | **Stays**; "Site Details →" opens the sheet |
| Phone app | `mobile/` | **Unchanged** |

---

## 8. Decisions the sheet revises

- **D19-b (the season grid):** replaced. Instead of one page per building
  with the whole season stacked, the month sheet with month switching (◂ ▸,
  Alt+← and Alt+→), as the workbook folder works. Kept from D19-b: edit in
  place, save when leaving the cell, the database's reason when refused;
  "My dates" and "Needs a leader" become a **filter** on the sheet
  (question 11). The "Meeting view" (SCHEDULING-REVISION section 5) is the
  sheet itself, on a shared screen.
- **SCHEDULING-REVISION section 4** ("a grid, not a general spreadsheet"):
  kept in spirit. The sheet is still structured (no free cells, no
  formulas, no rows added by hand except special events), but it gains the
  spreadsheet habits section 4 left for later: keyboard movement, copy and
  paste.
- **SCHEDULING-REVISION section 7:** the **"All buildings"** view comes in
  now, read-only, as the All tab; **paste from Excel** comes in too.
- **v0.14 and v0.34** (the month page "laid out like the workbook tab" as
  cards; weekly programs set up from the month page): the layout becomes a
  sheet, and weekly-program setup moves into the side panel on the same
  page.
- **GLOSSARY Part A, "Site Details":** still the building's month page; it
  now means the sheet. A new row: "the All tab" → every `Site` of a
  `Residency`, read-only.
- **Kept, not revised:** D12 (titles never hold musicians' names; the sheet
  only displays them), D20 (three steps, "No Program" typed, months fill
  themselves), every permission in section 5, the partner calendar layout
  (GLOSSARY Part B) and the PDF, and the phone app.

---

## 9. Pull requests, in order

Each small, one concern. Lauren's side prototypes screens on a feature
branch (run locally); Ryan's side reviews, adds the browser and permission
tests, and merges. DOMAIN-MODEL, GLOSSARY and CLAUDE.md change in the same
pull request as the code they describe.

| # | Pull request | Side | Depends on |
|---|---|---|---|
| 0 | **This plan**, the mock-up and the D21 row in CLAUDE.md (docs only) | Ryan | – |
| 1 | **Read-only sheet:** the workbook layout, month cell, building tabs and All, cell roles, "with [names]", print layout, the stage line with View and Download PDF. The current date cards stay below it until PR 4, so nothing is lost meanwhile | Lauren prototypes, Ryan tests | 0 |
| 2 | **Editing:** selection, typing, Enter/Tab/arrows/Escape, leader dropdown, copy and paste, per-cell saving and the save indicator, read-only reasons, the date's menu. Database: one-step leader change (section 5) | Lauren (sheet), Ryan (database function, tests) | 1 |
| 3 | **Special-event rows:** add by typing in the blank row; What kind, call time and the rest on its menu | Lauren, Ryan tests | 2 |
| 4 | **Retire the old page:** date cards, "More" and the bottom form removed; weekly programs and "Coming up" in the side panel; the older review panel decided (question 6); DOMAIN-MODEL, GLOSSARY, tests updated | Lauren, Ryan tests | 3 |

D19-c (musicians set leaders), D19-d (leader tally) and D19-e ("I can't
play" any time) each open more of the sheet when they land; none blocks
PRs 1–4.

---

## 10. Open questions

> **Answered by Lauren, Nov 29, 2026:** every recommendation below is
> accepted, except that **questions 1 and 2 are replaced by columns**:
> Participating Musicians and Location (section 2). Question 4's room shows
> in the Location column. Question 13 (one-step leader change) is yes.

Permissions, resident data and pay are untouched, but Lauren decides look
and behaviour, so each needs a yes. A recommendation follows each.

1. **D12, names in titles:** keep titles without musicians' names, and show
   the app's own "with Fern, Vera" greyed after the title in the cell
   (never stored, never printed on the partner calendar)? _Recommend: yes.
   The cell reads like the workbook, and the title stays clean for the
   partner._
2. **Rooms:** no room column; rooms stay on the weekly program (its usual
   room) and on the date's menu? _Recommend: yes; the workbook has no room
   column, and most dates use the usual room._
3. **The "All" tab:** editable, or read-only? _Recommend: read-only, as the
   workbook's All tab is (built from formulas). Editing happens on the
   building tab, one click away; one editable surface halves the testing._
4. **Adding a special event by typing:** which room does it get before
   anyone picks one? _Recommend: the building's room most used that month;
   the menu changes it. Iris Supervisors who want everything at once use the
   full form in the side panel._
5. **The Season page:** keep it as it is (month counts, each weekly
   program's usual leader for the season), or fold it into the sheet's side
   panel later? _Recommend: keep it for now; revisit after PR 4._
6. **"Done reviewing" and the older review-and-publish panel** (months that
   didn't open through the cycle): retire them with the old page (PR 4)?
   _Recommend: yes. Since D20 every month opens itself, so the older path
   has no new months; SCHEDULING-REVISION Q10 recommends retiring "Done
   reviewing" too._
7. **Live updates:** when two people edit the same month, should the sheet
   show the other person's changes as they happen, or when the window
   regains focus and after each save? _Recommend: on focus and after each
   save for now; live updates later if the team meeting needs them._
8. **The empty-leader highlight:** the workbook's pale green, or the app's
   orange tint (the app uses orange for "needs attention" elsewhere)?
   _Recommend: the workbook's pale green inside the sheet, with "Needs a
   leader" on hover, so the sheet matches what people know._
9. **Font:** Montserrat (the app's font, as asked) or Arial (what the
   workbook uses)? Montserrat is wider, so the title column fits a little
   less. _Recommend: Montserrat, at 13 px in the sheet, with an italic
   Montserrat file added for the section rows (the app has none, so italics
   would be faked)._
10. **Dark mode:** keep the workbook's light colors even in dark mode, or
    give each cell role a dark equivalent? _Recommend: dark equivalents;
    print always uses the light colors._
11. **Filters:** "My dates" and "Needs a leader" as toggles above the sheet
    (they dim other rows rather than hide them, so blocks keep their shape)?
    _Recommend: yes, in PR 2._
12. **"-" on a program date:** in the workbook "-" can mean "no leader on
    purpose" on a date that still happens. In the app every group date needs
    a leader before it goes to the partner. Should choosing "-" on a group
    date simply clear the leader (shown blank and highlighted)?
    _Recommend: yes; "-" shows only on No Program dates and one-to-ones,
    where it's automatic._
13. **The one-step leader change** (section 5): replace the two-write
    `setLeader` with one database function in PR 2? _Recommend: yes; it's
    needed for D19-c anyway._

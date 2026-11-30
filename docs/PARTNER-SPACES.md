# Partner spaces (D22)

_Draft v0.3, November 29, 2026 (v0.3: Lauren accepted every recommendation in section 10, Nov 29; v0.2: colors checked against the Iris brand guide, June 2026). A design for Lauren's approval; no code,
migrations or tests change until she approves it. Decided Nov 28 (Lauren and
Ryan): one app, one database, one codebase, but each `Partner` gets its own
look and a few settings of its own, the way Canvas gives each university its
own colors on one platform. DOMAIN-MODEL.md stays the authority; it changes
in the same pull requests as the code._

**In one paragraph.** Today every screen is Iris purple, and the few things
that differ between partners are spread across buildings, contracts and
seasons. D22 gives each partner an **accent color** and, later, a small set
of **partner settings** an admin edits. Screens about one partner's program
wear that partner's color; screens that mix partners (Home, Calendar, My
week, To do) stay Iris purple and mark each item with its partner's color.
CESLC keeps exactly today's look and is the default. The partner calendar
PDF, invoices and emails stay Iris-branded. "Community" is the team word for
a partner (GLOSSARY Part A); in code everything here is `Partner`.

Contents: 1. What already varies by partner · 2. Which partner is current ·
3. Look · 4. Colors · 5. Settings · 6. Where the partner's look shows ·
7. Checked against the code · 8. Decisions and sections D22 touches ·
9. Pull requests, in order · 10. Open questions.

![Proposed partner colors with their contrast results](images/partner-colors.png)

---

## 1. What already varies by partner (step 1)

Checked in the migrations, `src/shared/database.types.ts`, the website and
the phone app on `main` (Nov 28, after PR #125). Examples use the seed's
partners, which are organizations, and its made-up people.

**Already data, at some level:**

| What | Where it lives | Level |
|---|---|---|
| Name, legal name, billing address and email | `partner` | Partner |
| Calendar and invoice contacts | `partner_contact.receives`, per building through `partner_contact_site` | Partner (and Site) |
| Billing: hourly or installments, rate, contracted hours, stipends, overhead, late cancellations | `partner_agreement` (+ sites, installments) | Residency × Season |
| Buildings, address, care levels | `site` | Site |
| **Time zone** (deadlines, calendars) | `site.timezone` | Site |
| **Detailed relationship notes** (start and end times, a note, room numbers, the daily Word document) | `site.detailed_relationship_notes` (v0.36) | Site |
| Rooms | `location` | Site |
| Collaboration target and other targets | `target` (per season); admin Site details page (v0.52) | Season (shown per Site) |
| Weekly programs, seasons, rosters, Iris Supervisor, Lead Musician | `series`, `season`, `roster_member`, `staff_assignment` | Residency |

**Global today (the same for every partner):**
- `setting`: `schedule_internal_due_day` (10th), `schedule_partner_due_day`
  (15th), `pay_period_anchor`, `offline_signin_max_days`, `site_url`, and the
  documented but unset `max_musician_absences_per_season` and
  `cancellation_notice_time`.
- `interaction_type`: one list for all of Iris, on purpose (D2:
  organization-wide stats).

**Hard-coded, though really partner-specific:**
- **Color.** `#411F50` in `globals.css` (`--iris`), `mobile/src/lib/theme.ts`
  (`colors.iris`), the four PDFs (`calendar-pdf.tsx` and the three invoice
  routes), `manifest.ts` (`theme_color`) and `layout.tsx`.
- **The partner calendar layout** (`src/shared/domain/calendar.ts`,
  `calendar-pdf.tsx`): one layout for every partner, purple header row.
- **Documentation fields:** one form for all, except what
  `detailed_relationship_notes` switches on.
- **Example text** naming CESLC buildings (the weekly-program form's hint
  about skipping a week, `series-form.tsx`).
- **Not in the app at all:** the Hebrew Home group tab's "Anticipated Cost"
  column and list of the partner's open time slots, and the Hebrew Home
  one-to-ones tab with hours per musician (SCHEDULING-REVISION section 7:
  "worth their own conversation"). They are CESLC practice, at some of its
  buildings, not a partner-wide rule.

**What the inventory shows:** most real differences are already data at the
right level (contracts per season, notes and time zones per building).
What's missing is the **partner as a visible space**: its color, and a home
for the few settings that are really per partner rather than per building.

---

## 2. Which partner is current

**One `Residency` belongs to one `Partner`** (`residency.partner_id`), and
every building, date, roster and contract hangs off a residency. So the app
never has to guess: the partner of a screen is the partner of the residency
(or building) it shows.

| Screen | Partner shown |
|---|---|
| A program and everything under it (`/residencies/[id]/…`: Site Details and the D21 sheet, Season, Weekly, Hours, Billing, Follow-up) | That residency's partner |
| Admin partner and building pages (`/admin/partners/[id]`, `/admin/sites/[id]`) | That partner |
| A date, documenting a program, logging relationship building | The date's residency's partner |
| **Mixed screens:** Home, To do, Calendar, My week, My invoices, Programs list, My profile | **No single partner.** Iris purple, each item marked with its partner's color (a dot or left stripe) and name |

**Switching.** Most musicians work with one partner, so most people never
switch. For anyone who works with two or more, and for admins:
- **A partner filter**, not a mode. Mixed screens get "Showing: All
  partners ▾" at the top (only when you have two or more), listing your
  partners by name with their color dots. Choosing one narrows Home, To do,
  Calendar and My week to it; "All partners" brings everything back. The
  choice is remembered on that device only (a cookie on the website,
  device storage on the phone), never in the database.
- **Why not a mode** (pick a partner, and the whole app becomes that
  partner): a musician playing at two partners would miss a To do or a
  Tuesday deadline hidden in the other one. A filter that defaults to "All"
  can't hide work by accident (question 2).
- **Admins** see every partner in the same filter, in alphabetical order,
  plus "All partners" (the default).
- **Website:** the filter sits under the page title on the mixed screens.
- **Phone app** (`mobile/`): the same filter at the top of To do, Today and
  Calendar, shown only with two or more partners; a date or document screen
  takes its partner's color.

---

## 3. Look

**What changes:** one accent color per partner, mapped onto the tokens the
app already uses everywhere.

- **Website:** the accent lives in three CSS variables in `globals.css`:
  `--iris` (buttons, links, focus outlines, selected tabs), `--iris-strong`
  (hover, pressed) and `--iris-soft` (chips, highlighted rows), each with a
  dark-mode value. About 50 files use them through Tailwind classes
  (`bg-iris`, `text-iris`, `bg-iris-soft`…). A partner theme overrides
  those three variables on the page's main area:
  `<main data-partner-theme="teal">`, with `[data-partner-theme="teal"] {
  --iris: …; --iris-strong: …; --iris-soft: … }` in light and dark. **No
  component changes**; every screen picks up the partner's color.
- **Phone:** `mobile/src/lib/theme.ts` exports fixed `colors` (`iris`,
  `irisSoft`) imported by 9 files. It becomes `themeFor(partnerTheme)` plus a
  small React context, so a date screen can use its partner's colors. The
  phone app is light-only (`app.json`: `userInterfaceStyle: "light"`), so it
  needs only the light values.
- **What doesn't change:** the Iris logo (white header, purple logo),
  Montserrat, the page background, text, borders, and the colors with a
  meaning of their own: orange for "needs attention" (`--brand-orange`),
  red for errors, and the D21 sheet's workbook greys and yellows.
- **Partner logos:** not on screens. The app is Iris's tool for Iris's
  people; a partner's logo would suggest the partner runs it. A partner's
  name next to its color dot is enough (question 4).
- **The token name stays `--iris`** for now; renaming it to `--accent`
  touches all 50 files for no visible change. A later clean-up can do it.

**Accessibility (WCAG 2.1 AA, REQUIREMENTS: "Accessibility").** The
overnight accessibility report already flags brand orange on white (about
170 elements; HANDOVER). Partner colors must not add to that, so a partner's
raw color is **never used directly for text or controls**. For each color
the app derives:
- **strong** (`--iris`): darkened until white text on it, and it as text on
  the page and on its own soft tint, all reach **4.5:1**;
- **hover** (`--iris-strong`): a step darker;
- **soft** (`--iris-soft`): a pale tint; the app's text on it reaches 15:1;
- **dark mode:** a lighter variant that reaches **7:1** on the dark page and
  **5:1** on its own dark tint.

Derivation keeps the hue and changes only lightness (in the OKLab color
space, so the color still reads as "the same blue"). The values are
computed once and written into `globals.css` and `theme.ts`; nothing is
calculated in the browser. **CESLC keeps today's exact values**, including
pink as its dark-mode accent.

---

## 4. Colors

**What the brand guide settles.** Iris's brand guide ("Brand Assets", June
2026) defines exactly **four colors**: purple #411F50, orange #E84B1B, blue
#629BD3 and pink #F29FC5, the same values as `globals.css`. It also sets the
type (Montserrat Bold for titles, Medium for subheadings and captions,
Regular for body text, "in Google"), which the app already follows. It
defines **no partner colors** and no tints or shades.

**What it leaves open.** Four brand colors can't cover eight partners:
purple is CESLC's; orange competes with the app's "needs attention" color;
pink collides with CESLC's dark mode (question 3). That leaves **blue** as
the only brand color free for another partner. The other colors below
(teal, green, gold, indigo, cranberry) are **new**, chosen to sit with the
brand palette: similar strength to the brand blue and purple, distinct
from each other. They extend the brand, so they need Lauren's yes, and
perhaps the brand designer's (question 1). Lighter or darker versions of
the four brand colors were considered and dropped: a light purple and a
dark purple read as the same partner at a glance.

The picture at the top shows each one. Contrast ratios: "on white" is the
raw color as text on white; the others are the derived variants. 4.5:1 is
AA for normal text; 3:1 for large text and controls.

| Color | Raw | Raw as text on white | strong · hover · soft | White on strong | Strong on soft | Dark mode: accent · hover · soft | Dark on page / on soft |
|---|---|---|---|---|---|---|---|
| **Purple** (CESLC, default) | #411F50 | 13.7 ✓ | #411F50 · #2C1437 · #F3EDF6 | 13.7 ✓ | 11.9 ✓ | #F29FC5 · #F7C2DA · #34203F (today's) | 9.5 / 7.4 ✓ |
| **Blue** (Iris brand) | #629BD3 | 2.9 ✗ | #376FA4 · #1E588B · #E7F2FC | 5.3 ✓ | 4.7 ✓ | #70A3D5 · #93BCE5 · #1F2F3F | 7.1 / 5.1 ✓ |
| **Teal** (new) | #1F8A80 | 4.2 ✗ | #007970 · #006259 · #E4F4F2 | 5.3 ✓ | 4.7 ✓ | #58ACA2 · #82C2BA · #193330 | 7.1 / 5.0 ✓ |
| **Green** (new) | #5E8C31 | 4.0 ✗ | #4C781A · #366000 · #EAF4E4 | 5.2 ✓ | 4.6 ✓ | #80AB5B · #9EC282 · #25331A | 7.1 / 5.0 ✓ |
| **Gold** (new) | #C98A12 | 3.0 ✗ | #9A5E00 · #814700 · #FAEEDE | 5.3 ✓ | 4.6 ✓ | #CD9439 · #DFB06E · #3C2A0F | 7.1 / 5.2 ✓ |
| **Pink** (Iris brand) | #F29FC5 | 2.0 ✗ | #9D5277 · #843B60 · #FBEBF2 | 5.4 ✓ | 4.7 ✓ | #EDA2C4 · #FFC1DC · #3D2630 | 9.5 / 7.0 ✓ |
| **Indigo** (new) | #4B4FA6 | 7.1 ✓ | #4B4FA6 · #37388C · #ECEFFF | 7.1 ✓ | 6.2 ✓ | #8E98EC · #AAB4F8 · #282B46 | 7.1 / 5.2 ✓ |
| Orange (Iris brand), _alternate_ | #E84B1B | 3.9 ✗ | #C92A00 · #AD0000 · #FFE8E0 | 5.5 ✓ | 4.7 ✓ | #FF734C · #FF997A · #4B1F13 | 7.0 / 5.2 ✓ |
| Cranberry (new), _alternate_ | #A3214B | 7.3 ✓ | #A3214B · #880036 · #FFE8EC | 7.3 ✓ | 6.3 ✓ | #F17993 · #FF9DAF · #462028 | 7.1 / 5.3 ✓ |

**Every derived variant passes AA**; five of the raw colors fail as text,
which is why the app never uses them raw.

**Telling them apart.** The closest recommended pairs (distance between
strong variants in OKLab, ×100; under about 10 starts to look alike at a
glance): Blue–Indigo 8.9, Blue–Teal 10.3, Teal–Green 10.7. Avoid giving two
of these to partners whose people overlap, and always show the partner's
**name** next to its color, so nobody depends on color alone (WCAG 1.4.1).

**Not recommended:** Orange (the app's "needs attention" color; a warning
would vanish on an orange partner's screens) and Cranberry (close to the
error red, distance 6.9). Shown for Lauren's choice.

**A collision to decide:** CESLC's dark-mode accent is pink (#F29FC5, today's
look), so a **Pink** partner would look the same as CESLC in dark mode
(question 3).

**Proposed for the seed partners** (staging and local only; production
partners are set by an admin after approval, question 1):

| Partner (seed) | Color |
|---|---|
| Charles E. Smith Life Communities | Purple (default) |
| Comprehensive Housing Assistance | Blue |
| Mather | Teal |
| Asbury Methodist Village | Green |
| Winter Growth | Gold |
| Splendido at Rancho Vistoso | Indigo |
| Arbor Place | Pink, if question 3 keeps it for partners; otherwise Teal (shared) |
| Saint Mary's Communities | Blue (shared: no musicians in common with the other Blue partner in the seed) |

Seven recommended colors for eight seed partners means one is shared. A
color is a recognition aid, not an identity; sharing is fine when two
partners don't share people (question 5).

---

## 5. Settings

**First version: two partner settings, nothing else.**

| Setting | On `Partner` | CESLC (the default every new partner starts from) | Who edits |
|---|---|---|---|
| `theme` | One of a fixed list: `purple`, `blue`, `teal`, `green`, `gold`, `pink`, `indigo` (enum `PartnerTheme`) | `purple` | Admins (Admin → Partners) |
| `short_name` | Text, up to 20 characters, for the filter and color markers ("CESLC") | "CESLC" | Admins |

- A **fixed list**, not any hex code: each theme's accessible variants are
  checked once, in code, so an admin can't pick a color that fails contrast.
  Adding a color later is one migration (adding an enum value is safe for
  older phones) and one code change.
- **Why so little:** the settings that really differ (billing, contacts,
  time zones, detailed notes, targets) already live at the right level
  (section 1). Moving them to `Partner` would lose precision: billing
  changes per season, and detailed notes are per building.

**Candidates for later**, each a separate decision:
- **Deadlines per partner:** `schedule_internal_due_day` and
  `schedule_partner_due_day` as partner overrides of the global `Setting`,
  if a partner asks for its calendar on a different day.
- **Detailed notes by default** for new buildings of a partner (still set per
  `Site`).
- **Calendar PDF options** (for example a column a partner asks for), if a
  partner other than CESLC needs one.
- **Partner-specific planning columns** like the Hebrew Home "Anticipated
  Cost", only after the SCHEDULING-REVISION section 7 conversation.

---

## 6. Where the partner's look shows

| Surface | Partner color? | Why |
|---|---|---|
| Program pages, Site Details and the D21 sheet, date and documentation screens (web and phone) | **Yes**: the accent (buttons, links, selection, chips, focus) | The space you're working in |
| Mixed screens (Home, To do, Calendar, My week, My invoices) | **Iris purple**, with each item's partner color as a dot or stripe and its short name | Several partners at once |
| Admin partner and building pages | **Yes** | Shows the admin which partner they're editing |
| The D21 sheet's cells | **No**: the workbook's greys, whites and yellows stay; only the selection outline and buttons take the accent | The workbook look is the point of D21 |
| Partner calendar PDF | **No**: Iris logo and Iris purple header, as now | Iris's document, sent from Iris to the partner |
| Partner invoices, musician invoices | **No**: Iris | Financial documents from Iris |
| Emails (to partners, staff and musicians) | **No**: Iris, plain | Sent from Iris; colors in email are unreliable |
| Login, password and invite pages | **No**: Iris | Nobody's partner is known yet |
| Installed app icon and browser color (`manifest.ts`) | **No**: Iris | One app |

---

## 7. Checked against the code (step 3)

- **Schema.** `partner` has no theme or short name; two new columns on it,
  with defaults (`purple`, and the display name for the short name), so no
  existing row breaks. Adding columns and an enum is safe for phones in the
  field (expand, then contract: nothing is renamed or removed).
- **Row Level Security: a real gap.** `partner` is **readable by admins
  only** ("partner: admins read", migration `20261122120000`). Musicians and
  Iris Supervisors can read their residencies (`can_view_residency`) and
  buildings, but not the partner row, which also holds billing address and
  billing email. So the theme can't simply be read from `partner`. The plan:
  one database function, `my_partner_themes()`, that returns **only** id,
  short name and theme for partners of residencies the person can see
  (`can_view_residency`), and every partner for admins. No billing data
  crosses. Admins keep editing through the existing admin-only policies.
  (Ryan's side: permission tests for a musician on one partner, a musician
  on two, an Iris Supervisor, an admin, and a past musician.)
- **Website.** The three CSS variables already carry the accent through
  about 50 files, so a `data-partner-theme` attribute on the residency
  layout themes every program page. Two invoice tables use `brand-purple`
  directly for their total line, and the PDFs hard-code `#411F50`; those
  stay purple on purpose (section 6).
  The mixed screens need the filter and the color markers.
- **Phone app.** `theme.ts` is a constant imported by 9 files; it becomes a
  function and a context. The phone already loads each date's residency, so
  it can look up the theme from one cached call to `my_partner_themes()`
  (kept offline with the rest of the cached data, OFFLINE-SPEC).
- **Types.** `npm run db:types` after the migration (CLAUDE.md).

---

## 8. Decisions and sections D22 touches

- **DOMAIN-MODEL section 1, `Partner`:** two attributes, `theme` (enum
  `PartnerTheme`) and `short_name`; a note that the partner is the "space"
  of every residency under it.
- **DOMAIN-MODEL section 7, Permissions:** a new row: "See a partner's
  short name and theme: anyone who can see one of its residencies; edit
  them: admins." "See and edit `Partner`" stays admins only for everything
  else (billing included).
- **DOMAIN-MODEL section 6, `Setting`:** a note that partner overrides of
  the due days are a candidate, not built.
- **GLOSSARY Part A:** "community" (team word) → `Partner` is unchanged; a
  new row "a community's color", "partner color" → `Partner.theme`.
- **D4** (Partner / Site / Location): unchanged; D22 builds on it.
- **D21** (the sheet): the selection outline and buttons take the partner's
  accent; the workbook cell colors don't.
- **REQUIREMENTS, Accessibility:** every theme meets WCAG 2.1 AA by
  construction.
- **CLAUDE.md:** the D22 row; nothing in the three-languages rule changes
  ("community" never becomes an identifier).

---

## 9. Pull requests, in order

| # | Pull request | Side | Depends on |
|---|---|---|---|
| 0 | **This plan**, the swatch picture and the D22 row in CLAUDE.md (docs only) | Ryan | – |
| 1 | **Theme tokens and CESLC:** the theme list in `globals.css` and `theme.ts` (CESLC = today's values, so nothing visibly changes); `Partner.theme` and `short_name` with defaults; `my_partner_themes()`; the residency pages wear their partner's theme; admins pick a partner's color on Admin → Partners. Seed partners get their proposed colors | Ryan (database, tests), Lauren (looks) | 0 |
| 2 | **Markers and the filter:** color dots and short names on mixed screens; "Showing: All partners ▾" on the website and the phone | Lauren prototypes, Ryan tests | 1 |
| 3 | **Phone theming:** date and document screens in their partner's color | Lauren, Ryan tests | 1 |
| 4 | **Partner settings** beyond the theme, one at a time, each decided first (section 5, candidates) | Either | 1 |

PR 1 is invisible for CESLC people and safe to ship first; the others can
wait for Lauren's look and feel.

---

## 10. Open questions

> **Answered by Lauren, Nov 29, 2026:** every recommendation is accepted,
> including new colors beyond the brand guide's four (brand blue plus the
> new colors marked recommended) and the permission rule in question 10.

A recommendation follows each.

1. **Colors.** The brand guide gives four colors and no partner colors.
   Partner spaces need more, so the guide would be extended with new ones.
   Lauren picks from the swatches (or brings her own, perhaps from the brand
   designer; the app derives accessible variants of any color), and assigns
   them to real partners on Admin → Partners after PR 1. _Recommend: blue
   from the brand, plus the five new colors marked recommended, starting
   from the seed assignment in section 4._
2. **Filter or mode.** Mixed screens show every partner with a filter
   ("All partners" by default), rather than one current partner for the
   whole app? _Recommend: the filter; a mode can hide another partner's
   deadline._
3. **CESLC in dark mode** is pink today, which collides with a Pink partner.
   Keep CESLC's pink and don't offer Pink to partners, or give CESLC a
   lavender dark accent (#B592C6, derived from its purple) and keep Pink?
   _Recommend: keep CESLC exactly as today and hold Pink back until a
   seventh color is needed._
4. **Partner logos:** none on screens, PDFs or emails? _Recommend: none; the
   name and color are enough, and outward documents are Iris's._
5. **Shared colors:** may two partners share a color when they share no
   people? _Recommend: yes; the name always shows next to the color._
6. **Orange and Cranberry:** leave them out because they compete with the
   app's attention orange and error red? _Recommend: leave them out._
7. **New partners:** start as Purple (like CESLC) until an admin picks, or
   must the admin pick a color when adding a partner? _Recommend: the admin
   picks when adding; existing partners start as Purple._
8. **Settings in version 1:** only theme and short name? _Recommend: yes;
   the rest already lives at the right level._
9. **Outward documents** (partner calendar PDF, invoices, emails) stay
   Iris-branded? _Recommend: yes._
10. **Who sees a partner's name and color:** everyone who can see one of
    its residencies, through `my_partner_themes()`, never the billing
    details? _Recommend: yes. A permission rule, so it needs Lauren's yes._
11. **Mather:** each Mather building is its own `Partner` in production
    (v0.47), but the seed has one Mather partner with three buildings. Give
    each Mather partner its own color, or one shared "Mather" color?
    _Recommend: one shared color for all Mather partners, since they're one
    organization to musicians._

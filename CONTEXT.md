# Prep Bay Planner — Domain Glossary

> **How this file is organised.** This is the glossary and the settled behaviour of each term. What was built, when, which bug it fixed and how it was verified lives in [CHANGELOG.md](./CHANGELOG.md).

## Job

A single, independently-addressable booking under one event and department. An
event+department can contain **more than one Job** when there's a genuine
calendar gap between bookings (e.g. ships this week, comes back, ships again
next week) — these are two Jobs, not one job with two phases.

Each Job has its own:
- Bay allocation (count and position)
- Phase staffing (pull/build/techs, including who's assigned to each phase)
- Bay/date/location overrides (quarantine tag, prep/ship date changes, etc.)

Keyed internally by `eventId|dept` plus a `#jN` suffix for the second and
later Jobs under one event+department (the first/only Job keeps the plain
`eventId|dept` key, so existing data for the overwhelmingly common
single-Job case needs no migration). Fixed 2026-08-11: phase staffing was
previously keyed per bay-rendering segment (`|sN`), which meant it
fragmented on *any* segment boundary, not just a true Job boundary —
re-keyed to the Job (`#jN`) instead, matching the bay override fix in the
same change.

Note: `state.assignments` / `buildAssignPanel` (a separate TPM/Lead/Team
panel) exists in the code but has no call site anywhere in the app as of
2026-08-11 — it's dead code, not the mechanism behind the "staff tagged to
both jobs" bug. The actual staffing users see and edit is the phase
staffing above.

Fixed 2026-08-12: a second, separate bug with the same symptom (phase
staffing appearing to carry over between two real Jobs on one event). Jobs
too small to get a bay allocation (below the min-PID threshold) never went
through Job-splitting at all — the Jobs List and the detail panel's
fallback synthesis both collapsed every order for an event+department into
one blob with no `jobN`, which always resolved to Job 0's phase key
regardless of which booking was actually open. Both paths now run the same
gap-detection the bay-allocated path already used, so a below-threshold
event with two genuine Jobs gets two distinct rows/keys like everything
else. The detail panel also shows the *previous* Job's pull/build/techs
staffing as a read-only reference line (never auto-filled) so a new Job
isn't flying blind while still starting genuinely empty.

Fixed 2026-08-13: the real root cause of the "carries over" reports that
kept surfacing after the fix above — `jobN` was a *positional* index into
Job-splitting, and Job-splitting only ever saw orders from the current
viewing window (`ws`, the Monday of the current week — recomputed fresh on
every rebuild/upload, see Prep Bay's shared-pool note for the general
pattern of state keyed off things that quietly aren't stable). Once an
older booking's orders aged out of that window, every later booking's group
index shifted down by one — the second booking (`#j1`) silently became
`#j0` and inherited the first booking's stored phase staffing/overrides,
since they now resolved to the identical key. Confirmed on a real event:
a September booking displayed a June booking's crew because both
independently computed as `jobN=0` at different points in calendar time.
Fixed by detecting groups over the event's *full, unwindowed* order
history and assigning `jobN` from each group's position there — the
window is now only used afterward, to decide which already-numbered
groups are in view. `jobN` (and therefore every key derived from it) is
now stable for the life of the booking, not just for the life of the
current browser session.

Detected automatically from the underlying order data: a true gap in PID
demand (no kit in the warehouse between two clusters of orders) marks the
boundary between two Jobs. The code's internal/rendering term for a
contiguous stretch of a Job's timeline is "segment" — every Job has at least
one segment; not every segment boundary is a Job boundary (see Split, below).

## Split

A **manual, deliberate action** the user takes on a single Job to divide its
bay footprint at a chosen date — for example when a job's PID grows partway
through and no longer needs to reserve its peak bay count for the whole
span.

A Split is **not** a Job boundary. The two pieces produced by a Split share
phase staffing. What varies independently between pieces is bay *count* —
but all pieces stay anchored to the **same starting bay**; only the width
grows or shrinks at each split point (confirmed 2026-08-11 — e.g. days 1-2
use bays 3-4, days 3-4 use bays 3-6, never a jump to a different bay range).

This is deliberately lighter-weight than a Job boundary — the user is
choosing to make bay use more efficient, not declaring two bookings. It is
never inferred automatically: even though the system can already detect
that a Job's bay demand changes over time, it must not act on that by
itself — the user decides when and where to split.

Triggered via "Split here" on the right-click assignment picker, which
prompts for the split date. Stored as `jobOverrides[key].splits` (a list of
ISO dates) on the Job, forcing a bay-allocation boundary at each one. The
bay count for each individual portion can then be set with "Set bays for
this portion" on the same picker (stored as
`jobOverrides[key].splitBays[portionStartDate]`) — without this, a portion's
bay count still just follows its own PID automatically, same as before.

## Job — Order-ID Split

Added 2026-08-15. A manual override for events that never get a true
calendar gap — a rolling blanket contract like "M9 - 2026" where each
individual client booking preps before the previous one ships, so the
automatic gap-detection Job-splitting (above) leaves the whole thing as
one Job indefinitely, potentially spanning a year. Confirmed against a
real export: eight genuinely distinct venue bookings under one event
chained together with zero true gaps between them.

Grouped by **Order ID** rather than dates or Description text — a far more
reliable signal, since each distinct booking already carries its own Order
ID in the source data (multiple order lines can share one Order ID; those
all belong to the same piece). Triggered via "Split into separate Jobs..."
on the right-click picker or a matching button in the detail panel (shown
only when an event+department has more than one distinct Order ID) —
opens a checklist of the detected sub-bookings (name, dates, PID) to tick
which become their own Job, with each name editable (defaults to the order
line's own Description; there's no other way to rename a Job in the app).

An unticked Order ID never starts its own piece — its lines fold into
whichever kept piece is date-nearest (overlapping counts as touching),
so unchecking one reattaches it rather than leaving it stranded. Once
turned on for an event+department, it's a standing mode: any *new* Order
ID that shows up in a future upload automatically becomes its own Job too,
with no need to revisit the checklist.

Splitting fundamentally changes what `#jN` means for that event+department,
so any bay overrides/date overrides/phase staffing already sitting on the
old, unsplit Job can't be safely mapped onto the new pieces — confirming
the split warns first, then discards all of it; every new piece starts
empty. Undoing a split reuses the existing Merge toggle (below) rather
than a separate mechanism — turning Merge on collapses everything back to
one Job exactly the way it already does for ordinary gap-detected splits,
and turning Merge back off restores the Order-ID split exactly as
configured, since the split's own config is never cleared by merging.

Implementation note: grouping must key on Order ID directly across the
whole order list, not scan sequentially within one date-gap group — a
booking's own lines aren't always chronologically consecutive (one venue's
three lines on the 1st/2nd/3rd with a second venue's single line landing
on the 2nd, right in the middle), so a consecutive-only scan splits the
same Order ID into multiple pieces (confirmed against the real data, fixed
before shipping).

## Merge

The inverse of automatic Job detection: forces every booking under one
event+department to share a single Job — one bay allocation, one set of
phase staffing — even though the underlying order data has a genuine gap
that would otherwise split them. For when the gap is a data quirk, not a
real second booking.

Coarse by design: merges *everything* under that event+department back
into one Job, rather than picking specific pairs to combine. Toggled via
"Merge with other booking(s) under this event" / "Un-merge" on the
right-click picker. Stored as `state.jobMerges[eventId|dept] = true`.

## Manual Job

A Job created directly in the planner rather than sourced from the Power
BI export — for real work the export doesn't capture. Full participant in
everything a normal Job gets: bay allocation, quarantine/in-dept tagging,
Summary capacity. Has a name, department, status, and an overall
start/end (the whole period it's "out"), but no PID-driven segments —
its bay use is defined entirely by its **Touch Points**.

Can optionally carry a `linkedEvent` (a real Event Number) purely for
traceability and to auto-fill the Name from the real event — revising the
earlier 2026-08-11 decision that Manual Jobs must always be fully
standalone. That call turned out wrong in practice: without it, a Manual
Job for real event-adjacent work had no way to inherit the event's name
and fell back to the generic "Manual Job" label (confirmed 2026-08-12).
The link is display-only — a Manual Job is never merged into the real
event's own Job/bay data.

## Touch Point

One date range within a Manual Job when it actually needs attention —
e.g. kit that's out on hire for six weeks but comes back in for a swap
twice during that time. Each touch point is independently marked as
either:
- **Needs a bay** — kit physically returns; gets a real bay allocation
  (its own position/count, like a Job) and renders as a normal bay block.
- **Doesn't need a bay** — a visit/swap with nothing returning to the
  warehouse; renders as a small marker in its own row, never a bay block.

Nothing renders on the planner between touch points — a Manual Job is
invisible except on the specific dates something is actually happening
(confirmed 2026-08-11: a continuous "still out" bar across the whole span
was considered and rejected as too messy). Only touch points landing on a
weekend/bank holiday feed into OOH — the job's overall out-span does not,
even though it may cover many weekends nothing happens on.

## Sub Hire

A rental item sourced from an external vendor (via a Purchase Order) to
cover a shortfall in-house stock can't meet — distinct from a Job, which
is Solotech's own kit. Sourced from the "PO List" export, filtered to only
the Events actually visible on a site's timeline right now (not just
site-code matched).

Shown on the planner as a block spanning **Pickup From Show Site** (when
the item is back in the building) to **Return To Vendor** — not "Receive
From Vendor," which exists in the data but isn't used for display. One
event can carry many PO lines with different dates and statuses, so
lines are grouped by (event, pickup date, return date, status colour);
anything differing gets its own block rather than merging incompatible
colours or dates into one.

Status colour is a deliberately coarser bucket than the PO's literal
status text: **Received**→green, **Open** and **Approved**→yellow (both
"not confirmed as physically here yet"), **Pending Approval**→red,
**New** and any blank/unrecognised status→white (uncommitted, the same
role **Quote** plays for Jobs, confirmed 2026-08-12).

## Return

Kit coming back from a job, sourced from the "Returns Order List" export
(`Order_List_rtns.xlsx` — same shape as the main Order List but with
`PickupDate`/`ReturnDate`/`ReturningSite` columns). All order lines sharing
an EVENTID are grouped into one Return: the block's **start** is the
earliest `PickupDate` among the lines carrying the significant PID (small
stragglers below 5% of the total, or below 20 PID, are ignored so they
can't drag the start earlier than the bulk of the kit); the block's **end**
is the *latest* `ReturnDate` across every line, stragglers included — even
a small remaining item still holds the bay until it's genuinely back
(confirmed 2026-08-15, replacing a PID-based working-days estimate
(`deprepBaseDays`/`deprepExtraPer` in Settings) that never looked at the
actual return dates in the data at all; that estimate is now only a
fallback for when a Return has no usable ReturnDate). Below the bay
threshold, a Return doesn't get a bay — it renders as a row in the
collapsible RET list instead, but start/end are computed identically
either way.

Fixed 2026-08-15: `isoDate()` (the function every raw Excel cell goes
through) had a timezone bug that showed up specifically for Returns —
confirmed against the real export with the real SheetJS parser: this
particular file's date cells parse to `Date` objects built at **local**
midnight (e.g. `2026-08-27` UK-local becomes `2026-08-26T23:00:00.000Z`
during BST), not UTC midnight. Reading such a value back with
`.toISOString()` (always UTC) silently returns the day before. `isoDate()`
now detects which clock (UTC or local) reads exactly midnight on a given
`Date` and reads the calendar date back with the matching getters, so it's
correct regardless of which convention produced the value. Other date
sources in the app (e.g. absences) don't go through Excel parsing at all,
which is why only Returns showed the symptom.

## Prep Tech / Pull & Scan window / Engineer window

Added 2026-09-16, replacing the old rigid three-stage chain (pull → build
→ techs, each auto-starting when the previous ended). Per Job:

- **Prep Tech** — one person who owns the build for the whole job. No
  timed window of their own; shown as a purple chip (first name). Picker
  lists staff with the `Prep Tech` / `Senior Prep Tech` role first but
  allows anyone, because the roster's roles aren't fully maintained.
  **Sticky (2026-09-17):** the chip is *not* laid out inline with the
  ship-time/NO ENG badges any more -- it's a separately-positioned element
  (`.pt-sticky`) that a scroll listener on `#pw-${site}` repositions on
  every horizontal scroll, so it tracks the visible left edge of its own
  job block instead of scrolling off-screen with a long job. Clamped so it
  never leaves the block's own bounds. CSS `position:sticky` doesn't work
  for this -- the job block's own `overflow:hidden` becomes the nearest
  scroll container for its children, so sticky resolves against the block
  (which never itself scrolls) instead of `.planner-scroll` further up.
  Confirmed empirically before shipping; see `renderSitePlanner`'s
  `_updatePtSticky` for the implementation.
- **Pull & Scan window** (blue) — who's physically pulling/scanning, and
  when it ends (starts at the prep date). Can include the Prep Tech via a
  one-click "+ [name]" chip.
- **Engineer window(s)** (green) — the engineers/techs coming in to prep
  with the kit (freelancers allowed). **Multiple, independent windows
  (2026-09-17):** an engineer doesn't always stay until the job finishes,
  and a second engineer can cover a separate stretch entirely (someone in
  on one day, someone else on another) -- so `jobPhases[key].engWindows`
  is an ARRAY of `{start,end,people}`, each with its own start AND end,
  neither auto-chained off the other. Only window 0 still falls back when
  it has no dates of its own (pull-end → job end, for continuity with old
  single-window data); any window added after that defaults to the job's
  own start/end so it's immediately editable. Both dates are always plain,
  directly-editable inputs in the job detail panel now -- not hidden
  behind "override dates" the way the old single window's dates were
  (that burial was itself the bug: an admin-set end date needed the
  advanced toggle just to become visible). `resolveEngWindows(phKey,
  jobStart, jobEnd)` returns the resolved array; `addEngWindow`,
  `removeEngWindow`, `setEngWindowField`, `addEngWindowPerson`,
  `removeEngWindowPerson` manage it. Each window renders as its own green
  stripe on the block (was one stripe for the old single window).
- **No engineer** — an explicit per-job toggle → red ⚠ NO ENG badge on the
  block. Merely unassigned stays quiet (otherwise every future job would
  scream and the flag would mean nothing).

**BUILD is retired** as a timed window — it's "the job minus pull & scan",
owned by the Prep Tech. Stored shape: `jobPhases[key] = {prepTech, pull:
{start,end,people}, engWindows:[{start,end,people},...], noEngineer,
shipTime}`. Old records migrate idempotently on load and after every
Supabase snapshot merge (a snapshot can re-introduce old-shape records):
build's first person → Prep Tech, build dates dropped, techs → eng
(`migrateJobPhasesV4`), then singular eng → `engWindows:[eng]`
(`migrateJobPhasesV5`, 2026-09-17).

**Bug: phase staffing only ever reached localStorage (fixed 2026-09-18).**
`saveJobPhases()` has only ever written `localStorage`; there was no
Supabase table for it. An edit stayed on the browser that made it until
the next full data rebuild happened to push a Supabase `snapshots` row
containing it -- other users, or the same person on another device, never
saw it in between. Fixed with a new `planner_job_phases` table (one row
per phase key, migration in scratchpad `planner_job_phases.sql`, RLS
disabled like the rest of this app's tables), following the exact pattern
`planner_assignments` already established: `loadJobPhasesFromDB()` pulls
everyone's current state in on login (called alongside `loadAssignments()`
in `completeLogin()`, DB wins over local on conflict since it's the fresher
source); `syncPhaseKeyToDB(key)` pushes one key's edit out immediately,
called from all 8 individual edit functions (`setJobPhase`,
`addPhasePerson`, `removePhasePerson`, `addEngWindow`, `removeEngWindow`,
`setEngWindowField`, `addEngWindowPerson`, `removeEngWindowPerson`) right
alongside the existing `saveJobPhases()` local-cache write, plus the
job-split bulk wipe (`discardJobDataForEventDept`). `localStorage` stays
as a fast local cache/offline fallback; Supabase is now the actual source
of truth other users pull from.

Caught while testing, before shipping: `setJobPhase` clears
`shipTime`/`prepTech`/`noEngineer` via `value || undefined` rather than a
real `delete`, so a fully-cleared phase record can still be a non-empty
object like `{shipTime: undefined}` -- a naive `Object.keys(data).length
=== 0` emptiness check would call that "non-empty" and re-POST a ghost row
forever instead of deleting it. `syncPhaseKeyToDB` checks
`Object.values(data).every(v => v===undefined)` instead, so a genuinely
all-undefined record still triggers the DELETE branch. No polling/live
refresh while a tab stays open (matches `loadAssignments`'s existing
scope) -- a change made by someone else shows up on this browser's next
login or reload, not instantly in an already-open tab.

**Second bug, caught in production the same day:** the table shipped with
RLS enabled despite choosing "Run without RLS" in the SQL editor's dialog
-- Supabase can default a new table to RLS-on regardless of that choice.
With RLS on and no policies, every write from the app's anon key was
rejected (401: "new row violates row-level security policy"), and
`syncPhaseKeyToDB` swallowed the failure completely silently -- edits
looked saved (they were, locally) but never reached the shared table, so
no one else ever saw them, with nothing anywhere to diagnose it from.
Confirmed directly against the live Supabase project via `curl` (GET
returned 200 with zero rows -- RLS quietly filtering everything out;
POST returned 401) before touching any code. Two fixes: (1) `alter table
planner_job_phases disable row level security` -- appended to
`migrations/planner_job_phases.sql` as a follow-up note, matching every
other table in this database; (2) `syncPhaseKeyToDB` now checks `res.ok`
on both the POST and DELETE branches and surfaces a toast ("Staffing
changes aren't saving to the shared database (HTTP NNN) -- ask Jay to
check Supabase") the first time a write fails in a session, via a
`window._phaseSyncWarned` flag so it doesn't nag on every keystroke if
the underlying problem persists. General lesson: a fire-and-forget global
sync that fails silently is genuinely hard to diagnose from the
symptom alone ("can't see the updates") -- worth a visible signal even
though `saveAssignment`, the pattern this was modeled on, doesn't have
one either.

## Pull/scan progress

Added 2026-09-17. Source is the Order List's own `% QTY Filled` column
(matched loosely by header name containing "filled", not one exact
string, since exact spelling isn't pinned down across exports; normalizes
either a 0..1 fraction or a 0..100 number to a 0..1 fraction). Per job:
Σ(`% QTY Filled` × `Total PID QTY`) ÷ Σ(`Total PID QTY`) across its order
lines -- `computeOrdersPullPct()`. Shown two ways:
- **On the block** — as a brighter fill overlay inside the blue PULL/SCAN
  stripe (width ∝ %), plus a text label ("NN% scanned", combined with
  staffing names when the stripe is wide enough to show both).
- **Site roll-up** — `computeSitePullRollup(site)`, shown in the frozen
  site header bar. Scoped to jobs that are *started and not yet shipped*
  only (not-yet-started jobs have nothing scanned by definition; shipped
  jobs are done) so the number reads as "how's what's in progress right
  now", not diluted by the whole window. Dedupes order lines by oid across
  bay-rendering rows so a job spanning multiple bays isn't double-counted.

Both return `null` (not `0`) when there's no PID/percentage data to weight
against, so "nothing to show" and "0% scanned" stay distinguishable.

## Summary page structure

Overhauled 2026-09-17 (previously one big per-site table mixing dept rows,
STAFF, and TOTAL together). Each site is now its own self-contained block:
- **Headline strip** (always visible, first thing you see) — Bay % (this
  week's TOTAL bay-day utilisation), Phase % (`computeSitePullRollup`,
  the same live "now" number as the site header badge, not a per-week
  figure), and PID this week (job-size workload). "This week" = the week
  column containing today, or the nearest one if today falls outside the
  displayed window.
- **Staffing** — its own section now, split out from the dept table
  (previously a row inside it). Per-week staff-availability %, unchanged
  math.
- **Dept breakdown** — collapsed by default behind a "▸ Dept breakdown"
  toggle (`state.summaryDeptExpanded[site]`, `toggleDeptBreakdown(site)`).
  Contains the per-dept-per-week bay-day table plus the TOTAL row (the
  per-week bay% trend behind the headline's current-week snapshot). Not
  the primary metric any more, but still there for anyone who wants the
  detail.

PID/week also appears on the main grid: a `.week-band` row in each site's
date header (above the day cells), one cell per week showing `PID NNNN`
for jobs touching that week -- same weekPid math as the summary
(`buildSummaryData`'s `siteWeekVals[i].pid`), computed independently off
`visible` in `renderSitePlanner` so it respects that site's own live
status/dept filters rather than depending on the summary tab having built
first.

## My week

Added 2026-09-16. A per-site dropdown in the frozen site/status bar that
highlights one person's working week: jobs they're on (Prep Tech, pull &
scan, or engineer window) and STAFFING cells where they're off or
covering stay at full strength; everything else dims to 35%. It
highlights rather than hides — in a shared bay grid, what's around your
job still matters. Defaults to Everyone (confirmed 2026-09-17, overriding an
earlier "auto-select yourself" default that people found presumptuous);
remembered per browser (localStorage) if explicitly picked, never
persisted globally; a view filter, so every role including Viewer can use
it. The dropdown only lists names with an actual assignment on that site
right now (Prep Tech, pull & scan, engineer window, or OOH/weekend cover)
-- never the whole roster, so it can't offer a name that would highlight
nothing.

**Highlight me (2026-09-17):** a one-click "⭐ Highlight me" button sits
next to the dropdown, always targeting the logged-in user
(`state.currentUser.displayName`) regardless of whether they currently
have any assignment (unlike the dropdown, which is assignment-filtered).
Hidden entirely if that display name isn't a roster name at all (a
login-only account with no matching staff entry has nothing to
highlight). Toggles: click again while active to clear back to Everyone.
The dropdown remains for picking anyone else.

## Frozen layout

Added 2026-09-16. An in-session edit to one job (dates, bay count,
location, status, exclude, split/merge, drag) re-places **only that job**;
everyone else keeps the bay they already had. Before this, every edit
re-ran the greedy allocation for the whole site (RES first, biggest PID
first, earliest prep), so changing one date visibly reshuffled unrelated
jobs — the "live reshuffle" people found confusing.

Placement rule for the edited job, against the frozen occupancy of
everyone else: explicit bay pick (from a drag) → its previous bay if still
free at the new dates → first free run of bays → its previous bay with the
red conflict flag. It never bumps another job: a clash is shown, not
hidden or resolved silently.

The only things that re-flow everything are a full rebuild from source
data: the ↺ Refresh button, a page reload, or a new upload. ↺ Refresh
shows a count of edits since the last re-flow so a gap or clash reads as
"I haven't refreshed" rather than a mystery. Implementation seam: every
edit path already funnelled through `applyOverridesAndRefresh(eventId,
dept)` and ↺ Refresh called it with `(null, null)` — same function,
`eventId` present → frozen re-place, absent → full re-flow. Positions are
snapshotted by stable job identity (`eventId|dept#jN|segment`), not block
id, because block ids encode the bay and change whenever allocation
changes. Side effect worth knowing: a drag to a different bay now actually
sticks (the `bay` it wrote was never read by the old full re-flow).

## Cover

Who's covering an out-of-hours weekend shift. Was its own row (separate
toggle) until 2026-08-14, when it was merged directly into OFF/OOH — same
conversation ("who's off" / "who's covering"), so it lives in the same
day-cells now rather than a second collapsible row. Each cell's ⭐ badge
line shows both manually-added cover (`state.cover`) and OOH auto-assignees
(from job phase staffing), deduped by name; clicking that specific badge
line opens the cover-assignment modal, while clicking anywhere else in the
cell keeps its existing absence/weekend-job-attention behaviour. Only
rendered as an addable affordance on weekend/BH days, matching Cover's own
definition -- nobody covers a weekday out-of-hours shift.

## Frozen header (architecture note)

The site name/bay-count/date-range/status-filter line and the date/month
header are both `position:sticky`, stacked directly under the main nav, so
they stay visible while scrolling down through a site's grid (added
2026-08-14). The date header specifically had to be pulled OUT of
`.planner-scroll` (the div that lets the grid scroll horizontally) and
rendered as a plain sibling instead, synced to the grid's horizontal scroll
via a CSS transform rather than living inside it.

Why: `.planner-scroll` needs `overflow-x:auto` for the wide grid to scroll
sideways, and per the CSS spec, giving one axis a non-`visible` overflow
value forces the *other* axis's computed value away from `visible` too --
so `.planner-scroll` silently becomes a scroll-container in its own right,
even though it never actually scrolls vertically itself (the page does,
moving its box within the viewport). Any `position:sticky` descendant
inside it is scoped to that box's own scroll position, not the page's --
and since that box's own scrollTop never changes, sticky-top inside it
never triggers; it just scrolls away with everything else. Confirmed
empirically 2026-08-14 by forcing a scroll and checking
`getBoundingClientRect()` on the header before shipping it. Sticky-*left*
inside `.planner-scroll` is unaffected by this and still works fine (bay
row labels, section labels) -- `.planner-scroll` genuinely does scroll on
the X axis itself, so only the Y-axis sticky behaviour was broken. Any
future sticky element meant to freeze against page scroll must live
outside `.planner-scroll`, not inside it.

## Roles & View As

Added 2026-09-15. Three roles on `planner_users`: **Admin** (everything,
including User Management and global Settings/Rules), **User** (full
day-to-day planner work — bay/date overrides, phase staffing, splits/
merges, manual jobs, blockouts, absences/cover, data uploads — but no User
Management and no global Settings/Rules), **Viewer** (read-only
everywhere). Before this they were just labels; nothing enforced a
difference beyond User Management already being admin-gated.

Every permission check reads `effectiveRole()`, never
`state.currentUser.role` directly — it folds in `state.viewAsRole`, an
admin-only, session-local (never persisted) preview mode reachable from
the user menu ("View as User" / "View as Viewer"), with a permanent
banner and one-click "Return to Admin" while active. This is what lets an
admin actually see what a role sees rather than trust the label.

Viewer enforcement is done at a small number of chokepoints rather than
auditing every one of the many onclick handlers individually: the grid's
six drag/resize entry points (`startBlockMove`, `startResizeLeft/Right/
Bottom`, `startPlaceholderMove/Resize`) each return immediately if
read-only; the right-click quick-assign/split/merge picker
(`openAssignPicker`) and the Manual Job / Blockout / Absence / Cover /
Weekend-job creation modals do the same (with a toast); the Job detail
panel and the Manual Job edit form each get their whole rendered body
wrapped in `pointer-events:none` + a nested `<fieldset disabled>` rather
than gating each field — pointer-events:none because several of the
"× remove" controls in there are plain `onclick` spans, not real
`<button>`s, so a fieldset alone wouldn't have caught those. Text stays
fully legible; only interaction is blocked.

User's "no global Settings/Rules" restriction reuses the same fieldset
technique on just the per-site bay-count/PID-per-bay inputs, the
weeks-ahead input, and the whole "Prep Logic Rules" card — Quarantine
Areas in that same panel stay editable (day-to-day, not global). User
Management and the GitHub push/deploy action are Admin-only outright.

Not individually audited in this pass: Staff Roster CRUD and a few minor
corners (e.g. per-day "dismiss weekend" toggles). Worth a look if testing
via View As turns up a gap there.

New accounts (single-add or bulk) default to a temporary password with
`must_change_password` set — the account authenticates normally but
`doLogin()` routes to a dedicated "set a new password" screen instead of
the app, via `completeLogin()`, the shared tail used by both a normal
sign-in and a completed forced change. Resetting an existing user's
password (admin action) sets the same flag, for the same reason: an
admin-set password is always temporary.

`planner_users` also has a `disabled` boolean (added 2026-09-17,
migration in scratchpad `planner_users_disabled.sql` -- reversible, not a
delete). `doLogin()` refuses a disabled account before checking
`must_change_password`.

## Staff view (unified)

Merged 2026-09-17. Settings used to have two separate, overlapping staff
UIs: "Staff & Absences" (`buildStaffCardInner`/`buildStaffListRows`, the
roster -- name/role/site/dept, no login) and "User Management"
(`renderUserManagement`, `planner_users` login accounts). Both are
retired -- deleted, not just hidden -- and everything lives in the
dedicated STAFF nav tab (`renderStaffPanel`, `panel-staff`) instead.

The roster (`STAFF_LIST`/`state.staffRoles`) is the primary record. A
login is optional per-person, created FROM a roster row via a "+ Give
login" button in a new LOGIN column, not a separate top-level add-user
flow -- `giveStaffLogin(name)` opens a small modal (username
auto-suggested by `suggestUsername()`, see "Staff invite message" below;
site defaults to the roster row's own site; role defaults to Viewer),
`submitGiveLogin()` creates the `planner_users` row via the existing
`createUser()`. Once a login exists the LOGIN column instead shows
`● username` (or `⊘ username` if disabled) with **PW** (reuses the old
`promptResetPassword`) and **Disable/Enable** (`toggleUserDisabled`,
sets the new `disabled` flag via `updateUser`) actions.

**Admin-gated:** login creation/reset/disable can grant admin access, so
it needs the same gate the old User Management panel had -- `renderStaffPanel`
itself has no role check (pre-existing gap noted below), but the LOGIN
column specifically checks `isAdminEff()`: non-admins see read-only login
status (username + disabled state) with no buttons, and the three
functions (`giveStaffLogin`, `submitGiveLogin`, `toggleUserDisabled`) all
early-return for non-admins too, in case they're called directly rather
than through a hidden button.

**Not gated (pre-existing, carried over from before this merge):** the
roster fields themselves (name/role/site/dept, absences) are editable by
any logged-in role, same as before the merge -- already noted as a gap
under "Roles & View As" above; worth revisiting together if it comes up.

**New roster categories (item 13, 2026-09-17):** `renderStaffPanel`'s
`DEPTS` gained Assets, SSI (Sales, Service and Installation),
Coordination, and Account Management (Corporate already existed,
reused). These are roster-level dept/team categories only -- job-title
`ROLES` in the same panel are unchanged, and `buildSummaryData`'s own
(differently-scoped) `DEPTS` constant -- the real bay-occupying job
departments used for bay-day utilisation -- is untouched too, since none
of the new categories do bay work.

Adding a brand-new person to the roster (item 11) was already
plain-text-only before this merge -- the "Add person…" field +
`addStaffMember()` in `renderStaffPanel` take just a name, no username.
Username only ever gets suggested later, at "Give login" time (above).

## Roster upload leaver detection

Added 2026-09-17. `parseStaffRoster()` (the "Upload Roster" flow, a
single flat Name/Site/Dept/Role/Active sheet -- distinct from the
absence workbook's per-site/dept sheets) already removed anyone
explicitly marked `Active: NO` in the file (unchanged, a deliberate admin
action). New: after processing, anyone still on `STAFF_LIST` who simply
has **no row at all** in the upload (not explicitly marked inactive, just
missing -- e.g. a deleted spreadsheet row) is treated as a *possible*
leaver, not an automatic one: `confirmLeavers(names)` shows a modal
listing them and asks before doing anything, since "missing from this
file" is a weaker signal than an explicit Active=NO and could just mean
an incomplete export.

Confirming (`deactivateLeavers` → `deactivateStaffMember`, reversible):
- `state.staffRoles[name].inactive = true` -- the roster entry is kept,
  not deleted, so past assignments/absences stay intact.
- If they have a login, it's disabled the same way as the STAFF panel's
  own Disable button (`updateUser(id,{disabled:true})`), admin-gated the
  same way for the same reason (can affect admin accounts).

Reactivating (`reactivateStaffMember`) just clears the flag -- doesn't
re-enable a disabled login automatically, since that's a separate
judgment call. Reappearing in a *later* roster upload also auto-clears
`.inactive` (coming back on the spreadsheet counts as coming back).

`renderStaffPanel` hides `.inactive` people by default, with a
"Show N inactive" checkbox to reveal them (dimmed row, INACTIVE tag,
Reactivate button per row).

## Multi-month import

Added 2026-09-17 (last of the batch, deliberately -- the riskiest one).
`loadedFiles[key]` used to hold one raw XLSX workbook per upload slot;
it's now always an array of `{wb, name, size, lastModified}`, uniformly,
even for slots that only ever get one file -- so there's one data shape
rather than two code paths. Event List, Order List, Returns Order List,
Returns Event List, Transfer Prep Details and Transfer Reception
(`MULTI_FILE_KEYS`) get `multiple` on their file input and accept several
files at once (a different month's export each); Staff & Absences and Sub
Hire PO List stay single-file (staff has its own upload path already, out
of scope here; sub hire wasn't part of the confirmed list). Dropping or
re-selecting the same file (matched by name+size) replaces its old copy
rather than duplicating it; each file in a multi-file slot can be removed
individually (`removeSlotFile`).

`mergeSheetRows(entries)` combines a slot's files into one row set for
`buildPlanner` (replacing plain `sheetToRows` at all six call sites, plus
Sub Hire since it went through the same now-always-an-array
`loadedFiles`). De-dupe key is **EVENTID + Order ID only** -- deliberately
NOT also PREPDATE/ShipDate, even though the combined-import requirement
was first phrased that way. Reasoning, found by testing before shipping:
those date fields are exactly what a re-export can carry an *update* in
(a job's ship date pushed back between two monthly snapshots) --
including them in the identity key makes the old and new versions of the
same order line look like two unrelated rows instead of one the later
file should override, which is the opposite of "later wins". Later-ness
is the file's own `lastModified`, independent of array/upload order.

View window: `windowEnd` (from `weeksAhead`) now extends to cover the
latest `ShipDate` found across the combined event+order rows, never
shrinks below the weeks-ahead default -- a multi-file import can
genuinely run past that setting, and the alternative was silently
truncating jobs off the end of the view.

## Summary page: per-week rows vs. current-only headline (correction)

The first cut of "Summary page structure" above (2026-09-17) put Bay %
and PID in a single current-week headline snapshot, on the theory that a
prominent "now" number was the point. Corrected the same day per
feedback: Bay %, PID and Staffing all need to be visible **per week**,
always on -- only the DEPT breakdown collapses. The header now only
carries the site name/bay count and Phase % (a genuinely "now" number,
not a per-week one, which is why it stays there); Total bay %, PID and
Staffing are three always-visible per-week row sections sharing one
`weekRow(label, cells)` renderer, in that order. The DEPT table's own
former TOTAL row was removed since it's now redundant with the always-on
Total bay % row above it.

**Correction #3, same day:** the per-week "card" layout from correction #2
put a repeated date label inside every single cell -- readable but wasteful
of screen space, and it meant all `weeks` (up to 17+) rendered at full
width with no way to see more than a screenful at once. Replaced with a
single real `<table>` per site: one `<thead>` row states each date once,
Total bay %/PID/Staffing are ordinary `<tr>`s in one `<tbody>`, and the
dept breakdown is a second, collapsible `<tbody>` in the SAME table so its
columns stay aligned with the rows above rather than living in a separate
table. The whole table sits in a `.sum-wrap` scroll container whose
`max-width` is sized for exactly 8 week columns (`90 + 8*72` px) --
all weeks are still in the DOM, so scrolling the wrapper reaches the rest,
but the default view doesn't make you scroll past months of data to see
this week.

## Staff invite message (item 12)

`showInviteMessage(username, tempPassword, displayName)` — a copy-paste
modal shown right after `submitGiveLogin()` succeeds. Plain text:
username, the temporary password (`Password1`, `must_change_password`
true, same convention as bulk-add before this merge), a note they'll be
asked to set their own password on first login, and to contact Jay for
resets. "Copy Invite" uses `navigator.clipboard`, falling back to
`document.execCommand('copy')`.

## Bay block zoom behaviour

Added 2026-09-15. Below 85% zoom, a bay block only had room to show the
job name — dates and phase-staffing names both disappeared, and the dates
row (`start→end · order count`) ate the space that would otherwise fit
who's actually doing the work. Since the dates are redundant with the
block's own position on the calendar (and were always in its hover
tooltip regardless of zoom), all three phase names (PULL/SCAN, BUILD,
TECH PREP) now always show whenever their own stripe is wide enough, at
any zoom level -- an initial pass only exempted PULL, on the assumption
"the prep person" meant just that one phase, but the actual ask was all
three (confirmed 2026-09-15). This costs no extra vertical space since
the three stripes sit side by side along one shared bottom row (each
spans only its own phase's date range) rather than stacked -- only the
dates/order-count row above them still waits for >=85% zoom, since that's
what's actually redundant and freeing it is what gives the stripe row
room to show names at all when zoomed out.

## Prep Bay

One physical space at a site where kit is prepped. Bays are one shared pool
per site — every department (and Returns) competes for the same numbered
bays, not a private range each (confirmed 2026-08-11, see ADR-worthy history
in session — bays used to be allocated per-department, which allowed two
departments to silently double-book the same physical bay).

## Quarantine Area

A named, per-site holding location for jobs that don't need a prep bay
(storage / no re-prep needed). Configurable per site in Settings — replaces
the old single hardcoded "Quarantine" bucket. Distinct from **In-Dept**,
which is prep done inside the department's own space and counts as overflow
capacity (not a true storage location).

## Settled in the 2026-10-02 grilling (terms; build not started)

These supersede the older definitions above where they conflict.

**Job** — one Order ID's worth of work for a department at a site, not one
event+department. An event with several orders in one department is
therefore several Jobs, each sized, bay-allocated, staffed and
min-PID-checked on its own. (Replaces: "event+department, split only on
calendar gaps". Dry-hire (DH) events are still one entry each.) Rationale
from the user: an event+department could total 944 PID while the order
being looked at was 4 PID, so the block did not describe the work.

**Return** — one per event **and returning site**: only the lines
physically coming back to a site count toward that site's Return. (Replaces:
"all lines sharing an EVENTID", which put an 18,037-PID tour, mostly
returning to another site, onto one site as 19 bays.) The per-department
PID within a Return is shown for information, not as separate blocks.

**Time off** — a person is unavailable on a day for a stated reason:
Holiday, Sickness, Compassionate leave or Other. Every reason reduces
availability the same way; the reason is for reporting. Anyone with a
site and an operational role (Warehouse Manager/Supervisor, Prep Tech,
Senior Prep Tech, Assistant, Warehouse) is shown and counted, whatever
their department; Sales/Corporate-type staff are not.

**Off-bay Job** — a Job in In-Dept or a Quarantine area is shown as the
same full block as in a prep bay (not a small chip); it just doesn't hold
a bay.

**Overridden Job** — any Job whose dates, bay position, bay count, site,
location or forced-bay setting has been changed by hand. It carries a
quiet marker on its block and can be cleared back to automatic.

**Status filter** — switching a status off removes its Jobs from bay
allocation on the next Refresh (frozen layout still applies between
Refreshes), so the board re-packs without them.

### Round 2 additions (same session)

**Job** — named by its order's own description (event ID after it); the event
name appears in the tooltip and detail panel. A **Merge** switch per
event+department still folds that department's orders back into one Job;
automatic calendar-gap splitting and the manual Order-ID split checklist
are retired, and a Job can still be renamed by hand. A Job under the
minimum-PID threshold is not drawn, but its PID still counts toward the
Summary's PID per week (bay % counts drawn blocks only). Existing
overrides and phase staffing move to the **largest-PID order** of the Job
they used to belong to; anything that can't be matched is listed, not lost.

**Return** — belongs to the site the kit is **returning to** (ReturningSite),
not the site that ordered it. It starts at the earliest pickup of its
significant lines and ends on the latest return date among its
**significant** lines (≥5% of the Return or ≥20 PID); a straggler line
outside that is shown as its own small marker on its own return date and
never stretches the block. The 1,000-PID bay threshold applies to each
site's own Return.

**Time off** — whole days only (no part-days). The Summary's weekly
staffing row shows availability %, the count off and the split by reason;
availability = (staff × 5 working days − days off) ÷ (staff × 5) over the
staff who count.

### Round 3 additions (same session)

**Sub-rental PO** — has an event and a department but no order, so with a
Job per order it attaches to the **single largest-PID overlapping Job** of
that event+department, once. A PO that overlaps no Job still goes to the
"unmatched" list.

**Migration of existing hand-made settings to per-order Jobs** — location
(In-Dept / Quarantine area), site move and excluded apply to **every
order** of the old Job (otherwise a quarantined Job's small orders would
reappear in the bays). Bay position, bay count, dates, splits and phase
staffing go to the old Job's largest-PID order only. A full backup of the
overrides and staffing tables is taken before anything is migrated.

## Summary: Total capacity + full width (2026-10-16)

Each site's summary table has a **Total capacity** row = Total bay % + staff out % (100% minus the Staffing row's availability), per week, coloured like bay %; over 100% means over capacity. Examples: 50% bays + 50% staff out = 100%; 100% bays + 50% out = 150%. Weeks with no bay use show a dash (otherwise an empty week would show only absence). It is deliberately a sum, not an average (the user first described an average, then clarified the sum). The summary table now fills the browser width with all weeks visible (equal columns, no 8-week cap); it only scrolls sideways if columns would drop under 52px (the "All" horizon). The Power BI feed is paused (user wants more testing); the feed reader in the app is dormant until `planner_feed` exists.

**Summary colours (2026-10-16):** only the **Total capacity** row is coloured: red from 90%, yellow from 75%, green below. Total bay % and Staffing are plain (no colour, no warning icons), and the dept-breakdown cells are no longer shaded. The site **PID** row moved out of the main table into the (collapsed) Dept breakdown, because the user isn't sure the PID figure is accurate. The Transfers in/out row keeps its own colouring.

**Sub-rentals from Power BI (2026-10-19):** `pull_sheets.py` now also writes `data.xlsx` (planner's sub-rentals) from the *05.01.Sublease&Transport* model (`PO_DATASET`), 632/632 rows identical to a same-day manual export. The HRC.03.01 Leave Tracker (likely the staff-absence source) can't be queried: no Build permission on its model.

## Settled in the 2026-10-22 grilling, round 1 (terms; build not started)

**PID out** — PID of kit shipping from a site in a given week, counted once on the week of the ship date, by each line's ship-from site. **PID in** — PID coming back to a site that week: Returns (by return date, at the returning site) plus transfers in. Neither is repeated across every week a Job touches. Shown per site per week next to the Transfers row.

**Uploaded / Data as of** — two separate times shown in the top bar. *Uploaded* is when the board's data was last uploaded or pushed. *Data as of* is when the data was true: the Power BI model's refresh time when it came from the script, otherwise the file's saved time. Amber when older than 24 hours.

**Dock** — a numbered space at a site, separate from Prep Bays, with a per-site count set in Settings. A Job, a Return or a Sub Hire block can sit in a dock instead of a bay. A dock holds one thing at a time (no bay count). Dock use is its own "Dock %" on the Summary and is **not** part of Total capacity.

**Pinned Job** — a Job placed by hand into a bay or dock (drag, or typing a bay number). A pinned Job never moves on Refresh or new data; unpinned Jobs pack around it. "Pin all on this board" locks the current layout. Two pinned Jobs that come to overlap (new dates) are flagged red and neither moves. A pin is a kind of override and shows the same override marker.

**New-info flag** — when an override exists and a later upload differs from what the source said at the moment of the override, the block shows an amber badge ("Ship date now 3 Nov, was 30 Oct when you overrode"). Triggers: prep date, ship date, status, site, PID changing by 20% or more. Actions: **Keep mine** or **Take new**; Take new clears only that one field.

**Return split by discipline** — a Return (per event and returning site) can be split into one block per discipline, each with its own PID, its own pickup and return dates from its own lines and its own bay count, draggable and overridable like a Job and shared with everyone. Off by default: a per-Return "Split by discipline" action plus a site-level switch to split all. Small disciplines are not merged automatically.

**Sub Hire in docks** — "suppliers" means Sub Hire blocks (vendor kit arriving on a PO); these can be placed in a dock.

### Round 2 (same session)
**Docks per site:** LON 2, BIR 5, MAN 8. A Sub Hire block in a dock holds it from arrival to return-to-vendor; if every dock is taken on those days it shows a clash and nothing else moves; Sub Hire blocks not moved stay in the Sub Hire strip. Existing hand-placed bay positions (32 Jobs) become Pinned Jobs automatically. Returns work as today (big ones take a bay, small ones sit in the RET list) and can be moved into a dock. Who can drag, pin and override is unchanged (viewers read-only); the New-info flag shows to everyone but only editors choose Keep mine / Take new. Build order: 1 timestamps + bay-size fix, 2 PID in/out, 3 pinning + new-info flag, 4 docks, 5 Return split.

## Floor plan
A read-only picture of one site's prep bays on one day, laid out as the physical floor (rows of bays, bay 1 top-left, numbering across then down), showing for each bay the Job in it and who is on it: the **Prep Tech**, the pull & scan team and the engineers for that day. It is a view of the board, not a second plan: anything moved, pinned or docked on the board shows on it. See CHANGELOG.md.

## Kit timeline (Gantt) — settled in the 2026-11-05 grilling (terms; build not started)

Prompted by the user's `MAN BIR Planner.xlsx` (one row per block of kit, amber prep → blue/green out → amber de-prep, with hand notes such as "Onto Finsbury", "Split dual to 2x Single").

**Kit timeline** — a chart with one row per Job (grouped by discipline), showing three stages from dates the planner already holds. **Prep** = the Job's prep date to its ship date. **Out** = ship date to the Return's pickup date. **De-prep** = the Return's pickup date to its return date (same start/end rules as a Return). A Job is tied to its Return by event ID. With no Return in the data yet, de-prep uses the Settings estimate and is drawn hatched ("estimated").

**Feed** — kit from one Job's Return reused on a later Job. A feed is **suggested** when: same discipline; the source's return date is at least **1 working day** (a Settings value, the *turnaround*) before the target's prep start; and PID is available. A feed can also be **marked by hand**; a hand-marked feed stays until removed, even if the dates stop supporting it. Tight feeds (gap at or under the turnaround) are amber, comfortable ones green.

**Partial feeds, no double-counting** — a feed shows how much of the target's PID it covers. One source can feed several Jobs and several sources can feed one Job, but the same PID is never used twice: kit committed to one Job is subtracted from what's available to the next. A Job is **fully fed** at 90% or more of its PID; the rest shows as a red remainder ("needs 140 PID more").

**Cross-site feed** — a feed where source and target are at different sites. Counted, but tagged **needs transfer**.

**Try-out move** — dragging a Job's bar into another site's lane on the chart is a what-if only. The chart shows the feeds it would create and break; nothing on the real boards changes until **Apply**, which makes the normal site override for everyone.

### Round 2 (same session)
**Who picks a feed** — the chart picks automatically (Jobs in prep-start order, taking kit from the source that comes back closest before the target starts; hand-marked feeds first and never overridden). An automatic feed is **suggested** until someone clicks to **confirm** it. Only confirmed (and hand-marked) feeds are permanent; suggestions are recalculated whenever the data changes. A confirmed feed is **shared with everyone**, like a pin or override.

**Broken feed** — a confirmed feed that no longer holds after an upload (the source's return now falls after the target's prep start, the source's PID has dropped, or either Job is no longer in the data). It is kept, turns red and states the reason ("A now returns 12 Nov, C prep starts 10 Nov"). Editors choose **Keep** or **Remove**. A **"N feeds broken"** button appears in the bar above each board and on the Summary, like the unmatched-sub-rent and clash buttons.

**Where it lives** — its own **Kit timeline** tab beside Floor plan, all three sites on one chart (rows grouped by discipline, then site), filters for site and discipline, zoom for days / weeks / months. Default window is the board's own window, with a button to widen to four months. Feed links are drawn between bars; cross-site ones carry the **needs transfer** tag. Anyone can read; only editors confirm or remove feeds and apply a site move; viewers are read-only.

### Build 2 additions (2026-11-05)
**Turnaround** — Settings value, working days (default 1) between a Return being back and the next prep starting. **Feed look-back** — Settings value, calendar days (default 14): a Return only feeds a Job that starts prepping within that long of it being back. Feeds are allocated Job by Job in prep-start order, from the source that comes back closest before (same site first on a tie); a feed under 10 PID is ignored. A **tight** feed is one whose gap equals the turnaround. A Job with no suggested feed shows nothing (assumed to come from stock); the red "needs N more" only appears when it has a partial feed.

### Build 3 additions (2026-11-06)
**Confirmed feed / hand-marked feed** — stored in `planner_overrides` (kind `kit_feed`, key `KITFEED|from>to`), shared with everyone. Placed before suggestions and never moved; a hand-marked feed ignores the turnaround and look-back. **Broken feed** reasons: the source is back on or after the target's prep start, the source's PID back is below the confirmed PID, or either Job is gone. A broken feed does not use up the source's PID. **Keep** records the source's return date, the target's prep date and the PID at that moment; the feed counts as fine until any of them changes.

### Build 4 / 5 additions (2026-11-06)
- **Feeds broken** button: red button on each site board bar and a banner on the Summary; opens the Kit timeline's broken list. Counts only feeds with a Job at that site.
- **Try-out**: a what-if site move for one Job on the Kit timeline only. Per viewer, never saved, cleared on reload. Not an override: the boards do not change.
- **Apply** (of a try-out): turns the try-out into the normal site override for everyone (editors only).
- **Bay fit** (of a try-out): whether the destination site has enough free bays, at the busiest point between the Job's prep start and ship date, for the bays it needs.

- **Same-site first** (suggestions): a Job's suggested feeds are taken from sources at its own site first, then, for what is left, from other sites (cross-site, needs transfer); within each, the source returning closest before prep wins.

- **Reset + welcome**: an admin action on a Staff login that sets a new random temporary password (change forced at next login) and produces a copy-paste welcome message. Not sent by the planner.
- **Last login**: when a login last signed in (admins only); can be filtered and sorted in the Staff view.

## Settled in the 2026-11-11 grilling, round 1 (built 2026-11-11, builds 1 to 6)

**Dock copy** — a large Job (400 PID or more, the existing "large" size) also appears as a block in a dock for its **last prep day(s)**, automatically. The Job stays in its bay: the dock copy is a second view of the same Job, with no PID of its own, and it can be dragged to another dock or day. The number of last days it covers is a Setting (default 1).

**Dock numbering** — each site's docks can start at a chosen number (MAN's docks are 18 to 25, not 1 to 8). A dock is "nearest" the bay with the matching position: dock 18 is nearest bay 1, dock 19 nearest bay 2, and so on.

**Returns strip** — Returns without a bay are shown as an always-open strip directly under the bays on the same page (instead of the collapsible RET list). Any Return can be dragged from the strip into a bay by hand, at any size; it then holds that bay from pickup to return date and counts as a **hand-placed Return** (pinned). Big Returns (1000 PID or more) still take a bay on their own.

**Ship order view with Returns** — Returns appear in the ship-order view as their own rows, in a different colour, view-only.

**Floor plan numbering (MAN)** — MAN's Floor plan has 18 bays in three rows of six, numbered up the columns starting bottom-right: 1 at the bottom right, 2 above it, 3 above that, then the next column to the left (4, 5, 6) and so on, ending with 18 at the top left. The planner's own bay rows stay numbered 1 to 18 from the top.

**Moving a Job on the Floor plan** — dragging a Job from one bay tile to another moves it on the board too (same move as on the planner); the physical layout itself is fixed.

**Click-for-actions** — the markers on a block (pinned, dates changed, edited, sub-rentals, new information) are not shown over the Job's name; clicking a Job opens a small strip of the buttons that apply to it (as sub-rentals already does). A small coloured dot on the block still shows that something is overridden.

### Round 2 (same session)

**Two-bay Job** — a Job that needs more than one bay is drawn as **one block across its bays**. The planner keeps the bays side by side, moving the Job or an unpinned neighbour to do it. If a hand-pinned Job makes that impossible, the second bay is drawn as a full-colour linked block carrying the same name (never a faded grey "+bay" strip). A hand-pinned Job is never moved for this.

**Auto-pinned vs hand-pinned** — new Jobs are pinned by default ("pin jobs by default" is a Setting, on). An **auto-pinned** Job was pinned by the planner: it stays put on Refresh, shows no marker and is not counted as "pinned", and if a date change makes it overlap another Job it moves to the nearest free bay. A **hand-pinned** Job was placed by a person: it never moves, shows the pinned marker and is counted, and an overlap is flagged red.

**Dock copy placement** — the copy goes in the dock nearest the Job's first bay (bay 1 → first dock, bay 2 → second); if that dock is taken that day, the next free one; if every dock is taken, a clash is shown and nothing else moves. Dock copies count toward the Summary's Dock %. A Job can be set to "no dock copy".

**Returns strip contents** — every Return without a bay: small Returns and Returns placed in a dock. A Return holding a bay stays in the bays. Each Return is a bar from pickup to return date in the same day columns as the bays.

**Dropping a Job on an occupied bay (Floor plan)** — refused, naming the Job in the way; a swap is offered only when the two Jobs cover the same dates.

**MAN bays and docks** — MAN has 18 bays and 8 docks numbered 18 to 25. LON and BIR keep top-left numbering.

**Split by bay** — a manual Job can be split into one linked Job per bay, each taking an equal share of the PID, each draggable on its own, and can be merged back.

**Block alignment** — a Job block fills its bay row from line to line, and the day and bay lines behind it line up with the block edges at every bay number.

### Round 3 (same session)

**PID per bay (by discipline)** — how much kit fills one bay, which decides how many bays a Job takes (a Lighting Job of 500 PID takes 2 bays at 250 per bay; an Audio Job of the same size takes 1 at 500). It is set per site and per discipline (Audio, Lighting, Video, Rigging, Other); a blank discipline uses that site's PID per bay. It is not the minimum PID that hides a small Job, which stays one value for everyone. A changed value applies to every Job's bay count on the next Refresh; a bay count set by hand is kept.

## Return roles, plan and haulage

**Return scanning** — checking returned kit back in. The default person is Jonny until someone is put on. **Deprep** — putting the returned kit away, often a freelancer. A Return's default plan is 2 days, 1 scanning and 1 deprep (a longer Return fills its days, scanning first); each person gets through about 400 items a day on each. The plan is flagged "won't fit" only once someone has been assigned and cannot get through the items in the days shown.

**Haulage** — a truck's time and driver details (name, phone, reg, haulier, vehicle type), kept separately for a Job's **ship** and for its **Return**. A truck can be marked **delayed**.

**PM** — a login level that reads everything but can only change haulage (times, driver details, delayed), never dates. When a PM changes a truck's details or marks it delayed, the alert people in Settings, the job's department managers and, on a weekend, whoever is covering are told.

## Staffing by bay

**Bay (of a Job)** — a Job that takes more than one bay can be staffed bay by bay. A bay is the Job's first, second, third... place, so it keeps its people when it is moved to another bay number. Each bay has its own pull and scan people, its own engineers (by day) and its own engineer arrival; the Job's items are split evenly over its bays. One prep tech covers the whole Job. A Job stays on one team for all its bays until someone chooses to staff each bay separately.

**Pull and scan deadline** — pull and scan must be finished before the day engineers arrive; for a Job staffed by bay it is checked bay by bay, and a bay nobody is put on is covered by the prep tech, who then carries the items of all such bays.

## Out of hours alerts and staffing minimums

**Red day alert** — when a weekend or bank-holiday day in the next 14 days has work but nobody covering it, the people who look after that site are told straight away on their phone and in the bell, and told again on the Thursday at 15:00 if it is still uncovered. Someone covering it, or the day being dismissed, ends it.

**Fewest people in** — the smallest number of warehouse people wanted in on a working day at a site. In the Who's off band the day goes red below it and amber at exactly it. It counts the site's warehouse-side people who are not off that day.

**Phone number (of a person)** — one number per person, typed in the Staff panel or by the person on their own login (theirs wins). Shown to PMs and editors next to the person covering an out-of-hours day.

## Weekend rota

**Turn** — one Saturday (or one bank holiday weekend) at a site, default 09:30 to 13:30 with two people, one of them forklift licensed. A turn has people wanted, optional roles wanted, and the days it covers; an editor can change any of it. Once published, a turn is Cover for its days (the same Cover the Out of hours view shows).

**Draft / Published** — turns are drafted 8 weeks ahead. A draft is not Cover and tells nobody anything. Publishing tells the people on the turns and makes them Cover; the Thursday before, they are reminded.

**Rota pool** — the warehouse and prep people at the site (not the Warehouse Manager or Dept Managers). Someone joins 3 months after their start date and leaves the future turns when they leave.

**Fair share** — fewest turns this year first, then the longest since their last. Only rota turns count, credited to whoever actually worked it, so a swap moves the turn. Someone who joins part-way through the year starts at the average.

**Hard skip / soft avoid** — off the Saturday, off Friday and Monday, or part of a longer holiday round it means the person is not picked; off only the Friday or only the Monday means they are picked only if nobody else will do. Time off added after a turn is set never moves anyone: the turn goes red and the editors are told.

**Swap** — one person asks another to take their turn, or to exchange it for one of theirs. The other answers Yes or No; if Yes the turn changes and the editors are told.

**Forklift licence** — a tick and an expiry date per person. An ended licence counts as no licence; a month before it ends the rota warns.

## Daily checks

**Check** — a safety check on a day: forklift and pallet truck every working day, the fire alarm test once a week, the ladder check once a month. The planner only says who does it and whether they opened it; the check itself is a separate form.

**Day person** — whoever does that day's checks: the Monday person on a Monday, otherwise the next in the rotation, skipping anyone who is off. The forklift check goes to the day person only if licensed, otherwise to the next licensed person.

**Opened** — the person tapped the link in their alert, which also takes them to the form. That is the planner's only evidence a check was done. If nobody has opened it by 10:00 the alert people are told.

**Weekend check** — on a Saturday, Sunday or bank holiday only the forklift check is due, and only if somebody is covering; it goes to a licensed person covering.

## Overtime and gig offers

**Overtime offer** — extra hours on top of someone's week, at a rate (such as 1.5x), with a call time, a 4 hour minimum that is either hard or soft, and the event and task. Sent to the warehouse people at a site, or narrowed to a department or named people. A bank holiday offer is 1.5x plus a day in lieu, which is kept in VIP, not here.

**Gig offer** — an ad hoc job on a day, evening or weekend that can need several roles (for example 2 prep techs and 1 senior). It shows the "gig pay rate" and no amount. Sent to named people or to everyone at the site in those roles.

**Answer / confirm** — people say Yes or No; an editor confirms from the Yes list. Everyone who is not chosen is told once the places are full. Someone confirmed can withdraw with a reason, which reopens the place and tells the managers.

**Gig day (off site)** — a confirmed gig day counts as the person being off that day for the N-in count, the weekend rota and the daily checks, tagged Gig with the event. Confirmed overtime does not make anyone off; it shows as OT in the Out of hours view and is not cover.

**Offer record** — only confirmed offers are exported, once a month, one row per person (date, site, planned hours). Actual hours stay in payroll.

## SKU catalogue and big-ticket kit

**SKU catalogue** — every product with its PID (SKU), description, manufacturer, model, department, subcategory and replacement cost, refreshed each morning from Power BI. Powers PID search and the department tags on a Job.

**Big-ticket item** — a SKU on Solotech's own big-ticket list (consoles, projectors, media servers, lenses and similar). Never a threshold the planner works out itself. A Job with any is shown as "Big-ticket kit" when its row is clicked on the Kit page, and (if switched on) the alert people are told once.

**Kit by department** — a Job's kit lines counted by the department of each SKU (AUDIO, VIDEO, LIGHTING, RIGGING...). A label for the Job, not a bay or staffing rule.

## HR roster

**HR roster** — the list of UK people who are Active in the latest HR snapshot (Power BI HR headcount model), refreshed each morning. It informs the Staff list but never replaces it: freelancers are not on it.

**Feedback board** — the page where anyone with a login adds a feature request, a piece of feedback or a bug, and votes for what matters to them. An Admin sets the status and moves the one item being built now ("Now building") through its stages: Prototype, Look and feel OK, Added to planner, Live.

**My week** — one person's week, Monday to Sunday, listing what they are doing each day: prep, pull and scan and engineer days, rota turns, checks, overtime and gigs, days off, and areas they are covering. Lines still waiting for an answer are shown as waiting. Not the same as the bay grid's "My week" highlight, which only dims other people's Jobs.

**Staff import** — what the daily HR pull does to the Staff list: it adds Active HR people who are not on it, archives people HR says have left or who disappear from the export, and keeps site, line manager, HR title, HR department and start date in step with HR. It never changes a person's role. Freelancers, who were never in the HR export, are left alone.

**Archived person** — someone the Staff import has marked inactive because they left. Their history is kept; they show with a line through on the Staff page and drop out of capacity, the rota and the org chart.

**Role suggestion** — a role offered for a person who has none, taken from their HR job title. An admin accepts it; nothing sets a role automatically.

**Line manager** — the person's manager as HR records it. Shown next to their name in Staff; the basis for cross-department approval.

## Cross department approval

**Borrowed person** — someone put on a Job in a department other than their own. They wait for **approval** (from their line manager or someone above) and are not on the Job, counted, or told until it is given. Warehouse staff doing Pull & scan or Return roles, freelancers and people with no department are never "borrowed".

**Approver** — the person's HR line manager, unless Settings says otherwise for their role and site. Anyone above them in the line management chain, a General Manager or an Admin can decide too.

**Kit tag**: the one short label on a Job block saying what kind of show it is (the console for audio; LED, server, camera or projection for video; moving lights, generic or desk only for lighting), worked out from the Job's kit lines.

**Kit score**: a 1 to 5 mark on a kind of kit for the space it takes (bays) and the effort it needs to prep (time); 3 is normal.

**Weighted PID**: a Job's PID adjusted by the space scores of its kit, used for the suggested bay count and the Job size (S, M, L, XL).

**Freelancer booking**: a named freelancer booked at a site for particular days (by week). They count as half a person on prep and deprep, never on pull and scan or return scanning, and are not on the staff list.

**People in / needed**: for a site and day, the people available (staff who count, less those off, on a gig or engineering, plus freelancers at half) against the people the Jobs need (pull and scan people, then one per engineer Job or a full crew for a Job with no engineer).

**Capacity history**: the planner's record of each site's week as it stood: bay use, people in against people needed, Jobs, PID (raw and weighted) and hours, with a note per week. Recorded from now on; earlier weeks can be estimated from old snapshots and are marked estimated.

**Workload hours**: the people needed for a week, as person-days times the hours in a working day (Settings, 7.5), set against the people hours in.

**Area**: a named piece of a site's work (at London: RF and comms, infrastructure, cable, consoles, drive) with one owner, one number two and the kit categories it looks after. Admins add them.

**Owner / number two**: the two people responsible for an area. The number two has it when the owner is off.

**Stand-in**: when both are off, someone at the same site and role who is in, preferably holding another area; picked live and never alerted.

**Vacancy**: a planned or open role shown as a dotted box on the org chart under the person it will report to. Admins add and remove them.

**Skill**: something a person knows how to run (a desk, LED, a media server), set by editors and matched to a Job's kit tag to suggest who knows the desk.

**Summary Total capacity (2026-11-19):** now Bays % + staff out % (plain sum, no floor at Staff), supersedes the 'higher of Bays and Staff' version from the §6 rework; colours 80/100 for Bays, Staff, Total.

## Beta (settled 2026-12-04 grilling, round 1; build not started)

A view or tool that is **visible but unfinished**: it is not relied on for daily warehouse work and may change or move without notice. Beta is a status, not a place for deleted things: nothing in Beta is removed, its data keeps flowing, and it can be promoted back to the main menu once it has been refined.

- Beta views live in one collapsed **Beta** section at the bottom of the Menu, in the same app and on the same data (not a separate file).
- Admins see the Beta section by default. Anyone else can switch it on with a personal "Show beta features" tick on their own profile.
- Beta is a third menu group beside **Review** and **Admin**; it is not a role and does not change what anyone is allowed to do.

**Basics** (what everything else is judged against): Summary, the site board (bays and Jobs), the Jobs list, Staff (who is in, who is off) and Upload/feed.

**Refine before adding:** a new idea goes on the Bugs & Features board; nothing new is built while the refine-first list for the Basics has open items, unless the user overrides.

**Beta contents (settled 2026-12-04, round 2):** Org chart, Kit timeline, Out now, Asset scan, Areas, Who to ask, Offers (overtime and gigs), Kit tags & weights, and Audit. Everything else stays on the main menu. Changes stays on the main menu but is flagged for a UI rework. Beta features keep their feeds and alerts running; only the screens are tucked away. Unfinished work that is not a view is listed in a note, not deleted.

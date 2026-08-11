# Prep Bay Planner — Domain Glossary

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

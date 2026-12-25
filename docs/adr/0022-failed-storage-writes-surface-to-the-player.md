# ADR-0022: Failed storage writes surface to the player

- Status: Accepted
- Date: 2026-07-26

## Context

Every persisted value goes through `writeValue` in `src/local-storage-adapter.ts`.
The read path has always degraded safely: `readValue` returns a caller-supplied
fallback on a version mismatch or a parse error, so a corrupt or stale key can
never break a session.

The write path had no such handling. `localStorage.setItem` throws
`QuotaExceededError` when the device is full, and that exception propagated out
of the adapter as a raw `DOMException`. Only one call site — the decision-submit
path in `App.tsx` — sat inside a `try`/`catch`. The rest did not, so a failed
write became an unhandled promise rejection *and* the handler continued to its
success message. Saving a run on a full device told the player "Progress saved
on this device." while nothing had been written.

The symmetry with the read path is misleading here. A read has an obvious safe
fallback; a write does not. Swallowing a failed write would keep the app from
crashing but would still leave the player believing their run was saved, which
is the more damaging outcome: they keep playing and lose the work.

## Decision

Failed writes are reported, not swallowed.

`writeValue` catches the underlying exception and throws `StorageWriteError`, an
exported error type carrying a message written for the player rather than the
developer — it names the cause and the recovery ("delete an old run or free up
space").

Every handler that persists and then announces success wraps its body in
`withSaveErrors`, a small helper in `App.tsx` that catches the error and routes
its message to the existing `StatusNotice`, replacing the success message rather
than adding to it. This follows the idiom already used by the decision-submit
path.

The Scenario Designer needed no change: it already wraps each of its save and
delete calls in `try`/`catch` and displays the caught message, so the new error
surfaces there correctly.

## Consequences

The adapter's save methods can now reject, and callers are responsible for
handling that. This is a deliberate constraint: a new save call site that
forgets to guard will surface as an unhandled rejection in tests rather than as
a silent false success in front of a player.

`StorageWriteError` carries user-facing copy, which places presentation text in
the persistence layer. The alternative — an error code translated in the UI —
would be more correct in a larger app but is unnecessary indirection for one
message with one meaning.

Failures are still not recoverable in any deeper sense: the app does not evict
old runs or retry to make room. It reports the condition and leaves the choice
of what to delete to the player, consistent with ADR-0010's unbounded local run
management, which makes the player the one who decides what history is worth
keeping.

The error is reported per action, so a player on a full device sees the message
each time they attempt a save rather than once per session.

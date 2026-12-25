# ADR-0002: MVP persistence uses a localStorage adapter first

- Status: Accepted
- Date: 2026-07-25

## Context

The MVP needs users to save progress, return later, and review prior plays. A database would add backend complexity before the first deterministic simulation slice is proven. At the same time, persistence decisions should not leak into the simulation engine itself.

## Decision

For the MVP:

- use browser localStorage for active sessions, saved sessions, completed runs, and app settings
- implement persistence through an adapter boundary
- keep adapter interfaces compatible with a later database-backed implementation

## Consequences

Benefits:

- Supports save and resume quickly
- Enables local play history without backend setup
- Keeps the first vertical slice focused on simulation value

Tradeoffs:

- Data is browser-local
- No cross-device access
- Not suitable for multi-user or tenant scenarios
- A future backend migration is expected once enterprise features are added

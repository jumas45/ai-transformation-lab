# Architecture Decision Records

| ADR | Title | Status | Date |
|---|---|---|---|
| ADR-0001 | Frontend foundation uses Vite, React, TypeScript, Tailwind, and Vitest | Accepted | 2026-07-25 |
| ADR-0002 | MVP persistence uses a localStorage adapter first | Accepted | 2026-07-25 |
| ADR-0003 | Keep the simulation core deterministic and framework-independent | Accepted | 2026-07-25 |
| ADR-0004 | Use seeded question pools for replay-safe variation | Accepted | 2026-07-25 |
| ADR-0005 | Versioned question library and scenario pinning | Accepted | 2026-07-25 |
| ADR-0006 | Ordered flexible scenario stages | Accepted | 2026-07-25 |
| ADR-0007 | Versioned scenario lifecycle | Accepted | 2026-07-25 |
| ADR-0008 | Two-slot in-progress session management | Superseded by ADR-0010 | 2026-07-25 |
| ADR-0009 | History API routing and navigation guards | Accepted | 2026-07-25 |
| ADR-0010 | Unbounded local run management | Accepted | 2026-07-25 |
| ADR-0011 | Scenario-versioned scoring weights | Superseded by ADR-0012 | 2026-07-25 |
| ADR-0012 | Per-metric scoring weights | Accepted | 2026-07-25 |
| ADR-0013 | AI-assisted scenario blueprint import | Accepted | 2026-07-25 |
| ADR-0014 | Imported and designed scenarios own their mandate, constraints, and starting capital | Accepted | 2026-07-25 |
| ADR-0015 | Gated two-step run setup with an explicit launch confirmation | Accepted | 2026-07-26 |
| ADR-0016 | Scenarios built from scratch are parented to a neutral blank canvas | Accepted | 2026-07-26 |
| ADR-0017 | Stage ids are scoped to the scenario design that owns them | Accepted | 2026-07-26 |
| ADR-0018 | Cross-scenario question reuse is explicit and names its source | Accepted | 2026-07-26 |
| ADR-0019 | AI review of a completed run | Accepted | 2026-07-26 |
| ADR-0020 | Dependency-free markdown rendering for pasted reviews | Accepted | 2026-07-26 |
| ADR-0021 | Self-contained JSON transfer for completed plays | Accepted | 2026-07-26 |
| ADR-0022 | Failed storage writes surface to the player | Accepted | 2026-07-26 |
| ADR-0023 | Untrusted scenario text is fenced in generated prompts | Superseded by ADR-0025 | 2026-07-26 |
| ADR-0024 | Build-only Content Security Policy | Accepted | 2026-07-26 |
| ADR-0025 | Imported plays are untrusted until validated, not trusted by shape | Accepted | 2026-07-26 |
| ADR-0026 | Thresholds and outcome bands are derived from reachable scores | Accepted | 2026-07-28 |
| ADR-0027 | Workforce trust is a live metric with a derived floor | Accepted | 2026-07-28 |
| ADR-0028 | Option value depends on the state it is taken in | Accepted | 2026-07-28 |
| ADR-0029 | Imported scenarios are measured against the built-in bar | Accepted | 2026-07-28 |
| ADR-0030 | A decision is shaped by the organization taking it and the stage it is taken in | Accepted | 2026-07-28 |
| ADR-0031 | Authored scenarios declare their own organization | Accepted | 2026-07-28 |
| ADR-0032 | The reachable range is searched, not walked once | Accepted | 2026-07-28 |
| ADR-0033 | A move is named for the moment it is made in | Accepted | 2026-07-28 |
| ADR-0034 | The builder can author what the built-ins use | Accepted | 2026-07-28 |
| ADR-0035 | A second hand-authored scenario, of a different shape | Accepted | 2026-07-28 |
| ADR-0036 | Calibrated presets stay within threshold guidance | Accepted | 2026-10-04 |
| ADR-0037 | Judgment must beat habit by a margin | Accepted | 2026-12-25 |
| ADR-0038 | Earlier choices change later questions, opt-in per scenario | Accepted | 2026-12-25 |
| ADR-0039 | No single habit passes more than half the time | Accepted | 2026-12-25 |
| ADR-0040 | Some deadlines are false, and shallow rules must fail | Accepted | 2026-12-25 |
| ADR-0041 | Executives react and remember in every scenario | Accepted | 2026-12-25 |
| ADR-0042 | Real cases appear after the choice, with their sources | Accepted | 2026-12-25 |
| ADR-0043 | Budgets that can run out | Accepted | 2026-12-25 |
| ADR-0044 | AI drafts follow the same rules as the built-ins | Accepted | 2026-12-25 |
| ADR-0045 | A player can ask to move a date | Superseded by ADR-0046 | 2027-01-01 |
| ADR-0046 | Every dated question lets a player ask | Accepted | 2027-01-01 |

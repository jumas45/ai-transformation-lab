# ADR-0038: Earlier choices change later questions, opt-in per scenario

- Status: Accepted
- Date: 2026-12-25

## Context

An LLM judge rated Agents in Production 6/10 after two content-only rounds. It
found that no later question depended on anything the player had done. The
author required that choices must not be limited.

## Decision

Options may carry marks that build or weaken ownership, controls, staff trust or
proof. A round may carry a `recall` entry with a reaction to a strength and to a
gap. `resolveScenarioRound` applies it, using only decisions made before that
round. A reaction adds a note and changes option effects. It never removes or
reprices an option. Scenarios without `recall` behave as before.

## Consequences

- The same seed and choices still give the same run.
- The same question can play differently in two runs.
- Each reacting question needs two more authored notes and their effects.
- Scenario designs made in the designer do not use this.

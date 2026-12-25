# AGENTS.md

## Documentation you must maintain as you work

Treat docs as part of "done," not an afterthought:

1. **`docs/`** holds developer docs. Keep `docs/BUILD.md` in sync when the build, run, or release steps change.
2. **`docs/adr/`** holds Architecture Decision Records. When you make a significant or hard-to-reverse decision, write a new ADR as part of that change.
   - Copy `docs/adr/0000-template.md` to the next numbered ADR file.
   - Fill it in, set `Status: Accepted`, and add a row to the index table in `docs/adr/README.md`.
   - To reverse a past decision, write a new ADR that supersedes the old one instead of rewriting it.
   - Skip ADRs for trivial, easily reversed changes.
3. **`CHANGELOG.md`** records user-visible changes. Every user-visible change gets a one-line entry under `## [Unreleased]` in Keep a Changelog style.

## Test-Driven Development (TDD) - Mandatory Workflow

TDD is not optional on this project. Follow strict red-green-refactor for every logic change unless it is a named exception.

### The Cycle

1. **RED** - Write a failing test first that describes the desired behavior.
2. **GREEN** - Write the minimum code needed to make the test pass.
3. **REFACTOR** - Clean up with the safety net of passing tests, then rerun the full suite.

### Rules

- One behavior per test.
- Tests must fail for the right reason before implementation.
- Do not modify a test to make it pass unless the test itself was wrong.
- Do not delete or comment out a failing test to unblock progress.
- Run the full test suite before considering a task done.
- No commit should introduce new code without a corresponding test.

### Named Exceptions

- Throwaway spikes or prototypes explicitly marked as such
- Pure config, docs, or formatting changes with no logic change
- Generated code from a trusted deterministic generator
- Emergency hotfixes, followed immediately by a regression test

### When Asked to Add a Feature

Always respond in this order:

1. Propose or write the tests first and show them.
2. Show the red test result before implementation.
3. Implement.
4. Refactor.
5. Report final test suite status.

# ADR-0024: Build-only Content Security Policy

- Status: Accepted
- Date: 2026-07-26

## Context

The app had no Content Security Policy. Its exposure is genuinely small — there
is no backend, no API call, no third-party script, and no `dangerouslySetInnerHTML`
anywhere in the source (ADR-0020 keeps markdown rendering dependency-free and
element-based). But the app now ingests content other people authored, through
AI-generated blueprints (ADR-0013) and imported play files (ADR-0021), and a
policy costs almost nothing to state.

The obstacle is that the same `index.html` serves development and production.
`@vitejs/plugin-react` injects an inline React Refresh preamble in dev and the
dev server talks to itself over a websocket. A policy strict enough to be worth
having in production blocks both, so a meta tag committed to `index.html` would
break `npm run dev` outright.

## Decision

A small Vite plugin in `vite.config.ts` injects the meta tag, with
`apply: "build"` so it reaches production output only. It is inserted after the
charset declaration, which the parser expects to see first.

The policy is `default-src 'self'` with everything narrowed from there:
`script-src 'self'`, `connect-src 'self'`, and `object-src 'none'`,
`base-uri 'none'`, `form-action 'none'`. The app makes no outbound request of
any kind, so `connect-src 'self'` costs nothing today and turns any future
accidental call into a visible failure rather than silent egress.

`style-src` allows `'unsafe-inline'`. The metric bars set their width from a
computed value, which is an inline style attribute and is governed by this
directive. The alternative — a stylesheet class per whole-number percentage, or
a nonce threaded through render — is disproportionate to the risk, because
injected CSS needs a sink to arrive through and the app renders no raw HTML.

`frame-ancestors` is omitted rather than included and ignored: browsers do not
honour it in a meta tag. `docs/BUILD.md` records it, and `nosniff`, as headers
for the host to send.

## Consequences

The policy is verified against `npm run preview`, not `npm run dev`, and a
change to it that breaks the app will not show up in development. This is the
cost of keeping the dev server working, and it is recorded in `docs/BUILD.md`
next to the policy so the next person changing it looks in the right place.

Adding any outbound dependency — a font, an image host, an analytics call, a
model API — now requires editing `CONTENT_SECURITY_POLICY` as part of that
change, or the browser silently blocks it. That friction is intended: this app's
value rests on running entirely on the player's device, and a policy that has to
be widened is a good place to notice that changing.

A meta tag is weaker than a header: it applies only once the document is parsed,
and it cannot express `frame-ancestors`. It was chosen because this app is
deployed as static files to hosts the project does not control, where a build
artifact is the only delivery mechanism guaranteed to be available. A host that
can set headers should send the policy that way instead.

# Bluff Masters

A server-authoritative bluffing trivia party game for 3–8 players, with five rounds of writing bluffs, choosing answers, staking chips, and revealing results.

## Implemented features

Room join codes, preset rule-based bots, custom question packs, a spectator/TV view, reconnects, host handoff, phase deadlines, early advancement, round score summaries, and replay with fresh questions. The existing backend already supports multiple rooms by join code.

## Current architecture

React and TypeScript UI; Next/Vinext and Cloudflare Worker routing; Cloudflare D1 room persistence with optimistic version checks. Engine code is in `lib/game.ts`; the HTTP endpoint is `app/api/game/route.ts`. Tests substitute an isolated local SQLite adapter.

This release does **not** implement the proposed event-sourced engine, durable deterministic replay, crash recovery, or the 250-room load target. Complete offline application operation has not been verified. Remote fonts and the hosted runtime must be addressed in an offline port. This is existing source, not work represented as completed during a Pointwise production session.

## Development and checks

The source declares Node.js >=22.13.0 and pnpm 11.25.0. Exact package availability on another machine must be checked. Install the locked dependency graph with a compatible pnpm installation (`pnpm install --frozen-lockfile`), then run `pnpm test`. See `docs/STARTER_README.md` for the original starter's development, local D1 migration, and build instructions. The dependency install and full frontend build were not rerun for this documentation/license release.

The engine/API assertions passed on Node v24.22.3 during source recovery using Node's TypeScript stripping in place of TypeScript transpilation. Coverage included complete games, question/bot contracts, scoring, phase deadlines, host recovery, rejoin, spectator redaction, and SQLite-backed API behavior. That check is not a realistic concurrent-load benchmark or a frontend/browser test.

The local hosting manifest retains the `DB` binding but omits the original Sites identity. Publishing a new deployment requires your own hosting configuration. Merely cloning this repository does not grant access to the original hosted database or deployment.

## Provenance and licensing

The game was developed as the owner's personal project with ChatGPT assistance and previously entered in the Handshake/OpenAI multiplayer-game challenge. No affiliation, sponsorship, endorsement, or exclusive relationship is claimed by this source release. Challenge participation does not establish Pointwise eligibility; the project evaluator decides that separately.

Recovered source snapshot: `57d3e3ac43270e92b98fcd8a73cc1e03b0743988`. The original private history is not part of this release. Production credentials, state and Sites identity are omitted.

Project contributions are released under the standard MIT license; see `LICENSE`. Third-party material retains its own notices and terms; see `THIRD_PARTY_NOTICES.md`. MIT permits commercial reuse and includes warranty/liability disclaimers. It cannot guarantee freedom from third-party claims or override applicable law.

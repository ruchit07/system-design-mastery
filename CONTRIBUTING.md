# Contributing

Thanks for your interest in improving the System Design Mastery companion repo.

## What makes a good contribution

These are teaching references, not a framework. Good contributions:

- **Show the seams.** The point is to make a design decision legible. Prefer clarity over cleverness.
- **Assert the claim.** Every example ties to a specific claim in the pathway. The test should *prove* that claim — "1,000 reads → 1 DB hit", "3 deliveries → 1 charge". A reference with no test is an opinion.
- **Stay runnable and small.** One `npm install && npm test`, fits in your head. If it needs a 200-line setup, it's too big.
- **No cargo cult.** If a pattern is over-applied in the wild, say so plainly in the README's trade-offs.

## How to add or change an example

1. Each top-level folder is one self-contained example (`package.json` + `tsconfig.json` + `src/`).
2. Add the smallest code that demonstrates the property, plus a `*.test.ts` that asserts it.
3. In the folder `README.md`, link back to the specific pathway article and point readers to the exact files where the key decision lives.
4. Make tests deterministic — inject clocks, sleeps, and randomness rather than using real time.
5. Keep dependencies minimal (`tsx` + `typescript` + `@types/node` is the whole toolchain).

## Conventions

- One concept per top-level folder.
- Diagrams in Mermaid (renders on GitHub).
- Tests use the built-in `node:test` runner via `tsx --test`.

## Code of conduct

Be kind, be precise, assume good faith. Disagree about trade-offs in the open — that's the whole point.

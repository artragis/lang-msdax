# Contributing to lang-msdax

Thanks for contributing! `lang-msdax` is a small project: DAX language support for CodeMirror 6, built on a Lezer grammar. See the [README](README.md) for full documentation and the [AGENTS.md](AGENTS.md) for in-depth architecture notes.

## Setup

- Minimum node version: 22 (see `.nvmrc`) and npm.
- `npm install` — installs dependencies and builds `dist/`.

## Workflow

1. Fork the repository and create a branch from `main`.
2. Make your changes (conventions below).
3. Run `npm run lint`, `npm run format`, `npm test` and `npm run typecheck` — all must pass locally.
4. Open a pull request against `main`. CI runs lint, format, typecheck, tests and the demo build; the demo is deployed to GitHub Pages on pushes to `main`.

## Useful commands

| Command | Effect |
|---|---|
| `npm run generate` | Regenerate `src/parser.ts` from `src/syntax.grammar` |
| `npm run build` | Generate + bundle `dist/` (ESM, CJS, d.ts) with tsdown/Rolldown |
| `npm test` | Build + run the vitest suite |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | Run ESLint checks |
| `npm run format` | Check formatting with Prettier |
| `npm run format:write` | Apply Prettier formatting |
| `npm run demo:dev` | Demo server on http://localhost:5173 |

## Conventions

- Write code, comments, commit messages and documentation in **English**.
- Never commit `src/parser.ts` or `src/parser.terms.ts`: they are generated. Change `src/syntax.grammar` (and `src/tokens.ts` for new keywords),
  then run `npm run generate`.
- Grammar changes come with tests: parse-tree cases in `test/cases.txt`, realistic queries in `test/queries.test.ts`, 
  and `styleTags` / `test/highlight.test.ts` updates when new nodes appear.
- In the era of AI finding security issues every two days on external dependencies, avoid including new dependencies for simple utils. 
  Ideally runtime dependencies should be limited to `@codemirror/language`, `@lezer/highlight` and `@lezer/lr`.

## AI assistance

AI-assisted contributions are welcome under conditions: see [AI_POLICY.md](AI_POLICY.md).
In short — you must fully understand, review and test your submission, disclose the AI assistance used in the PR (with an `Assisted-by` git trailer),
and remain in control of the contribution.

## License

By contributing, you agree that your contributions are licensed under the project's [MIT license](LICENSE).

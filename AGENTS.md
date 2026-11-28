# Frontend development checks

- Install dependencies with `npm ci` and keep `package-lock.json` unchanged unless dependencies change.
- Follow `.editorconfig`, `.oxfmtrc.json`, `.oxlintrc.json` and `eslint.config.js`.
- After editing source, use `npm run format` for formatting.
- Before finishing, run `npm run check` and `npm run build`. The `check` command is read-only and runs Oxlint, ESLint and format validation.
- `npm run lint` applies fixes; it is not a read-only validation command.
- Keep template event handlers valid after formatting. Use a named handler for multiple statements instead of inline statement sequences.

# Repository Guidelines

## Project Structure & Module Organization

`server.js` wires the Express application and mounts the API routes in `routes/`. Business logic lives in `lib/` (orders, inventory, pricing, tax, ledger, invoices, and reports); keep route handlers thin and put reusable rules in the relevant library module. The browser interface is in `public/` (`index.html`, `css/`, and `js/`). Persistent sample/application data is stored in `data/db.json`. Architecture documentation and diagrams belong in `docs/`, and automated tests belong in `test/`.

## Build, Test, and Development Commands

- `npm install` installs the Express and body-parser dependencies.
- `npm start` starts the server at the configured port (default configuration is in `config.js`).
- `node --test` runs the repository’s tests with Node’s built-in test runner. Use Node 18 or newer for `node:test` support.

The `npm test` script is currently a placeholder and exits with an error; use `node --test` until that script is updated.

## Coding Style & Naming Conventions

Use the existing CommonJS style (`require`/`module.exports`), single quotes, semicolons, and two-space indentation. Match nearby code, which primarily uses `var` and named functions. Use lower camel case for variables and functions, and descriptive lower-case filenames such as `inventory.js` or `invoice.test.js`. Keep calculations in `lib/` and expose focused functions for routes and tests.

## Testing Guidelines

Write tests with `node:test` and `node:assert/strict` in `test/*.test.js`. Name cases to describe the behavior and relevant inputs; assert exact totals for money, tax, discounts, and ledger calculations. Run `node --test` after changing business logic. Tests that need persistence should use controlled fixtures and avoid leaving changes in `data/db.json`.

## Commit & Pull Request Guidelines

This checkout has no commit history, so no established commit-message convention can be confirmed. Use concise imperative subjects (for example, `Fix invoice tax rounding`). A pull request should explain the user-visible change, note relevant data or configuration impacts, link its issue when applicable, and include screenshots for interface changes. Report the commands used to validate the change.

## Security & Configuration Tips

Keep environment-specific settings in `config.js` or environment variables; never commit credentials. Treat `data/db.json` as application data and avoid including real customer or payment information in examples or tests.

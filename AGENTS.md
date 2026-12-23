# Jeziky — working rules for AI agents

Jeziky is developed **spec-first with OpenSpec** (pinned `@fission-ai/openspec` 2.4.2). The specs in
`openspec/specs/` say what the app does today. From the move onto `@lutrik/sdk` 2.12 (v0.2) the SDK refuses to
package the app unless they pass strict validation.

## Every change starts as an OpenSpec change and is archived when done

1. **Look first:** `npx openspec list --specs`, `npx openspec show <capability> --type spec`.
2. **Propose:** `npx openspec new change <kebab-name>` (or `/openspec-propose`), then write in
   `openspec/changes/<name>/`: `proposal.md` (name the `../BUGS.md` IDs), spec deltas
   `specs/<capability>/spec.md` (`## ADDED|MODIFIED|REMOVED Requirements`), `design.md` if there are real technical
   decisions, and `tasks.md`. A pure refactor/tooling/docs change sets `skip_specs: true` in `.openspec.yaml`.
3. **Validate:** `npx openspec validate <name> --strict`.
4. **Implement**, ticking `tasks.md`. Add tests for every new piece of logic.
5. **Check:** `npm run typecheck`, `npm test`, `npm run check:openspec`.
6. **Archive** after Matic's sign-off: `npx openspec archive <name> --yes`, then commit specs and code together.

Set `OPENSPEC_TELEMETRY=0`. Full workflow and spec format: `docs/OPENSPEC.md` in LutrikAppCentre (SDK 2.12).

## Project rules

- App ID `si.lutrik.jeziky` never changes. Internal names (`jezik.local`, `jezik://pair`, `x-jezik-token`,
  `jezik-hub.json`) stay so that old devices and backups keep working.
- All user-facing text goes through `src/i18n` (cs, sl, en). Never hard-code UI strings.
- Every screen or step calls `setReportContext` so the "report a mistake" e-mail says where the user was.
- No analytics. Any call that leaves the local network must be disclosed in the UI before it happens.
- Content: standard Slovenian, natural Czech, no invented false friends; leave out what is uncertain. Don't write new
  course content without Matic's go-ahead.
- Never commit signing keys (`*.keystore`, `*.jks`); the GitHub repo is public.
- Bugs and wishes live in `../BUGS.md`; move solved ones to "Rešeno" with the version.
- Milestone reports go to `docs/reports/jeziky-mN-YYYY-MM-DD.md`.

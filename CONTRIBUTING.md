# Contributing

🌐 **English** · [Español](CONTRIBUTING.es.md)

Thanks for wanting to help! There are many ways to contribute — no coding required.

## Request a feature or report a bug

- 💡 [Suggest a feature](https://github.com/Gyarull/backlog-manager/issues/new?template=feature_request.yml)
- 🐞 [Report a bug](https://github.com/Gyarull/backlog-manager/issues/new?template=bug_report.yml)

Before opening a new one, search for an existing issue and add a 👍 — that's how requests get prioritized. English or Spanish are both fine.

## Translations

The interface is currently in Spanish. Help translating it (starting with English) is very welcome: open an issue to coordinate.

## Project principles

Every contribution must respect these:

1. **The user decides.** The extension suggests; it never changes statuses or roles on its own.
2. **Suggestions come from the user's own library**, always with an explanation.
3. **Privacy**: no project servers, no analytics, no data sent to third parties.
4. **A clean view**: prefer a few clear options over many.

## Development

```bash
npm install
npm run dev              # opens Chrome with the extension (hot reload)
npm run dev:firefox
npm test                 # tests against fixtures, no network
npm run typecheck
```

- Pure logic lives in `lib/` with tests in `lib/__tests__/`.
- Tests never hit the network: if you need a Steam response, record it in `fixtures/steam/` (without personal data).
- Small commits and PRs, describing what changes and why.
- If your change is user-visible, add a line to the next version in [CHANGELOG.md](CHANGELOG.md), in English and Spanish.

## License

By contributing you agree that your work is published under the project's [MIT license](LICENSE).

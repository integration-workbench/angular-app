# Angular app

Angular 22 frontend for Integration Workbench. The Contacts screen shows records stored in [record-service](../record-service) in an Angular Material table with server-side pagination, and triggers HubSpot and Salesforce imports. Two themes: light and dark.

## Layout

- `src/app/contacts/contact-list`: the Contacts screen (component, template, styles).
- `src/app/contacts/contact-service.ts` and `contact.ts`: API calls and contact types.
- `proxy.conf.json` proxies `/contacts` and `/contacts/imports` to Record Service on port 8081 for local development. `proxy.compose.conf.json` does the same inside Docker Compose.

## Commands

Use Node.js 24 LTS and npm.

```sh
npm ci
npm start        # dev server on http://localhost:4200
npm test         # ng test (Vitest)
npm run build    # output in dist/
```

## Conventions

- Format with Prettier (see `.prettierrc` and `.editorconfig`).
- Keep API calls in the service, not in components.
- Add or update a spec file next to any component or service you change.

## Working agreements

- Explain your reasoning and discuss design choices before changing code. Make small changes that are easy to review, and ask before editing files.
- Review honestly: point out bugs, missing tests and risky assumptions.
- Never read, print, edit or commit secrets (`*.env` files, `.secrets/`, signing keys). Keep credentials out of the repository.
- Keep the README accurate when behavior changes, and describe only what is built and tested.
- Branches are named `KAN-<number>-short-description`; commit messages usually start `KAN-<number> - `. Changes reach `master` through pull requests.

# Integration Workbench · Angular app

Angular 22 frontend for Integration Workbench. The Contacts screen displays records stored in Record Service and lets you edit them or import contacts from HubSpot or Salesforce.

- See when contacts are loading, when there are none yet, and when loading fails, with a Retry button.
- Browse contact IDs, names, and email addresses in an Angular Material table with server-side pagination.
- Edit a contact's name and email in the table, with validation. Edits are saved in Record Service only and are not sent to the CRMs.
- If a contact changed since it was loaded, see a warning and keep your edits until you choose to replace them with the latest version.
- Trigger an import from either CRM and see the contacts table refresh after it succeeds, or an error message if something goes wrong.
- Switch the Contacts screen between light and dark themes.

## Run locally

Use Node.js 24 LTS (24.15.0 or newer in the 24.x series) and npm.

1. Start Record Service and its MySQL database. The API defaults to port `8081`. [Record Service setup](https://github.com/integration-workbench/record-service#local-setup)
2. From the Angular app repository, run:

   ```sh
   npm ci
   npm start
   ```

3. Open [http://localhost:4200](http://localhost:4200). The Angular dev server proxies `/contacts` and `/contacts/imports` to Record Service.

To try the import buttons, also start CRM Integration Service on port `8080` and configure the CRM accounts and corresponding Record Service connection records. [CRM Integration Service setup](https://github.com/integration-workbench/crm-integration-service#local-configuration) · [Import prerequisites](https://github.com/integration-workbench/record-service#import-contacts)

## Build

```sh
npm run build
```

The build output is in `dist/`.

## Test

```sh
npm test
```

This runs the unit tests with Vitest and reruns them when files change. To run them once, use `npm test -- --watch=false`.

[Integration Workbench overview](https://github.com/integration-workbench)

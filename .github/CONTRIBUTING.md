# Contributing | notreda.me

Thank you for contributing to notreda.me.

## Local setup

There are two main pieces you'll need to get set up running locally:

1.  Data processing scripts
2.  React + TypeScript frontend website built using Vite

There is some initial setup you'll need to run once, and some recurring setup each time you want to
run the site locally.

Note: The following instructions have only been tested on macOS.

### Initial setup

The first step is to clone the repo and move into the created directory:

```bash
$ git clone git@github.com:jwngr/notreda.me.git
$ cd notreda.me/
```

Create your local env file:

```bash
# Run from root of repo.
$ cp .env.example .env
```

Install project dependencies:

```bash
# Frontend deps
$ cd website/
$ npm install

# Scripts deps
$ cd ../scripts/
$ npm install
```

### Recurring setup

Every time you want to run the site locally, start the frontend dev server. You can run scripts in
a separate terminal tab as needed.

To run the frontend, open a new tab and run the following commands from the repo root:

```bash
$ cd website/
$ npm run start
```

The site can be found at http://localhost:3000.

If you need to run scripts, open a new tab and run commands from the `scripts/` directory:

```bash
$ cd scripts/
$ npm run build
```

## Refresh Notre Dame football data locally

Start from a clean task branch based on the latest `main` and use the Node version in
`.node-version`. From the repository root, run:

```bash
cd scripts
PUPPETEER_SKIP_DOWNLOAD=true npm ci
npm run update:schedules && npm run validate:schedules
git diff -- ../data/polls ../website/src/resources/schedules
```

The updater refreshes recent results and stats, team records, and polls for the current season.
It writes the JSON files locally. If the schedule changes, review the diff and check the
announcement for any manually maintained fields, such as a new opponent, kickoff, TV coverage,
venue, or highlights. Run validation again after manual edits. Open a data PR if there are
verified changes to publish.

To check future schedules, run `npm run audit:schedules` from `scripts`. It reports
differences to review against the source and leaves the schedule files alone.

## Repo organization

Here are some highlights of the directory structure and notable source files:

- `.github/` - Contribution instructions and CI config
- `data/` - Source data used by scripts
- `docs/` - Documentation
- `scripts/` - Data scraping and transformation utilities
  - `ndSchedules/update.ts` - Fetches latest schedule data
  - `ndSchedules/validate.ts` - Validates data integrity
  - `ndSchedules/transform.ts` - Processes and formats data
- `website/` - React + TypeScript frontend, built using Vite
- `firebase.json` - Firebase Hosting config

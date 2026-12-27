# Server Setup | notreda.me

## Table of Contents

- [Overview](#overview)
- [Initial Setup](#initial-setup)

## Overview

The only current server-side component of notreda.me is a cron job which scrapes the web to
automatically update the Notre Dame schedule when it changes.

Currently, notreda.me does not have its own server and instead piggy-backs off of the existing web
server for Six Degrees of Wikipedia.

## Initial Setup

1.  Piggy-back off of the existing web server for Six Degrees of Wikipedia.

1.  [Install, initialize, and authenticate to the `gcloud` CLI](https://cloud.google.com/sdk/docs/#install_the_latest_cloud_tools_version_cloudsdk_current_version).

1.  Set the default region and zone for the `gcloud` CLI:

    ```
    $ gcloud config set compute/region us-central1
    $ gcloud config set compute/zone us-central1-c
    ```

1.  SSH into the machine:

    ```bash
    $ gcloud compute ssh sdow-web-server-# --project=sdow-prod
    ```

1.  Install [nvm](https://github.com/nvm-sh/nvm#install--update-script):

    ```bash
    $ curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh | bash
    ```

1.  Clone this directory via HTTPS as `jwngr-ops` and navigate into the repo:

    ```bash
    $ git clone https://jwngr-ops@github.com/jwngr/notreda.me.git
    $ cd notreda.me/
    ```

1.  Store the saved password so it does not need to be re-entered every git push:

    ```bash
    $ git config credential.helper store
    ```

1.  Attempt an empty `git push` to store the password.

    ```bash
    $ git push  # Enter password for jwngr-ops
    ```

1.  Add a `.env` file to the root of the repo to set environment variables:
    
    ```bash
    $ cp .env.example .env
    # Make sure to enable Sentry!
    ```

1.  Install the pinned Node version and scripts dependencies from the repository root.
    Repeat this step after changes to `.node-version` or the scripts lockfile. Keep dev
    dependencies installed because the jobs run the TypeScript sources with `tsx`.

    ```bash
    $ nvm install "$(cat .node-version)"
    $ nvm use "$(cat .node-version)"
    $ (cd scripts && PUPPETEER_SKIP_DOWNLOAD=true npm ci --include=dev)
    $ (cd scripts && npm run validate:schedules)
    $ dirname "$(command -v node)"
    ```

1.  Run `crontab -e`. Replace `NODE_BIN` below with the absolute directory printed above.
    Cron does not load nvm from the interactive shell. The update job requires Linux
    `flock`, a dedicated checkout on `main`, and permission to push to `origin/main`.

    ```
    PATH=NODE_BIN:/usr/local/bin:/usr/bin:/bin

    */15 * * * * /home/jwngr/notreda.me/scripts/ndSchedules/update.sh
    0 6 * * * cd /home/jwngr/notreda.me/scripts && ./node_modules/.bin/tsx ndSchedules/auditFutureSchedules.ts
    ```

    Each run fast-forwards the checkout and works in a temporary Git worktree. The wrapper
    validates the schedule before pushing poll and schedule JSON changes. If the push races another
    commit, the next run regenerates the changes from the latest main.

1.  Install a mail service in order to read logs from cron jobs:

    ```bash
    $ sudo apt-get -yq install postfix
    # Choose "Local only" and use the default email address.
    ```

    **Note:** Cron job logs will be written to `/var/mail/jwngr`.

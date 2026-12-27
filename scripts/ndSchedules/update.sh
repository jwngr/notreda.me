#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")/../.."
repo=$(pwd)

if [[ $(uname -s) != Linux || $(git branch --show-current) != main ]]; then
  echo "[ERROR] Run the schedule cron job on the production Linux checkout of main." >&2
  exit 1
fi

# Don't let overlapping cron runs publish competing updates.
exec 9>"$(git rev-parse --git-path nd-schedule.lock)"
flock -n -E 75 9 || {
  status=$?
  if [[ $status == 75 ]]; then exit 0; fi
  exit "$status"
}

git pull --ff-only origin main
if [[ $(git rev-parse HEAD) != $(git rev-parse FETCH_HEAD) ]]; then
  echo "[ERROR] Refusing to publish local commits from the cron checkout." >&2
  exit 1
fi

# Keep partial writes and failed validation out of the checkout used by the next run.
run=$(mktemp -d)
git worktree add --quiet --detach "$run" HEAD
trap 'git -C "$repo" worktree remove --force "$run"' EXIT
ln -s "$repo/scripts/node_modules" "$run/scripts/node_modules"
if [[ -f "$repo/.env" ]]; then ln -s "$repo/.env" "$run/.env"; fi

(
  cd "$run/scripts"
  ./node_modules/.bin/tsx ndSchedules/update.ts
  npm run validate:schedules
)

cd "$run"
git add -- 'data/polls/*.json' 'website/src/resources/schedules/*.json'
if git diff --cached --quiet; then
  echo "[INFO] No updated data files detected."
  exit 0
fi

git commit -m "[CRON] Automatically updated data files"
git push origin HEAD:main

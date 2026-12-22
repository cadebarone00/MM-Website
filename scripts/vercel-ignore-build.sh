#!/bin/bash
# Vercel "Ignored Build Step" (project_specs.md "Vercel: skip website builds when only app/docs/SQL changed").
# Vercel runs this before every build: exit 0 = skip the build, exit 1 = build.
# It only skips when EVERY changed file is in a folder the website never uses.
# Whenever it is unsure, it builds.

PREV="$VERCEL_GIT_PREVIOUS_SHA"
THIS="${VERCEL_GIT_COMMIT_SHA:-HEAD}"

# No earlier deployed commit to compare with (first build, or history not available) -> build.
if [ -z "$PREV" ] || ! git cat-file -e "$PREV^{commit}" 2>/dev/null; then
  echo "No earlier deployed commit to compare with. Building."
  exit 1
fi

if ! CHANGED=$(git diff --name-only "$PREV" "$THIS"); then
  echo "Could not compare with the earlier deploy. Building."
  exit 1
fi

# Same files as last time (for example a manual redeploy) -> build.
if [ -z "$CHANGED" ]; then
  echo "No file changes found. Building."
  exit 1
fi

# Folders the website does not use: phone app, docs, SQL, native shells, top-level notes.
SKIPPABLE='^(mobile/|docs/|supabase/|android/|ios/|[^/]+\.md$)'

WEBSITE_FILES=$(echo "$CHANGED" | grep -vE "$SKIPPABLE")
if [ -n "$WEBSITE_FILES" ]; then
  echo "Website files changed. Building."
  echo "$WEBSITE_FILES" | head -20
  exit 1
fi

# A skippable file that website code imports (for example @/mobile/assets/icon.png) still needs a build.
while IFS= read -r FILE; do
  NO_EXT="${FILE%.*}"
  if grep -rqF "@/$NO_EXT" app lib components middleware.ts 2>/dev/null; then
    echo "Website code uses $FILE. Building."
    exit 1
  fi
done <<< "$CHANGED"

echo "Only phone app, docs or SQL files changed. Skipping this build:"
echo "$CHANGED" | head -20
exit 0

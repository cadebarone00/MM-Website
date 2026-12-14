#!/usr/bin/env bash
# repo-cleanup.sh — SAFE, reversible cleanup for MM-Website.
#   ./scripts/repo-cleanup.sh            DRY RUN (default): prints what it would do, changes nothing
#   ./scripts/repo-cleanup.sh --apply    does it on a NEW branch (chore/repo-cleanup) and commits. Never pushes.
#
# What it does NOT do (on purpose): delete anything from your disk, rewrite git history,
# touch supabase/, docs/, app/, lib/, components/, mobile/, or move any file that code or a
# workflow references. "Untrack" = git rm --cached: file leaves the repo but stays on your computer.
set -euo pipefail

APPLY=0; [[ "${1:-}" == "--apply" ]] && APPLY=1
cd "$(git rev-parse --show-toplevel)"
BRANCH="chore/repo-cleanup"
say() { printf '%s\n' "$*"; }
run() { if (( APPLY )); then "$@"; fi; }

if (( APPLY )); then
  if [[ -n "$(git status --porcelain)" ]]; then say "ERROR: working tree has uncommitted changes. Commit or stash first."; exit 1; fi
  git checkout -b "$BRANCH"
fi

untrack() { # untrack <label> <paths...>
  local label="$1"; shift
  (( $# )) || { say "• $label: nothing to do"; return; }
  say "• $label: untracking $# path(s)"
  printf '    %s\n' "${@:1:5}"; (( $# > 5 )) && say "    …and $(( $# - 5 )) more"
  run git rm -r --cached -q --ignore-unmatch -- "$@"
}

# ---------- Batch A: junk that should never be in git ----------
mapfile -t A < <(git ls-files | grep -E '^(\.npm-cache/|test-results/|\.superpowers/|_tmp[^/]*\.(mjs|js|ts)$|\.draft-[^/]*\.txt$|\.scratch-[^/]*$|build-output\.txt$|debug\.log$)' || true)
untrack "A. junk (npm cache, test output, logs, scratch scripts, agent scratch)" "${A[@]}"

# ---------- Batch B: root-level media/spreadsheets that nothing references ----------
CANDIDATES=("hero-video.mp4" "The Kill.mp4" "2027 Maroon Masters.xlsx" "2026 Maroon Masters (3).xlsx" "Highlights_engine.xlsx.xlsx"
  "Maroon Masters Danzante (1).xlsx" "Maroon Masters Pinehurst (1).xlsx" "IMG_2132.jpeg" "leaderboard-2027-preview.png"
  "insta icon bw.png" "linked in icon bw.webp")
B=()
for f in "${CANDIDATES[@]}"; do
  git ls-files --error-unmatch -- "$f" >/dev/null 2>&1 || continue
  # referenced by any tracked file other than junk we are already removing? (rc 0 = referenced, 1 = not, other = error -> stop)
  rc=0
  git grep -qF -- "$f" -- . ':(exclude)package-lock.json' ':(exclude).npm-cache' ':(exclude)test-results' ':(exclude).superpowers' \
    ':(exclude)_tmp-*' ':(exclude)CHANGELOG.md' ':(exclude)docs/archive' || rc=$?
  if   (( rc == 0 )); then say "• B. SKIP \"$f\" — still referenced somewhere (kept)"
  elif (( rc == 1 )); then B+=("$f")
  else say "ERROR: reference check failed for \"$f\" (git grep rc=$rc). Stopping."; exit 1; fi
done
untrack "B. unreferenced root media/spreadsheets (~200 MB)" "${B[@]}"

# ---------- Batch C: raw-photo copies byte-identical to files already in public/ ----------
C=()
declare -A seen
while IFS= read -r f; do
  [[ "$f" == Players/* || "$f" == MAROON/* ]] || continue
  h=$(git hash-object -- "$f")
  if git ls-files -s | awk -v h="$h" '$2==h {print}' | cut -f2- | grep -qE '^public/'; then C+=("$f"); fi
done < <(git ls-files)
untrack "C. duplicate originals in Players/ and MAROON/ (identical copy lives in public/)" "${C[@]}"
(( ${#C[@]} )) && say "    (your local copies stay on disk and will show as untracked; delete them yourself once you are happy)"

# ---------- Batch D: .gitignore so they don't come back ----------
MARK="# --- added by repo-cleanup.sh ---"
if ! grep -qF "$MARK" .gitignore; then
  say "• D. appending ignore rules to .gitignore"
  if (( APPLY )); then cat >> .gitignore <<'EOF'

# --- added by repo-cleanup.sh ---
.npm-cache/
test-results/
playwright-report/
*.log
debug.log
_tmp-*
.draft-*
.scratch-*
build-output.txt
# raw media + working spreadsheets live outside git
/*.mp4
/*.xlsx
/IMG_*.jpeg
.claude/settings.local.json
EOF
  fi
else say "• D. .gitignore already updated"; fi

# ---------- Batch E: .vercelignore (faster builds; nothing here is used by the website build) ----------
if [[ ! -f .vercelignore ]]; then
  say "• E. creating .vercelignore"
  if (( APPLY )); then cat > .vercelignore <<'EOF'
# NOTE: do NOT add mobile/ (website imports @/mobile/assets/*), docs/, or unanchored *.mp4 (public/videos/home-hero.mp4 is served).
android/
ios/
test-results/
Players/
MAROON/
/*.mp4
/*.xlsx
EOF
  fi
else say "• E. .vercelignore exists"; fi

if (( APPLY )); then
  git add -A .gitignore .vercelignore 2>/dev/null || true
  git commit -q -m "chore: untrack junk, unreferenced media and duplicate photos; add ignore rules and .vercelignore" || say "(nothing to commit)"
  say; say "Done on branch $BRANCH (not pushed). Next: npm run build && npm test, open a PR, check the Vercel PREVIEW deploy, then merge."
  say "Undo everything:  git checkout main && git branch -D $BRANCH"
else
  say; say "DRY RUN only. Re-run with --apply to do it on branch $BRANCH."
fi

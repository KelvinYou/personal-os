# Release and Deploy Standard

One release model for every repository the owner ships. Each repository keeps its own release document for the mechanics; this file owns the rules they share. Database migration practice lives in [solo-startup-database-and-git.md](knowledge/solo-startup-database-and-git.md).

Surveyed 2026-12-16 across `portfolio-website`, `popup-card`, `ai-stock-analysis` and the local-only repositories.

## The invariant

**Production always runs exactly one tag, and that tag points at a commit on `main` that passed CI.**

Everything below follows from it. Anyone (or any agent) asking "what is live?" answers with a tag, a GitHub Release and its notes, not with "whatever `main` was at some point".

## Rules for every released repository

1. **Trunk-based.** One deployable `main`. Short-lived branches for risky changes; their Vercel preview is the review surface. Conventional Commits in English.
2. **Tags only on `main`.** The release workflow checks `git merge-base --is-ancestor "$GITHUB_SHA" origin/main` and fails otherwise.
3. **Annotated, immutable tags.** `git tag -a`. Never move, delete or re-push a published release tag; a fix is a new tag.
4. **The tag produces the GitHub Release.** Notes come from `CHANGELOG.md` (SemVer repositories) or the commits since the previous tag (CalVer). A tag that cannot produce notes fails the job.
5. **`v*` is reserved for releases.** Any other marker uses its own prefix, such as `resume-YYYY-MM` in `portfolio-website`.
6. **Push the commit, then the tag.** A rebase after tagging changes the hash, so tag what is already on `origin/main`.
7. **Pin deploy tooling.** `vercel@<version>`, the Supabase CLI and actions are pinned versions, not `latest`.
8. **Secrets stay in GitHub/Vercel/Supabase secrets.** Only `.env.example` with variable names is committed.

## Choose the release mode by what the repository is

| Kind | Version | Who tags | What deploys production | Example |
|---|---|---|---|---|
| Content site with no backend or consumers | CalVer `vYYYY.MM.DD`, `.2` for a second release that day | CI, automatically after checks pass | Every push to `main` (Vercel Deployment Checks gate it on CI) | `portfolio-website` |
| App with a backend, user data or a public URL people share | SemVer `vX.Y.Z`, must equal `package.json` `version` | The owner, by hand | Only the tag; pushes to `main` build previews only | `popup-card` |
| Library, pipeline or API with contracts | SemVer `vX.Y.Z`, derived from the tag (`hatch-vcs`) | The owner, by hand, after a `chore(release): vX.Y.Z` commit | The tag publishes the release; a hosted deploy, once added, runs from the same tag | `ai-stock-analysis` |
| Local-only tool or prototype | None; `main` is the version | — | Nothing is deployed | `personal-os`, `quiet-library`, `interview-cue`, `lepak-bot`, `anniversary-card`, `game-script-lab` |

When a repository moves up a row (a prototype gets a public URL, a static site gains Supabase), adopt that row's mode in the same change that adds the deployment. Default for any new deployed app: the tag-deploys row, copied from `popup-card/.github/workflows/release.yml`.

### SemVer bumps

| Bump | When |
|---|---|
| Minor (`0.X.0`) while below 1.0, major after | A public contract changes: API routes, schemas, CLI flags, a shared link format, or results that are no longer comparable |
| Patch | Fixes and internal changes |
| None | Data refreshes, docs-only and submodule-pointer commits |

## Rollback

1. **Restore service first** with the platform's instant rollback: `vercel rollback <deployment>`, then `vercel promote <deployment>` once a fixed release is ready, because a rollback turns off automatic production assignment.
2. **Fix forward** on `main` and release a new tag (patch for SemVer, the next date suffix for CalVer).
3. Never re-tag an old commit to roll back.
4. Database changes are expand-and-contract, so the previous app release still works against the migrated schema. Otherwise step 1 is not safe; see [solo-startup-database-and-git.md](knowledge/solo-startup-database-and-git.md#take-one-change-from-laptop-to-production).

## Database, functions and containers

- Supabase migrations and edge functions ship before the application release that needs them, and stay compatible with the previous release.
- Keep that order in the release checklist until the release job applies migrations itself.
- Container images are tagged with the release tag and the commit SHA; `latest` is never the only tag.

## Release checklist

1. `main` is green and pushed.
2. SemVer: bump `package.json` / `CHANGELOG.md`, commit `chore(release): vX.Y.Z`, push.
3. Migrations or edge functions needed by this release are applied.
4. `git tag -a vX.Y.Z -m "vX.Y.Z"` then `git push origin vX.Y.Z`.
5. The release workflow is green, the GitHub Release exists, and one critical user path works on production.

## Repository status (2026-12-16)

| Repository | Mode | Gaps against this standard |
|---|---|---|
| `portfolio-website` | CalVer, auto-tag, deploy on `main` | None |
| `popup-card` | SemVer, tag deploys | None once branch `chore/release-standard` merges (rollback order, pinned `vercel@69.2.0`, migration ordering note); migrations are still applied by hand |
| `ai-stock-analysis` | SemVer, tag publishes release | Not hosted yet; when it is, the deploy job must run from the same tag and tag the image with the version |
| Local-only repositories | No releases | None |

Repository release documents: [`portfolio-website/docs/release.md`](../repos/portfolio-website/docs/release.md), [`ai-stock-analysis/docs/development.md#releases`](../repos/ai-stock-analysis/docs/development.md#releases), `~/Documents/dev/popup-card/README.md#releasing`.

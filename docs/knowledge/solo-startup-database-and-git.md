---
type: explanation
status: active
summary: Choose a database and release workflow for a solo startup, test schema upgrades against existing data, and verify recovery before trusting the product with customer records.
updated: 2026-11-27
review_after: 2027-05-27
---

# Database and Git practices for a solo startup

For a hosted product with shared customer accounts, start with one private product repository, one managed PostgreSQL database in production, a disposable local database and a short release pipeline. Put application changes and the migrations they depend on in the same review. A founder should be able to answer three questions during an incident: which revision is live, which migrations actually ran, and how much customer work a restore would lose.

## Choose the smallest setup that fits the product

| Milestone | What to put in place | When to spend more |
| --- | --- | --- |
| Testing an idea with disposable data | Git, dependency lockfile, reproducible local setup, synthetic fixtures. SQLite suits a local-first app or a single server with durable disk and modest write concurrency. | Choose a client/server database when multiple application instances need shared writes or writers cannot queue. |
| First external user with valuable data | Separate local and production credentials, versioned migrations, automated tests, off-site backups and one timed restore. Managed PostgreSQL is my default for a hosted multi-user app. Supabase is convenient when the product also needs Auth, Storage or a client-facing API. | Pay for an availability or recovery requirement as soon as the free service falls short, even with one user. |
| Hosted integrations or a second contributor | Add shared staging when a stable public endpoint, payment sandbox, OAuth callback or collaborative acceptance test needs one. Promote the same revision tested there. | Add per-PR databases when simultaneous changes repeatedly interfere with each other's testing. |

These milestones are recommendations. SQLite documents its single-writer and deployment trade-offs. Supabase documents the availability and recovery limits of its hosting plans. [SQLite deployment guidance](https://www.sqlite.org/whentouse.html) · [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod) · [PostgreSQL and MySQL trade-offs](mysql-vs-postgresql.md)

## Give each kind of state a home

| State | Owner and handling |
| --- | --- |
| Application, lockfile, schema, indexes, constraints, database functions and access policies | Git. Choose one migration runner for each schema. Once a migration reaches a shared environment, append a corrective migration so every installation can replay the same history. |
| Test accounts, example orders and edge cases | Synthetic fixtures in Git, loaded in local development and CI. Include two different account owners to test isolation. |
| Values the application requires at runtime | Deploy versioned, repeatable reference-data changes, such as inserting a required role. Production must work with development seeds disabled. |
| Customer records and uploaded objects | Production database and object storage, with access-controlled backups for both. Keep production dumps out of Git and routine developer environments. |
| Secrets and environment-specific settings | Commit variable names and setup instructions. Supply values per environment. Keep privileged keys in server or release secrets. Document how to reconstruct hosted settings, OAuth callbacks and storage configuration. |

Supabase distinguishes migration history, seed data and hosted configuration. Its database backups cover Storage metadata while the object bytes require separate protection. [Environment management](https://supabase.com/docs/guides/deployment/managing-environments) · [Database backup scope](https://supabase.com/docs/guides/platform/backups)

## Take one change from laptop to production

1. **Branch briefly from main.** Keep one deployable main branch and one purpose per change. For a solo founder, a PR gives you a diff to reread, a CI result and a release record. Add peer review for sensitive changes once a second contributor joins. DORA's findings concern delivery teams. Short branches are a practical adaptation for one founder. [DORA on trunk-based development](https://dora.dev/capabilities/trunk-based-development/)
2. **Run two database checks.** Rebuild an empty database from all migrations and run application and permission tests. For changes touching existing rows, also start at the previous release, load representative old records and apply only the pending migrations. Include nulls, duplicates or old enum values where relevant. An empty database can accept a constraint that rejects yesterday's customers. [PostgreSQL constraint validation](https://www.postgresql.org/docs/current/sql-altertable.html)
3. **Release one revision at a time.** Run production migrations in a dedicated deployment job with an explicit target. Keep production credentials out of PR jobs. Record the commit SHA, migration IDs and deployment result. If a migration fails, stop the application rollout and inspect actual migration history before retrying. Check a critical user journey after deployment. [GitHub deployment environments](https://docs.github.com/en/actions/concepts/workflows-and-actions/deployment-environments) · [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)
4. **Keep rollback possible across app versions.** Suppose customers can rename a workspace and you are replacing its name column. Add the new column, deploy writers that update both columns, then backfill existing rows in retryable batches without overwriting newer edits. Verify parity, switch reads, and retire old writers before removing the old column in a later release. A failed app rollout can then return to a compatible revision. For large live tables, review lock behavior and validate constraints separately where supported. [Expand-and-contract migration](https://www.prisma.io/docs/guides/database/data-migration) · [PostgreSQL ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html)

## Prove recovery before the first irreplaceable record

Choose the maximum acceptable lost work (RPO) and time offline (RTO) in business terms. For example, a nightly snapshot can leave almost a day of orders to reconstruct. If those orders cannot be reconstructed, choose a shorter recovery interval or point-in-time recovery before accepting them. Enable alerts for failed or stale backups. [AWS recovery testing guidance](https://docs.aws.amazon.com/wellarchitected/latest/framework/rel_backing_up_data_periodic_recovery_testing_data.html)

Restore into an isolated environment with outbound email and payment jobs disabled. Time the exercise, check the newest recovered record, sign in with a test identity, open an uploaded file and confirm that a second account cannot read the first account's data. Record the commands, elapsed time and missing settings. For accidental deletion, recover into a separate database first and selectively reconcile lost records so valid writes received after the incident survive. [AWS recovery testing guidance](https://docs.aws.amazon.com/wellarchitected/latest/framework/rel_backing_up_data_periodic_recovery_testing_data.html) · [Supabase backup scope and restoration](https://supabase.com/docs/guides/platform/backups)

## If the product uses Supabase

Pin the CLI version in the repo. Start the local stack with Docker and the CLI. For an existing hosted project, pull and review a schema baseline, then verify a clean local rebuild. Inventory custom Auth triggers, Storage policies, buckets and hosted settings separately. Write SQL in a new migration or generate a diff from local Studio and inspect it. Run local reset and pgTAP tests, including cross-account denial. With the CLI documented in November 2026, specify the remote project explicitly for production pulls and pushes. A push dry run lists pending work. The upgrade test exercises the SQL. [CLI target selection](https://supabase.com/docs/guides/local-development/local-and-hosted-projects) · [Environment management](https://supabase.com/docs/guides/deployment/managing-environments)

As checked in November 2026, Free allows two active projects across eligible organizations, low-activity projects can pause after a week, and hosted Branching starts on Pro. Free projects also lack downloadable managed database backups. A second free staging project can help test an integration. For paying customers, prioritize recovery and availability against the targets above before purchasing preview environments. [Supabase pricing](https://supabase.com/pricing) · [Billing FAQ](https://supabase.com/docs/guides/platform/billing-faq) · [Production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)

### Deploy from local Docker to a hosted project

A release takes reviewed SQL from the Git revision being deployed. Docker supplies the disposable development database. The hosted database keeps its own rows and executes the SQL in each pending migration, including any explicit data changes.

1. **Establish the starting point once.** For a fresh hosted project, capture local application tables and policies in migration files. For an existing live schema with no Git history, first pull the live baseline with the pinned CLI (`npx supabase db pull --remote="$PROD_PROJECT_REF"`), inspect it, confirm that remote migration history recognizes the baseline, and rebuild locally. Layer pending local changes on top. If both sides already have migration histories, reconcile them before pushing.
2. **Test the exact revision.** In local Docker, run `npx supabase db reset` and `npx supabase test db`. For an upgrade, test with representative pre-upgrade rows as described above. Commit the migration alongside its application change.
3. **Apply from a serialized release job.** Supply production credentials and the intended project ref to that job. Disable production seeding and inspect the CLI target and pending files. With the current CLI, a release can use the following sequence:

   ```sh
   set -eu
   : "${PROD_PROJECT_REF:?Set the production project reference}"
   export SUPABASE_DB_SEED_ENABLED=false
   npx supabase db push --dry-run --remote="$PROD_PROJECT_REF"
   npx supabase db push --remote="$PROD_PROJECT_REF"
   npx supabase migration list --remote="$PROD_PROJECT_REF"
   ```

4. **Verify the result.** Confirm the expected migration IDs, release the compatible application and test a customer read/write path. On failure, stop the rollout and inspect the actual schema and recorded migrations before choosing a fix. Reserve database resets for disposable databases.

If the Docker volume holds valuable records, plan a separate one-time data import. Identify the required tables and dependencies, rehearse in an isolated destination, control writes during cutover, and reconcile counts and representative records before switching traffic. Transfer uploads separately and verify access. Configure hosted Auth redirects, provider secrets and Edge Functions through their respective deployment paths. [Supabase CLI targets and seeding](https://supabase.com/docs/guides/local-development/local-and-hosted-projects) · [Managing environments](https://supabase.com/docs/guides/deployment/managing-environments) · [Database backup scope](https://supabase.com/docs/guides/platform/backups)

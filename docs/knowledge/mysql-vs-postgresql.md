---
type: explanation
status: active
summary: Compare MySQL (InnoDB) and PostgreSQL on MVCC and cleanup, connection model, DDL transactions, data strictness and JSON indexing, with corrections to common outdated claims and a default choice for new projects.
updated: 2026-11-23
review_after: 2027-11-23
---

# MySQL vs PostgreSQL

[Status: OK] Verified on 2026-11-23 against official MySQL 8.0 manual pages and
secondary engineering write-ups (sources below). Version-specific behaviour
changes; recheck against the current manuals before citing a detail in a design
review.

## Bottom line

- Default for a new project with no other constraint: **PostgreSQL**, for
  transactional DDL, richer index types and the extension ecosystem.
- Choose **MySQL** when the team already operates it, the workload is simple
  high-volume CRUD, or the product depends on the MySQL ecosystem (WordPress,
  Vitess, PlanetScale).
- Both are mature ACID databases. Most real failures come from long-running
  transactions and poor schema design, not from the engine choice.

## Key differences

| Area | MySQL (InnoDB) | PostgreSQL |
| --- | --- | --- |
| Where old row versions live | Current row stays in the table; older versions go to the undo log, reached through a roll pointer | Every version is a tuple in the table heap, filtered by `xmin`/`xmax` against the snapshot |
| Cleanup of old versions | Background **purge** of undo records | **VACUUM** / autovacuum removes dead tuples |
| Typical failure mode | Long transactions block purge, undo history grows | Long transactions block VACUUM, tables and indexes bloat |
| Connection model | One thread per connection | One forked OS process per connection; a pooler such as PgBouncer is the norm at scale |
| DDL inside a transaction | Atomic **per statement** since 8.0, but DDL causes an implicit commit, so `ROLLBACK` cannot undo it | DDL is transactional; a whole migration can be rolled back |
| Invalid data | Since 5.7 the default `sql_mode` includes `STRICT_TRANS_TABLES`; invalid values are rejected. Lenient behaviour only returns if `sql_mode` is relaxed | Strict by design; there is no lenient mode |
| JSON indexing | Index a chosen path through a generated column or functional index; multi-valued index on JSON arrays since 8.0.17. No whole-document index | `JSONB` with a GIN index covers keys and values across the whole document; expression B-tree indexes for single paths |
| Other index types | B-tree, full-text, spatial | B-tree, GIN, GiST, BRIN, hash, partial and expression indexes |
| Extensions | Plugin model, smaller ecosystem | PostGIS, pgvector, TimescaleDB and many more |

## Outdated claims to avoid

These are common in older articles and in interview answers. They are not true
of MySQL 8.0 and later:

1. "MySQL silently truncates bad data." Strict mode is on by default. It only
   happens when `sql_mode` is relaxed (often in legacy configs).
2. "MySQL has no CTEs or window functions." Both have been available since 8.0.
3. "MySQL JSON cannot be indexed." Path-level functional and multi-valued
   indexes exist; the real gap is the lack of a whole-document index like GIN.
4. "MySQL DDL is not atomic." Each DDL statement is atomic since 8.0. What is
   still missing is multi-statement transactional DDL.

## Interview talking points

- MVCC: undo log plus purge (InnoDB) versus heap versions plus VACUUM
  (PostgreSQL). Both are hurt by long-running transactions.
- Connections: threads versus processes, and why PostgreSQL deployments
  usually add PgBouncer. Pooling is not automatically faster; one Percona test
  measured higher throughput with direct connections at low concurrency.
- Migrations: PostgreSQL can wrap schema changes in one transaction; MySQL
  needs each step to be safe on its own.

## Sources

- MySQL 8.0 manual: [Atomic DDL](https://dev.mysql.com/doc/refman/8.0/en/atomic-ddl.html),
  [Statements that cannot be rolled back](https://dev.mysql.com/doc/refman/8.0/en/cannot-roll-back.html),
  [Server SQL modes](https://dev.mysql.com/doc/refman/8.0/en/sql-mode.html)
- EnterpriseDB: [MySQL vs PostgreSQL, VACUUM vs purge](https://www.enterprisedb.com/blog/mysql-vs-postgresql-part-2-vacuum-vs-purge)
  (2011-era; worker counts may be dated)
- Andy Pavlo: [The part of PostgreSQL we hate the most](https://www.cs.cmu.edu/~pavlo/blog/2023/04/the-part-of-postgresql-we-hate-the-most.html)
  (opinion on PostgreSQL MVCC costs)
- Bytebase: [Postgres vs MySQL DDL transactions](https://www.bytebase.com/blog/postgres-vs-mysql-ddl-transaction/),
  [JSON support](https://www.bytebase.com/blog/postgres-vs-mysql-json-support/)
- Percona: [Scaling PostgreSQL with PgBouncer](https://www.percona.com/blog/2018/06/27/scaling-postgresql-with-pgbouncer-you-may-need-a-connection-pooler-sooner-than-you-expect/)

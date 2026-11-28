---
type: reference
status: active
summary: Ten backend concurrency patterns that high-traffic interviews probe (locks, queues, hot counters, push, idempotency, feeds, MySQL vs PostgreSQL), each with its problem, mechanism, trade-off and interview question.
updated: 2026-11-23
---

# High-concurrency backend patterns

Each pattern answers one question: **what goes wrong when two requests touch the same
thing at the same time, or when one thing must reach many places?** Learn the problem
first. The tool can change from one company to the next.

## 1. Serialise writes to one record: `SELECT ... FOR UPDATE`

- **Problem:** two saves to the same draft both read version N and both write N+1, so
  one save is lost.
- **Mechanism:** read the row with `FOR UPDATE` inside a transaction. The second
  transaction waits until the first commits.
- **Trade-off:** simple and correct, but every writer to that row queues up. Use it on rare
  writes, not on a hot row such as a popular post's like count (see pattern 3).
- **Alternative:** optimistic locking. Add a `version` column, run
  `UPDATE ... WHERE id = ? AND version = ?`, and retry when no row is updated. This
  works better when conflicts are rare and holding a lock is expensive.
- **Interview question:** "Pessimistic or optimistic locking, and when would you choose each?"

## 2. Work queue in the database: `FOR UPDATE SKIP LOCKED`

- **Problem:** several worker instances poll one table for pending jobs, and two of them
  pick up the same job.
- **Mechanism:** `SELECT ... WHERE status = 'PENDING' ORDER BY created_at LIMIT n FOR
  UPDATE SKIP LOCKED`. Each worker locks a different batch and skips rows that another
  worker holds.
- **Trade-off:** you need no extra infrastructure for moderate volume. At high volume,
  move to a real queue.
- **Availability:** PostgreSQL 9.5+ and MySQL 8.0+.

## 3. Hot counter: write-behind

- **Problem:** a viral post gets thousands of likes per second. A database
  `UPDATE likes = likes + 1` on one row becomes a lock queue (pattern 1 at its worst).
- **Mechanism:** run `INCR` in Redis on the request path. A background job, or a queue
  consumer, flushes the totals to the database in batches.
- **Hot key:** a single Redis key on one shard can also saturate. Split it into
  `like:{postId}:{0..N}` and sum the shards when you read the count, or aggregate in
  memory for a few hundred milliseconds before you write.
- **Trade-off:** Redis and the database disagree for a short time, and a Redis failure
  can lose increments that have not been flushed. Keep the per-user "has liked" record
  durable, because users notice when that record is wrong. A count that is briefly off
  matters less.
- **Interview question:** "Design the like button for a post with 10M views."

## 4. Rate limiting in Redis

- **Fixed window:** run `INCR` on `key:{minute}` and set `EXPIRE` on the first hit. It is
  cheap, but up to 2× the limit can pass around a window boundary.
- **Sliding window:** store a ZSET of request timestamps. Remove the timestamps that are
  older than the window, count what remains, then add the new one.
- **Atomicity:** run the check and the write in one Lua script. Separate commands race
  between instances.

## 5. Message queues: what each one guarantees

| | Redis Pub/Sub | Redis Streams | Kafka |
|---|---|---|---|
| Message kept if no one is listening | No | Yes | Yes |
| Consumer groups (each message is handled by one worker) | No | Yes | Yes |
| Ordering | — | Per stream | Per partition (choose the partition key) |
| Replay past messages | No | Yes, by ID | Yes, by offset |
| Typical use | Broadcast to live instances | Light job queue | High-volume event backbone |

- **Fan-out and direct:** fan-out sends every message to every subscriber, such as
  "tell all instances". Direct sends each message to one consumer in a group, such as
  "process this job once".
- **Delivery:** Kafka with offset commits gives at-least-once delivery by default, so
  consumers must be idempotent (pattern 7).
- **Rebalance:** when a consumer joins or leaves, Kafka reassigns its partitions to the
  remaining consumers. A message that was processed but not yet committed can then be
  processed again.
- **Interview question:** "Why Kafka instead of Redis for this?" Answer with durability,
  replay, partitioned ordering and throughput, not just "it is more scalable".

## 6. Real-time push across many instances

- **Problem:** a user's SSE or WebSocket connection lives on instance A, but the event
  that should reach them is produced on instance B.
- **Mechanism:** B publishes the event to a fan-out channel (pattern 5). Every instance
  receives it and delivers it only to the connections it holds locally.
- **SSE or WebSocket:** SSE is one-way (server to client), runs over plain HTTP and
  reconnects automatically. WebSocket is two-way and fits chat, live comments or
  interactions on a live stream.
- **Large live rooms:** broadcasting every comment to 100k viewers is N×M messages. Batch
  comments every 200–500 ms, sample them when traffic peaks, and shard viewers by room.

## 7. Idempotency

- **Problem:** retries, double clicks and at-least-once queues deliver the same request
  twice.
- **Mechanism:**
  - Use a client-supplied idempotency key with a database unique constraint, and return
    the stored result when the key repeats.
  - Use conditional state transitions, such as
    `UPDATE ... SET status = 'DONE' WHERE id = ? AND status = 'PENDING'`. If no row
    changed, the request was already handled.
- **Rule:** the database constraint is the guard. A "check then insert" in application
  code races between two requests.

## 8. Parallel fan-out in the JVM: `CompletableFuture`

- **Mechanism:** start N independent calls with `supplyAsync`, then
  `CompletableFuture.allOf(...).join()`.
- **Pitfall:** `supplyAsync` without an executor runs on `ForkJoinPool.commonPool()`.
  Blocking I/O there starves everything else that uses the common pool. Pass a bounded
  pool, and choose a rejection policy on purpose.
- **Also know:** `synchronized` vs `ReentrantLock` (try-lock, timeouts and fairness),
  `ConcurrentHashMap` (fine-grained locking, `computeIfAbsent`), thread-pool sizing
  (CPU-bound: about the core count; I/O-bound: larger).

## 9. Feed timeline

- **Push (fan-out on write):** when an author posts, write the post ID into every
  follower's timeline, for example a Redis ZSET scored by time. Reads are fast, but a
  post from an author with 10M followers becomes 10M writes.
- **Pull (fan-out on read):** merge the recent posts of followed authors at read time.
  Writes are cheap, but each read is expensive.
- **Hybrid (the usual answer):** push for normal authors and pull for very large ones,
  then merge the two at read time.
- **Pagination:** use a cursor (`score < lastSeenScore`), not `OFFSET`. Offsets skip or
  repeat items while new posts arrive.
- **Cap the length:** keep the last N items per timeline and rebuild older pages from the
  database.

## 10. MySQL (InnoDB) vs PostgreSQL

| | MySQL InnoDB | PostgreSQL |
|---|---|---|
| Default isolation | Repeatable Read | Read Committed |
| MVCC storage | Old versions in the undo log | Old row versions in the table, cleaned up by `VACUUM` |
| Range locking | Gap and next-key locks under Repeatable Read | No gap locks; uses predicate locks under Serializable |
| `FOR UPDATE` on an unindexed column | Can lock far more rows than expected | Locks only the matched rows |

- **Interview question:** "How do you debug a deadlock?" In MySQL, read
  `SHOW ENGINE INNODB STATUS`. In both databases, lock rows in a consistent order and
  keep transactions short.

## Study order

1. Patterns 1, 3, 7: these come up in almost every system-design round.
2. Patterns 5 and 9: needed for any feed or event-driven role.
3. Patterns 6, 8, 10: depth questions once the design is accepted.

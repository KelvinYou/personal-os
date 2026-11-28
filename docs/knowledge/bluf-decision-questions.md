---
type: howto
status: active
summary: Write questions for a decision-maker (and any conclusion-bearing output) bottom line up front, with options, a recommendation, safe defaults and openable evidence, so the reader can answer in one pass.
updated: 2026-11-16
---

# BLUF decision questions

Use this for any output whose reader must decide or act: questions for a
product owner, review findings, status updates, handoffs. The goal is that the
reader can answer from the item alone, without opening the source documents
or asking a follow-up.

## The rules

1. **The title is the question the reader answers.** Write "Should users
   with balance access also see all transactions?" instead of a topic label
   like "Permission mapping issue". A reader who sees only the title should
   know what you need from them.
2. **Background is one or two sentences: the conflict and its consequence.**
   State what disagrees with what ("Spec says X, ticket says Y") and what
   happens if nobody decides. Skip how you found it.
3. **Give options and a recommendation.** List two or three concrete,
   mutually exclusive options (A / B), each with its cost, then
   "Recommend: A, because <one clause>". A closed question gets a faster
   answer than an open one. The recommendation is your position, not an
   agreed decision, so re-read every one before sending.
4. **When a safe default exists, write "Default X unless you object".** Typos,
   punctuation, singular or plural forms, and terminology alignment do not
   need a reply. The reader only has to act if they disagree.
5. **Cite evidence the reader can open.** Use spec section numbers, sheet row
   numbers and ticket IDs. Leave out source-code paths and line numbers when
   the reader is not an engineer, and keep them in your own notes.
6. **One decision per item.** Split independent decisions into child items.
   The parent item says "close when all children are answered".
7. **Rank by impact on the work.** P0 blocks implementation. P1 changes what
   gets built. P2 does not block starting. Put P0 first.
8. **Ask only what the reader owns.** Remove anything the team can settle
   itself, such as technical conventions or internal mappings. Asking anyway
   wastes the reader's attention and dilutes the real questions.
9. **Use the reader's vocabulary.** Write "users who can view balances" rather
   than an internal resource name.
10. **Check every example before sending.** One wrong row number or misquoted
    line costs more credibility than a missing item.

## Shape of one item

```text
<Question the reader answers?>
Background: <conflict in one sentence>. <consequence in one sentence>.
A. <option> — <cost>
B. <option> — <cost>
Recommend: A, because <reason>.
Evidence: <spec section>; <sheet row>; <ticket ID>
```

For a default-if-no-objection item:

```text
<Item> defaults to "<value>"
Background: <what is inconsistent, in one sentence>.
No reply needed unless you disagree.
```

## Before and after

Before (topic label, open question, engineer-only evidence):

> Permission mapping problem. The view-own and view-all permissions map to the
> same backend resource (`catalogue.ts:69-79`), so view-own cannot work on its
> own. What should we do?

After (question first, options, recommendation, openable evidence):

> Should users with balance or approval access automatically see all
> transactions?
> Background: the permissions sheet gives "View all" the same resource as
> "View balance" and "Approve", so a user granted only "View own" still sees
> everything.
> A. No — grant "View all" separately (frontend and backend remap resources).
> B. Yes — balance or approval access implies "View all".
> Recommend: A, otherwise "View own" has no effect.
> Evidence: spec 3.5 and 4.1; permissions sheet rows 6-27.

## Beyond product questions

The same principle applies to every conclusion-bearing output:

- First sentence is the conclusion or the next action, evidence after.
- No narration of the search ("first I checked A, then B").
- State what was not verified and how that affects the conclusion.
- End with one concrete next action.

## Sources

- [Delibr: write explicit questions with decisions](https://www.delibr.com/post/pos-should-write-explicit-questions-with-decisions-to-structure-the-conversations-around-new-features)
- [Engineered: bottom line up front](https://engineered.at/articles/bottom-line-up-front-write-to-make-decisions-faster)
- [Australian Government Style Manual: plain language](https://www.stylemanual.gov.au/style-manual-resources/quick-guides/quick-guide-plain-language)
- [Built In: are you asking too many questions?](https://builtin.com/articles/eigenquestion-product-management)

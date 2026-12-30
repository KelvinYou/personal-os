---
name: doc-writing
description: Write, restructure or review a document someone else must understand and act on, such as a technical note, README, explainer page, architecture page, report, how-to or guide, using the rules learned from the owner's past corrections. Use it when asked to write docs, write something up, make a page easier to understand, or when feedback says a document is hard to follow, too long, too plain or "reads like a blog". Also use it to record a new correction about a document. For a pre-implementation plan, RFC or ADR use design-doc for the structure and this skill for the wording; for one diagram use diagram-flow.
---

# Document Writing

A document works when its reader finds the answer in the first lines and can check it.
The rules below come from real corrections. Each `C` number points to a row in
[the correction log](references/corrections.md).

## Before writing

1. Read [the correction log](references/corrections.md). Rows marked as repeats are the
   mistakes most likely to happen again.
2. Settle four things from the request, and ask only if a wrong guess would waste the work:
   the reader, what they should do or decide afterwards, the language, and the format.
3. Decide what the document is for. "How it works today", "how it should be designed" and
   "how far we have got" are three different documents (C06, C08, C11).
4. Read the sources: code at the current commit, requirements, later decision records (C04).
   Search existing notes before asking for a fact.

## Structure

- Conclusion and its practical consequence come first, directly under the title. Scope and
  evidence follow (C01).
- For a feature, section 1 is the product reason, with the requirement section it comes from (C03).
- Headings name the topic. No story headlines, sayings, slogans or closing one-liners (C14).
- The body answers the title. For "how to control X": define X, then the method in order:
  before, during, after, preventing repeats (C18).
- Explain a concept through one real example from start to end. Define each term where it
  is first used (C16).
- Keep the main path short and move side topics and long detail into a collapsed or linked
  section (C03, C18).
- When editing an existing document, keep its tables, sections and layout unless a
  structural change was requested (C02).

## Show it

- Use a visual when it carries the explanation: a flow, lanes, a comparison, a chart or a real
  screenshot. No decoration (C13).
- Draw an arrow only if the second step really waits for the first. Independent work is
  drawn as parallel tracks (C10).
- A process with several roles needs role lanes and stages, and shows where a failure is
  caught and where it goes back (C19).
- Show a bug as the screen a user sees, before and after side by side, with the wrong value
  marked (C17).
- Build a demo around the hardest decision, using the layout a mature product would use, not
  a table with buttons or a page of form fields (C15).
- Critical actions must look different from ordinary notes (C20).

## Keep it true

- Label built, partly built and design only. Never infer the standard from what the
  repository happens to contain (C08).
- Never credit a person with finding, reviewing or deciding something unless it is
  confirmed (C12).
- Do not present a method as someone's practice unless they use it (C21).
- A reference document lends its form, never its content (C07).
- A question that needs a decision gives options, evidence (section, field, quote) and a
  suggestion with a short reason (C22).

## Before handing over

1. Read only the title, headings and first sentence of each section. They should give the
   whole argument.
2. Check that each diagram is true before checking its wording and layout.
3. Open the rendered result and look at every page. For HTML, check about 1280, 760 and
   390 px for overflow and overlap (C05). An overflow check is not a quality check (C09).
4. Compare it with the best accepted document of the same kind.
5. Put the content in the document. The chat reply says only what changed (C23).

## When the owner corrects a document

In the same turn:

1. Fix the document.
2. Search the log for the same mistake. If it is there, add the date to that row. Otherwise
   add a row with the next number.
3. If no rule above covers it, add one and cite the row. If a rule already covers it, the
   text did not work: propose a check, a template or an example instead of rewording it.
4. Write the row in general terms: no names, employers, products, private paths or quotes.
   The exact words belong in the project's own private or local correction record, if it has one.

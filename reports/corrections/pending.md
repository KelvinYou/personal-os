# Correction Queue — pending review

See AGENTS.md § "Correction Queue" for the protocol. Entries here await owner review;
accepted, reworded or rejected entries move to `archive.md` with their outcome.

The owner approved the previous queue dispositions on 2026-10-07;
historical corrections and implementation caveats remain in `archive.md`.

<!-- Template for a new entry:

## YYYY-MM-DD — <one-line summary>

**Class:** `<slug from enforcement.md, or a new kebab-case slug for a first occurrence>`

**What I did:** <the behavior that needed correcting>

**Your correction:** "<quoted>"

**Proposed AGENTS.md change:** <concrete wording, or "none — one-off, don't generalize">

**Enforcement level:** <architecture | types | lint/hook/CI | test | docs> — <why a higher level
doesn't work; which class in enforcement.md this joins, if any>

**Status:** pending

## 2026-11-18 — Match résumé positioning to the applied role

**Class:** application-resume-role-fit

**What I did:** Downloaded the owner's current full-stack résumé from the local portfolio and used it for both a Mobile Engineer II application and a Product Engineer application, without selecting frontend positioning for the mobile role.

**Your correction:** "apply frontend job时，应该用frontend的resume"

**Proposed AGENTS.md change:** Before uploading a résumé, match its version to the vacancy: frontend/mobile roles use the frontend-focused version; full-stack/product roles use the full-stack version. Verify the actual downloaded headline and content before upload.

**Enforcement level:** docs — The vacancy's actual responsibilities and résumé positioning require contextual judgment. The immediate preference is stored in the private application profile; adding a broad schema or code change is not needed for this correction.

**Status:** pending

-->

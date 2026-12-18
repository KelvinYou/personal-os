// Town attention outside the Lab radar (docs/design/office-world.md). Synthetic records only.
import assert from "node:assert/strict";
import { test } from "vitest";
import { researchWaitCount, researchWaits, waitNote, waitTotal } from "@/lib/office-attention";

test("research waits are proposals ready for review; unavailable research adds nothing", () => {
  assert.equal(researchWaitCount([{ status: "ready_for_review" }, { status: "accepted" }, { status: "revise" }, { status: "ready_for_review" }]), 2);
  assert.deepEqual(researchWaits(1).map(w => [w.department, w.station, w.label]), [["finance", "research", "1 proposal to review"]]);
  assert.deepEqual(researchWaits(0), []);
  assert.deepEqual(researchWaits(null), []);
});

test("total and per-department note combine every wait", () => {
  const waits = [...researchWaits(3)];
  assert.equal(waitTotal(waits), 3);
  assert.equal(waitNote(waits, "finance"), "3 proposals to review");
});

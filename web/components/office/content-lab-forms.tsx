"use client";

import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Select } from "@/components/shared/select";
import type { LabCollection, LabItem, Platform } from "@/lib/content-lab.gen";
import { platformLabel } from "@/lib/content-lab";
import type { LabWriteCommand, Measurement } from "@/lib/content-lab-write.gen";
import type { PostDetail, PostSummary } from "@/lib/office-posts-contract";

type Save = (command: LabWriteCommand) => Promise<LabCollection>;
const metricNames = ["views", "likes", "saves", "comments", "shares", "follows", "non_follower_reach"] as const;
type MetricName = typeof metricNames[number];
// null = not reported by the platform (kept distinct from an observed 0).
const blankCounts = () => Object.fromEntries(metricNames.map(name => [name, null])) as Record<MetricName, number | null>;
const metricLabel = (name: MetricName, platform: Platform) => name === "follows" ? "Post-attributed follows" : name === "non_follower_reach" ? "Non-follower reach" : name === "shares" && platform === "instagram" ? "Shares (sends)" : name === "comments" && platform === "threads" ? "Comments (replies)" : name[0].toUpperCase() + name.slice(1);
const urlExample: Record<Platform, string> = { xhs: "https://www.xiaohongshu.com/explore/…", instagram: "https://www.instagram.com/p/…", threads: "https://www.threads.com/@…/post/…", tiktok: "https://www.tiktok.com/@…/video/…" };
const iso = (value: string) => (value || undefined) as ISODateTimeString | undefined;
function localInput(date: string | Date) {
  const value = new Date(date), pad = (n: number) => String(n).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

export function ContentResultsForm({ items, posts, onSave }: { items: LabItem[]; posts: PostSummary[]; onSave: Save }) {
  const [postId, setPostId] = useState("");
  const item = items.find(i => i.post_id === postId);
  const [baseRevision, setBaseRevision] = useState<string | null>(null);
  const [platform, setPlatform] = useState<Platform>("xhs");
  const [url, setUrl] = useState(""), [publishedAt, setPublishedAt] = useState("");
  const [observedAt, setObservedAt] = useState(() => localInput(new Date()));
  const [source, setSource] = useState(""), [traffic, setTraffic] = useState<Measurement["traffic"]>("organic");
  const [counts, setCounts] = useState(blankCounts);
  const [pending, setPending] = useState(false), [message, setMessage] = useState(""), [failed, setFailed] = useState(false);
  useEffect(() => { if (!postId && items.length) load(items[0]); }, [items, postId]); // Initial selection only; never adopt a fresh revision over an existing draft.
  function load(next: LabItem, nextPlatform: Platform = platform) {
    const publication = next.record?.publications.find(p => p.platform === nextPlatform);
    setPostId(next.post_id); setBaseRevision(next.revision ?? null); setPlatform(nextPlatform);
    setUrl(publication?.url ?? ""); setPublishedAt(publication ? localInput(publication.published_at) : "");
    setCounts(blankCounts()); setSource(""); setObservedAt(localInput(new Date())); setMessage(""); setFailed(false);
  }
  const changed = item && (item.revision ?? null) !== baseRevision;
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (!item || changed) return;
    // Astryx fields expose aria-required only, so the required checks the native inputs used to do live here.
    const missing = [!url.trim() && `Published ${platformLabel[platform]} link`, !publishedAt && "Published at", !observedAt && "Measured at", !source.trim() && "Evidence source"].filter(Boolean);
    if (missing.length) { setFailed(true); setMessage(`Fill in ${missing.join(", ")} before saving. Your draft is kept.`); return; }
    setPending(true); setMessage(""); setFailed(false);
    try {
      const numeric = counts as Pick<Measurement, MetricName>;
      const result = await onSave({ action: "record_results", post_id: postId, expected_revision: baseRevision,
        publication: { platform, url: url.trim(), published_at: new Date(publishedAt).toISOString() },
        measurement: { platform, observed_at: new Date(observedAt).toISOString(), source: source.trim(), traffic, ...numeric } });
      setBaseRevision(result.items.find(i => i.post_id === postId)?.revision ?? null);
      setMessage("Results saved. The comparison now uses this recorded evidence.");
    } catch (error) { setFailed(true); setMessage(error instanceof Error ? error.message : "Results could not be saved. Your draft is kept."); }
    finally { setPending(false); }
  }
  return <form className="content-results-form" aria-label="Record published post results" onSubmit={event => void submit(event)}>
    <h3>Record published post results</h3><p>Enter what the platform actually reports. Leave unavailable counts blank; enter 0 only for an observed zero.</p>
    <Select className="content-lab-field" label="Post" value={postId} disabled={pending || !items.length} onValueChange={id => { const next = items.find(i => i.post_id === id); if (next) load(next); }} options={items.map(i => ({ value: i.post_id, label: posts.find(p => p.id === i.post_id)?.title ?? i.post_id }))} />
    {changed && <p role="alert">This record changed. Your draft is kept. <Button label="Load latest (replace form)" variant="secondary" onClick={() => item && load(item)}>Load latest (replace form)</Button></p>}
    <fieldset disabled={pending || !item || !!changed}>
      <Select className="content-lab-field" label="Platform" value={platform} onValueChange={value => item && load(item, value as Platform)} options={(Object.keys(platformLabel) as Platform[]).map(value => ({ value, label: platformLabel[value] }))} />
      <TextInput label={`Published ${platformLabel[platform]} link`} type="url" value={url} onChange={value => setUrl(value.slice(0, 2000))} placeholder={urlExample[platform]} />
      <div className="content-form-grid">
        <DateTimeInput label="Published at (local time)" presentation="native" value={iso(publishedAt)} onChange={value => setPublishedAt(value ?? "")} />
        <DateTimeInput label="Measured at (local time)" presentation="native" value={iso(observedAt)} onChange={value => setObservedAt(value ?? "")} />
      </div>
      <div className="content-form-grid">{metricNames.map(name => <NumberInput key={name} label={metricLabel(name, platform)} hasClear isIntegerOnly min={0} max={Number.MAX_SAFE_INTEGER} step={1} value={counts[name]} onChange={value => setCounts(v => ({ ...v, [name]: value }))} placeholder="Unknown" />)}</div>
      <TextInput label="Evidence source" value={source} onChange={value => setSource(value.slice(0, 4000))} placeholder="Creator dashboard, or a private capture reference" />
      <Select label="Measurement traffic coverage" value={traffic} onValueChange={v => setTraffic(v as Measurement["traffic"])} options={["organic", "paid", "mixed", "unknown"].map(value => ({ value, label: value }))} />
      <Button type="submit" label="Save reported results" variant="primary" isDisabled={pending || !item || !!changed}>{pending ? "Saving results…" : "Save reported results"}</Button>
    </fieldset>
    <p role={failed ? "alert" : "status"}>{message}</p>
  </form>;
}

export function ContentEditorialReview({ post, item, onSave }: { post: PostDetail; item?: LabItem; onSave: Save }) {
  const [notes, setNotes] = useState(""), [pending, setPending] = useState(false), [message, setMessage] = useState("");
  const record = item?.record, running = record?.pipeline.status === "running";
  async function send(command: LabWriteCommand, done: string) {
    setPending(true); setMessage("");
    try { await onSave(command); setMessage(done); if (command.action === "review_content") setNotes(""); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Review could not be saved. Refresh and retry."); }
    finally { setPending(false); }
  }
  const base = { post_id: post.id, expected_revision: item?.revision ?? null };
  return <section className="content-editorial-review" aria-label="Editorial review">
    <h2>{post.title}</h2><h3>Editorial review</h3>
    <p>{running ? "The agent is revising this package" : record?.pipeline.status === "queued" ? "Queued for revision" : record?.readiness.owner_review === "accepted" ? "Approved by you" : record?.readiness.owner_review === "changes_requested" ? "Changes requested" : "Awaiting your review"}</p>
    <div className="content-lab-actions"><Button label="Approve content" variant="primary" isDisabled={pending || running || !item || !post.images.length || !post.copy} onClick={() => void send({ action: "review_content", ...base, decision: "accepted", note: "" }, "Approved. Publish it manually with the AI-content label on.")}>Approve content</Button>
      <Button label="Archive" variant="secondary" isDisabled={pending || running || !item || record?.stage === "archived"} onClick={() => void send({ action: "archive", ...base }, "Archived. It leaves the queue.")}>Archive</Button></div>
    <TextArea containerClassName="content-lab-field" label="Changes to request" value={notes} maxLength={2000} onChange={value => setNotes(value)} placeholder="Say what to change; the agent revises it without you." />
    <Button label="Request changes" variant="secondary" isDisabled={pending || running || !item || !notes.trim()} onClick={() => void send({ action: "review_content", ...base, decision: "changes_requested", note: notes.trim() }, "Sent back. The pipeline revises it automatically and pushes you when it is back in Review.")}>Request changes</Button>
    <Collapsible className="content-lab-disclosure" trigger="Checks and source record" defaultIsOpen={false}><p>Facts: {record?.readiness.factual ?? "Not checked"} · Visuals: {record?.readiness.visual ?? "Not checked"} · Workflow: {record?.stage ?? "Not recorded"}</p>{record?.pipeline.runs.at(-1)?.reason && <p>Agent: {record.pipeline.runs.at(-1)!.reason}</p>}<p>{post.id}</p></Collapsible>
    <p role="status">{message}</p>
  </section>;
}

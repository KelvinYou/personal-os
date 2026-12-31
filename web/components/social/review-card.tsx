"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/surface";
import { Lightbox } from "@/components/ui/lightbox";
import { TextArea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/shared/select";
import { KIND_LABEL, REVIEW_ERROR, mediaUrl, type SocialPost } from "@/lib/social-lab";

/** One post waiting for the owner: look at every page, then pass it or send it back with a reason. */
export function ReviewCard({ post, kinds, accountName }: { post: SocialPost; kinds: string[]; accountName?: string }) {
  const router = useRouter();
  const [page, setPage] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [kind, setKind] = useState("");
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const media = post.media.map((file, i) => ({ src: mediaUrl(file, post.mark), alt: `${post.title} 第 ${i + 1} 张`, type: file.endsWith(".mp4") ? "video" as const : "image" as const }));

  async function send(verdict: "approved" | "rejected") {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/social/review", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ post: post.id, mark: post.mark, verdict, kind: verdict === "approved" ? "layout" : kind, said }) });
      if (response.ok) { router.refresh(); return; }
      const code = (await response.json().catch(() => null))?.error?.code ?? "";
      setMessage(REVIEW_ERROR[code] ?? "没有存到。确认 social-lab 可以运行后再试一次。");
    } catch { setMessage("没有存到：连不上本地服务。"); }
    finally { setBusy(false); }
  }

  return (
    <Card role="article" aria-label={post.title} padding={4} className="min-w-0 space-y-4">
      <div>
        <h3 className="font-semibold leading-snug">{post.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{accountName && `${accountName} · `}{post.date}{post.status && ` · ${post.status}`}</p>
        {post.last_review?.verdict === "rejected" && <p className="mt-2 text-sm">上次退回（{KIND_LABEL[post.last_review.kind] ?? post.last_review.kind}）：{post.last_review.said}</p>}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="全部页面">
        {post.media.map((file, i) => (
          <button key={file} type="button" onClick={() => setPage(i)} aria-label={`放大第 ${i + 1} 张`}
            className="h-44 w-[132px] shrink-0 cursor-zoom-in overflow-hidden rounded-md border bg-muted p-0">
            {file.endsWith(".mp4")
              ? <span className="text-sm text-muted-foreground">播放视频</span>
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={mediaUrl(file, post.mark, 320)} alt="" loading="lazy" className="h-full w-full object-cover" />}
          </button>
        ))}
      </div>
      {rejecting && (
        <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <Select label="哪里不对" value={kind} onValueChange={setKind} options={kinds.map(value => ({ value, label: KIND_LABEL[value] ?? value }))} placeholder="选一项" />
          <TextArea label="原因" value={said} onChange={value => setSaid(value)} rows={2} htmlMaxLength={1000} placeholder="照你平时的说法写，agent 会照着改" />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {rejecting ? <>
          <Button variant="destructive" disabled={busy || !kind || !said.trim()} onClick={() => send("rejected")}>确认退回</Button>
          <Button variant="ghost" disabled={busy} onClick={() => setRejecting(false)}>取消</Button>
        </> : <>
          <Button variant="default" disabled={busy} onClick={() => send("approved")}>通过</Button>
          <Button disabled={busy} onClick={() => setRejecting(true)}>退回</Button>
        </>}
        <p role="status" className="text-sm text-critical">{message}</p>
      </div>
      <Lightbox isOpen={page !== null} onOpenChange={open => { if (!open) setPage(null); }} media={media} index={page ?? 0} onIndexChange={setPage} hasZoom />
    </Card>
  );
}

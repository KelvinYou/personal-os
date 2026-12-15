"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Copy, ImageIcon, Maximize2, RefreshCw, X } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { Heading } from "@astryxdesign/core/Heading";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { DataState } from "@/components/shared/data-state";
import type { PostCollection, PostDetail, PostSummary } from "@/lib/office-posts-contract";
import { PostLightbox } from "./post-lightbox";

export function usePostCollection(enabled: boolean) {
  const [collection, setCollection] = useState<PostCollection>({ posts: [], partial: false });
  const [loading, setLoading] = useState(false), [error, setError] = useState(false), [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setLoading(true); setError(false);
    fetch("/api/office/posts", { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]) }).then(async response => {
      if (!response.ok) throw new Error();
      const value: PostCollection = await response.json();
      if (!controller.signal.aborted) setCollection(value);
    }).catch(() => { if (!controller.signal.aborted) setError(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [enabled, revision]);
  return { collection: enabled ? collection : { posts: [], partial: false }, loading, error, retry: () => setRevision(value => value + 1) };
}

/** Folder dates are YYYY-MM-DD from the folder name: a working date, never a publication claim. */
function folderDate(date: string) {
  const value = new Date(`${date}T00:00:00`);
  return Number.isNaN(value.getTime()) ? date : value.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
const images = (count: number) => `${count} ${count === 1 ? "image" : "images"}`;

function PostCover({ url }: { url: string | null }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  return url && !failed
    ? <img className="office-post-cover" src={url} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    : <span className="office-post-cover office-post-cover-empty"><ImageIcon size={20} aria-hidden="true" />{url ? "Cover unavailable" : "No cover yet"}</span>;
}

function SkeletonGrid() {
  return <Grid columns={{ minWidth: 200, repeat: "fill" }} gap={5} aria-hidden="true">
    {[0, 1, 2, 3].map(key => <VStack key={key} gap={2}><span className="office-post-cover"><Skeleton /></span><Skeleton height={16} width="80%" /><Skeleton height={12} width="45%" /></VStack>)}
  </Grid>;
}

function partialDescription(collection: PostCollection) {
  const skipped = collection.skipped ?? [];
  if (!skipped.length) return "Only the newest posts are shown because the collection read limit was reached.";
  return <>{skipped.length === 1 ? "This folder" : `These ${skipped.length} folders`} could not be read: <strong>{skipped.join(", ")}</strong>. Each post folder needs a readable <code>post.md</code>.</>;
}

export function PostsLibrary({ open, onClose, collection, loading, error, onRetry, inline = false, syncUrl = false, cardNote, detailActions }: {
  open: boolean; onClose: () => void; collection: PostCollection; loading: boolean; error: boolean; onRetry: () => void;
  /** Render as page content (the /posts route) instead of a modal dialog. */
  inline?: boolean;
  /** Keep the open post in `?post=` so reload, share and the browser Back button work. */
  syncUrl?: boolean;
  cardNote?: (post: PostSummary) => ReactNode;
  detailActions?: (post: PostDetail) => ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<string | null>(null), [post, setPost] = useState<PostDetail | null>(null);
  const [detailError, setDetailError] = useState(false), [revision, setRevision] = useState(0);
  const [index, setIndex] = useState(0), [enlarged, setEnlarged] = useState(false), [imageError, setImageError] = useState(false);
  const [copyState, setCopyState] = useState("");
  const imageRegion = useRef<HTMLDivElement>(null);
  const lastOpened = useRef<string | null>(null);

  // URL is the source of truth on /posts; elsewhere state stays local.
  useEffect(() => {
    if (!syncUrl) return;
    const read = () => setSelected(new URLSearchParams(window.location.search).get("post"));
    read(); window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [syncUrl]);
  const openPost = useCallback((id: string) => {
    lastOpened.current = id;
    if (syncUrl) { const url = new URL(window.location.href); url.searchParams.set("post", id); window.history.pushState({ postsReader: true }, "", url); }
    setSelected(id);
  }, [syncUrl]);
  function returnToList() {
    if (syncUrl) {
      if (window.history.state?.postsReader) window.history.back();
      else { const url = new URL(window.location.href); url.searchParams.delete("post"); window.history.replaceState(null, "", url); }
    }
    setSelected(null); setPost(null); setEnlarged(false); setCopyState("");
  }
  // Return focus to the card that was opened, so keyboard users keep their place in the grid.
  useEffect(() => {
    if (selected || !lastOpened.current) return;
    const id = lastOpened.current;
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-post-card="${CSS.escape(id)}"]`)?.focus({ preventScroll: false }));
  }, [selected]);

  function changeImage(next: number) { setIndex(next); imageRegion.current?.focus({ preventScroll: true }); }
  useEffect(() => {
    if (!open || inline) return;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    dialog.current?.showModal(); document.body.style.overflow = "hidden";
    return () => { dialog.current?.close(); document.body.style.overflow = overflow; active?.focus({ preventScroll: true }); };
  }, [open, inline]);
  useEffect(() => {
    if (!open || !selected) return;
    const controller = new AbortController();
    setPost(null); setDetailError(false); setIndex(0); setEnlarged(false); setCopyState("");
    fetch(`/api/office/posts?id=${encodeURIComponent(selected)}`, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]) }).then(async response => {
      if (!response.ok) throw new Error();
      const value = await response.json();
      if (!controller.signal.aborted) setPost(value.post);
    }).catch(() => { if (!controller.signal.aborted) setDetailError(true); });
    // Move focus to the new view's heading (announces the post) without a focus ring on the back button.
    document.getElementById("office-posts-title")?.focus({ preventScroll: true });
    if (inline && root.current && root.current.getBoundingClientRect().top < 0) root.current.scrollIntoView({ block: "start" });
    return () => controller.abort();
  }, [open, selected, revision, inline]);
  useEffect(() => { setImageError(false); }, [selected, index, revision]);
  async function copy() {
    if (!post?.copy) return;
    try { await navigator.clipboard.writeText(post.copy); setCopyState("Copied publication copy."); }
    catch { setCopyState("Clipboard unavailable. Select and copy the text below."); }
  }
  const keys = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") { if (inline && enlarged) setEnlarged(false); event.stopPropagation(); return; }
    if (!post?.images.length || event.target instanceof HTMLElement && event.target.closest("summary,pre,input,textarea,select,[contenteditable]")) return;
    if (event.key === "ArrowRight") { event.preventDefault(); setIndex(value => Math.min(post.images.length - 1, value + 1)); }
    if (event.key === "ArrowLeft") { event.preventDefault(); setIndex(value => Math.max(0, value - 1)); }
  };

  const count = collection.posts.length;
  const firstLoad = loading && !count && !error;
  const list = <>
    {error && <DataState state="error" title="Posts unavailable" description="The private post collection could not be read. Any cards below may be out of date." action={<Button label="Retry posts" onClick={onRetry} />} />}
    {firstLoad ? <><Text type="supporting" role="status">Loading posts…</Text><SkeletonGrid /></>
      : !error && !collection.partial && !count ? <DataState state="empty" title="No posts yet" description={<>Add a folder to <code>data/posts/</code> named like <code>my-post-2026-01-31</code>, with a <code>post.md</code> and numbered images in <code>images/</code>.</>} />
      : <Grid columns={{ minWidth: 200, repeat: "fill" }} gap={5} className="office-posts-grid" aria-busy={loading || undefined}>
        {collection.posts.map(item => <button type="button" key={item.id} data-post-card={item.id} onClick={() => openPost(item.id)} className="office-post-card">
          <PostCover url={item.cover} />
          <VStack gap={1} padding={3}>
            <Text weight="medium" className="office-post-card-title">{item.title}</Text>
            <HStack justify="between" gap={2} wrap="wrap"><Text type="supporting" color="secondary">{folderDate(item.date)}</Text><Text type="supporting" color="secondary" className="num">{images(item.imageCount)}</Text></HStack>
            {cardNote && <Text type="supporting" className="office-post-card-note">{cardNote(item)}</Text>}
          </VStack>
        </button>)}
      </Grid>}
    {collection.partial && <DataState state="partial" title="Some posts are unavailable" description={partialDescription(collection)} />}
  </>;

  const detail = detailError
    ? <DataState state="error" title="Post unavailable" description="This post may have moved, or one of its files can't be read. Retry, or go back to all posts." action={<Button label="Retry post" onClick={() => setRevision(value => value + 1)} />} />
    : !post ? <><Text type="supporting" role="status">Loading images and publication copy…</Text><span className="office-post-detail-skeleton" aria-hidden="true"><Skeleton /><Skeleton /></span></>
    : <>
      {detailActions?.(post)}
      <section className="office-post-detail" aria-label="Post">
        <VStack as="section" gap={3} className="office-post-carousel" aria-label="Post images">
          {post.images.length ? <>
            <div ref={imageRegion} className="office-post-stage" tabIndex={0} role="region" aria-label="Current image, use left and right arrow keys to browse">
              {imageError
                ? <DataState state="error" title="Image unavailable" description="Reload this post, or continue to another image." action={<Button label="Reload post" onClick={() => setRevision(value => value + 1)} />} />
                : <img key={`${selected}-${index}-${revision}`} src={post.images[index]?.url} alt={`${post.title} — image ${index + 1}`} onError={() => setImageError(true)} onClick={() => setEnlarged(true)} />}
            </div>
            <HStack justify="between" align="center" gap={2} wrap="wrap">
              <HStack align="center" gap={2}>
                <IconButton label="Previous image" icon={<ChevronLeft size={18} />} isDisabled={index === 0} onClick={() => changeImage(index - 1)} />
                <Text className="num office-post-position" aria-live="polite">Image {index + 1} of {post.images.length}</Text>
                <IconButton label="Next image" icon={<ChevronRight size={18} />} isDisabled={index >= post.images.length - 1} onClick={() => changeImage(index + 1)} />
              </HStack>
              <Button label="Enlarge image" variant="ghost" icon={<Maximize2 size={16} />} onClick={() => setEnlarged(true)} />
            </HStack>
            {post.images.length > 1 && <ol className="office-post-strip" aria-label="All images">
              {post.images.map((image, position) => <li key={image.name}>
                <button type="button" className="office-post-thumb" aria-label={`Show image ${position + 1}`} aria-current={position === index || undefined} onClick={() => changeImage(position)}>
                  <img src={image.url} alt="" loading="lazy" decoding="async" />
                </button>
              </li>)}
            </ol>}
          </> : <DataState state="empty" title="No final images" description="Add numbered images such as 01-cover.png to this post's images/ folder." />}
        </VStack>
        <VStack as="section" gap={3} className="office-post-copy" aria-label="Publication copy">
          <HStack justify="between" align="center" gap={2} wrap="wrap">
            <Heading level={3}>Publication copy</Heading>
            <Button label="Copy text" variant={post.copy ? "primary" : "secondary"} icon={<Copy size={16} />} isDisabled={!post.copy} onClick={copy} />
          </HStack>
          <Text type="supporting" color="secondary" role="status" aria-live="polite">{copyState}</Text>
          {post.copy ? <pre tabIndex={0}>{post.copy}</pre> : <Text color="secondary">No publication copy yet. Add a <code>publish.txt</code> to this post&apos;s folder.</Text>}
        </VStack>
      </section>
    </>;

  const content = <>
    <header className="office-posts-header">
      {selected
        ? <VStack gap={2} className="office-posts-heading">
          <Button label="All posts" variant="ghost" size="sm" icon={<ArrowLeft size={16} />} onClick={returnToList} className="office-posts-back" />
          <Heading level={2} id="office-posts-title" tabIndex={-1}>{post?.title ?? "Opening post…"}</Heading>
          {post && <Text type="supporting" color="secondary"><span className="num">Folder date {folderDate(post.date)}, {images(post.imageCount)}</span></Text>}
        </VStack>
        : <VStack gap={1} className="office-posts-heading">
          <HStack align="center" gap={2}><Heading level={2} id="office-posts-title">Posts</Heading>{count > 0 && <Badge variant="neutral" label={String(count)} />}</HStack>
          <Text type="supporting" color="secondary">Final carousels and publication copy, newest first.</Text>
        </VStack>}
      <HStack gap={1} align="center">
        {!selected && <IconButton label="Refresh posts" variant="ghost" icon={<RefreshCw size={18} />} isLoading={loading} onClick={onRetry} />}
        {!inline && <IconButton label="Close posts" variant="ghost" icon={<X size={18} />} onClick={onClose} />}
      </HStack>
    </header>
    <VStack gap={5} className="office-posts-body">{selected ? detail : list}</VStack>
  </>;
  const viewer = open && enlarged && post?.images.length ? <PostLightbox title={post.title} images={post.images} index={index} onIndex={setIndex} onClose={() => setEnlarged(false)} /> : null;
  if (inline) return <><section ref={root} className="office-posts-dialog office-posts-inline" aria-labelledby="office-posts-title" onKeyDown={keys}>{content}</section>{viewer}</>;
  return <><dialog ref={node => { dialog.current = node; root.current = node; }} className="office-posts-dialog" aria-labelledby="office-posts-title"
    onCancel={event => { event.preventDefault(); if (enlarged) setEnlarged(false); else onClose(); }} onKeyDown={keys}>{content}
  </dialog>{viewer}</>;
}

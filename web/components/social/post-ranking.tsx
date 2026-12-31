"use client";

import { ArrowDown, ArrowDownUp, ArrowUp, ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@/components/ui/table";
import { mediaUrl, type PostMetrics, type SocialPost } from "@/lib/social-lab";
import { pct } from "@/lib/utils";
import styles from "./post-ranking.module.css";

const METRICS = [
  { id: "impressions", label: "曝光", group: "reach" },
  { id: "views", label: "浏览", group: "reach" },
  { id: "likes", label: "点赞", group: "engagement" },
  { id: "saves", label: "收藏", group: "engagement" },
  { id: "comments", label: "评论", group: "engagement" },
  { id: "save_rate", label: "收藏率", group: "rate" },
  { id: "ctr", label: "点击率", group: "rate" },
  { id: "ctr_peers", label: "同类点击率", group: "rate" },
] as const satisfies readonly { id: Exclude<keyof PostMetrics, "at">; label: string; group: string }[];

type Metric = typeof METRICS[number]["id"];
type Sort = { metric: Metric; direction: "ascending" | "descending" };

type RankedPost = Pick<SocialPost, "id" | "title" | "cover" | "mark" | "published_at" | "date"> & { day: PostMetrics };
const PREVIEW_COUNT = 5;

export function PostRanking({ posts }: { posts: RankedPost[] }) {
  const [sort, setSort] = useState<Sort>({ metric: "views", direction: "descending" });
  const [expanded, setExpanded] = useState(false);
  const tableId = useId();
  if (!posts.length) return <p className="p-5 text-sm text-muted-foreground">还没有发布后 24 小时的读数。</p>;

  const ranked = [...posts].sort((a, b) => {
    const first = a.day[sort.metric];
    const second = b.day[sort.metric];
    if (first === second) return 0;
    if (first == null) return 1;
    if (second == null) return -1;
    return sort.direction === "ascending" ? first - second : second - first;
  });
  const maxima = Object.fromEntries(METRICS.map(({ id }) => [
    id, posts.reduce((max, post) => Math.max(max, post.day[id] ?? 0), 0),
  ]));
  const ctrMax = Math.max(maxima.ctr, maxima.ctr_peers);
  const visiblePosts = expanded ? ranked : ranked.slice(0, PREVIEW_COUNT);

  return (
    <div className={styles.comparison}>
      <div className={styles.guide}>
        <div>
          <strong className="text-foreground">{visiblePosts.length < posts.length ? `显示 ${visiblePosts.length} / ${posts.length} 篇` : `${posts.length} 篇`}</strong>
          <p className="mt-1">点指标排序，再点一次反转。点击率与同类点击率共用刻度。</p>
          <span className="sr-only" role="status">
            按{METRICS.find(({ id }) => id === sort.metric)?.label}{sort.direction === "ascending" ? "升序" : "降序"}排列
          </span>
        </div>
        {posts.length > PREVIEW_COUNT && <Button variant="ghost" aria-expanded={expanded} aria-controls={tableId}
          onClick={() => setExpanded(value => !value)} className={styles.expandButton}>
          {expanded ? "收起排行" : "查看完整排行"}<ChevronDown size={15} aria-hidden="true" />
        </Button>}
      </div>
      <Table id={tableId} aria-label="24 小时帖子表现对比" role="table" className={styles.table}>
        <TableHeader role="rowgroup" className={styles.columnHeadings}>
          <TableRow role="row">
            <TableHeaderCell scope="col" role="columnheader">帖子</TableHeaderCell>
            {METRICS.map(({ id, label }) => {
              const direction = sort.metric === id ? sort.direction : undefined;
              const Icon = direction === "ascending" ? ArrowUp : direction === "descending" ? ArrowDown : ArrowDownUp;
              return (
                <TableHeaderCell key={id} scope="col" role="columnheader" aria-sort={direction}>
                  <Button variant="ghost" className={styles.sortButton} onClick={() => setSort(current => ({
                    metric: id,
                    direction: current.metric === id && current.direction === "descending" ? "ascending" : "descending",
                  }))}>
                    <span>{label}</span><Icon size={12} aria-hidden="true" className="shrink-0" />
                  </Button>
                </TableHeaderCell>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody role="rowgroup">
          {visiblePosts.map(post => (
            <TableRow key={post.id} role="row">
              <TableHeaderCell scope="row" role="rowheader" className={styles.identity}>
                <a href={`#post-${post.id}`} className={styles.postLink}>
                  {post.cover
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={mediaUrl(post.cover, post.mark, 160)} alt="" loading="lazy" className={styles.cover} />
                    : <span className={styles.cover} aria-hidden="true" />}
                  <span>
                    <span className={styles.postTitle}>{post.title}</span>
                    <span className="num mt-1 block text-xs text-muted-foreground">{post.published_at ?? post.date}</span>
                  </span>
                </a>
              </TableHeaderCell>
              {METRICS.map(({ id, label, group }) => {
                const value = post.day[id];
                const max = id === "ctr" || id === "ctr_peers" ? ctrMax : maxima[id];
                return (
                  <TableCell key={id} role="cell" className={styles.metric} data-group={group}>
                    <span aria-hidden="true" className={styles.mobileLabel}>{label}</span>
                    <span className="num font-semibold">
                      {value == null ? <span className="text-muted-foreground" aria-label="无读数">—</span>
                        : group === "rate" ? pct(value) : value.toLocaleString("en")}
                    </span>
                    {value != null && <span aria-hidden="true" className={styles.track}>
                      <span style={{ width: `${max > 0 ? 100 * value / max : 0}%` }} />
                    </span>}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

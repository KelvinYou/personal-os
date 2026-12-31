import { DashboardHeader, DashboardPage } from "@/components/shared/dashboard-page";
import Link from "next/link";
import type { Metadata } from "next";
import { Badge, type BadgeVariant } from "@/components/ui/surface";
import { Collapsible } from "@/components/ui/disclosure";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@/components/ui/table";
import { ArrowDown, ArrowUpRight, BarChart3, Users } from "lucide-react";
import { DataState } from "@/components/shared/data-state";
import { SectionCard } from "@/components/shared/section-card";
import { PostRanking } from "@/components/social/post-ranking";
import { ReviewCard } from "@/components/social/review-card";
import { SocialTrends } from "@/components/social/social-trends";
import { ButtonLink } from "@/components/ui/button";
import { STATE_LABEL, followerChange, followerComparison, inState, mediaUrl, type PostState, type SocialAccount, type SocialPost, type SocialReport } from "@/lib/social-lab";
import { loadSocialReport } from "@/lib/social-lab-server";
import { socialTimeline } from "@/lib/social-timeline";
import { cn, pct } from "@/lib/utils";
import styles from "./social.module.css";

export const metadata: Metadata = { title: "Social accounts" };
export const dynamic = "force-dynamic";

const VARIANT: Record<PostState, BadgeVariant> = { review: "warning", changes: "error", approved: "info", idea: "neutral", published: "success", shelved: "neutral" };
const count = (value: number | null | undefined) => value == null ? "–" : value.toLocaleString("en");
const signedCount = (value: number) => `${value > 0 ? "+" : ""}${count(value)}`;
const rate = (value: number | null | undefined) => value == null ? "–" : pct(value);

function accountHref(id: string) {
  return `/social?account=${encodeURIComponent(id)}`;
}

const QUEUE = [
  { id: "review", label: "待审", color: "var(--color-icon-orange)" },
  { id: "approved", label: "待发布", color: "var(--color-icon-teal)" },
  { id: "changes", label: "已退回", color: "var(--color-icon-purple)" },
  { id: "errata", label: "勘误", color: "var(--color-icon-red)" },
  { id: "due", label: "待读数据", color: "var(--color-icon-blue)" },
  { id: "comments", label: "待处理留言", color: "var(--color-icon-yellow)" },
] as const;

function queueFor(account: SocialAccount) {
  return {
    review: inState(account, "review"),
    approved: inState(account, "approved"),
    changes: inState(account, "changes"),
    errata: account.errata,
    due: account.due,
    comments: account.comments?.open ?? [],
  };
}

type AccountQueue = { account: SocialAccount; items: ReturnType<typeof queueFor> };
const queueSize = ({ items }: AccountQueue) => QUEUE.reduce((sum, { id }) => sum + items[id].length, 0);

function AccountNav({ rows, selected }: { rows: AccountQueue[]; selected?: string }) {
  const options = [
    { id: "all", name: "全部账号", total: rows.reduce((sum, row) => sum + queueSize(row), 0) },
    ...rows.map(row => ({ id: row.account.id, name: row.account.nickname, total: queueSize(row) })),
  ];
  return (
    <nav aria-label="账号" className="flex flex-wrap gap-2 border-b pb-4">
      {options.map(({ id, name, total }) => {
        const active = id === (selected ?? "all");
        return <Link key={id} href={accountHref(id)} aria-label={name} aria-description={`${total} 项待处理`} aria-current={active ? "page" : undefined}
          className={cn("inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium no-underline hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2", active ? "border-action bg-card text-foreground" : "border-transparent text-muted-foreground")}>
          {name}<span className="num rounded bg-muted px-1.5 py-0.5 text-xs" aria-hidden="true">{total}</span>
        </Link>;
      })}
    </nav>
  );
}

function AccountLink({ account }: { account: SocialAccount }) {
  return <Link href={accountHref(account.id)} className="inline-flex items-center gap-2 font-semibold underline-offset-4 hover:underline">
    {account.nickname}<ArrowUpRight size={15} aria-hidden="true" className="shrink-0 text-muted-foreground" />
  </Link>;
}

function FollowerReading({ account, label }: { account: SocialAccount; label?: boolean }) {
  const followers = followerChange(account);
  return <>
    {label && <span className="mr-1.5 text-xs text-muted-foreground">粉丝</span>}
    <span className="font-semibold">{count(followers?.count)}</span>
    {followers?.delta != null && <span className="block text-xs text-muted-foreground">较 {followers.since} {signedCount(followers.delta)}</span>}
  </>;
}

function QueueOverview({ rows, all }: { rows: AccountQueue[]; all: boolean }) {
  const totals = QUEUE.map(kind => ({ ...kind, total: rows.reduce((sum, row) => sum + row.items[kind.id].length, 0) }));
  return (
    <SectionCard title={all ? "各账号待处理分布" : "待处理概况"} className={styles.queueOverview} flush action={
      <div className="flex gap-3 text-sm">
        <a href="#social-trends">趋势图</a>
        {all && <a href="#follower-growth">粉丝净增</a>}
      </div>
    }>
      <nav aria-label="按状态查看" className={styles.queueStrip}>
        {totals.map(({ id, label, color, total }) => {
          const content = <><span className="text-sm">{label}</span><span className="num text-2xl font-semibold" style={{ color: total ? color : undefined }}>{total}</span></>;
          return total
            ? <a key={id} href={`#queue-${id}`} className={styles.queueTile}>{content}<ArrowDown size={14} aria-hidden="true" className={styles.queueArrow} /></a>
            : <span key={id} className={cn(styles.queueTile, "text-muted-foreground")}>{content}</span>;
        })}
      </nav>
      {all && <>
        <div className={styles.accountMatrix}>
          <Table aria-label="账号待办和粉丝" verticalAlign="middle">
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">账号</TableHeaderCell>
                {QUEUE.map(({ id, label }) => <TableHeaderCell key={id} scope="col" className={styles.matrixHeading}>{label}</TableHeaderCell>)}
                <TableHeaderCell scope="col" className="text-right">粉丝</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ account, items }) => (
                <TableRow key={account.id}>
                  <TableHeaderCell scope="row"><AccountLink account={account} /></TableHeaderCell>
                  {QUEUE.map(({ id, color }) => {
                    const total = items[id].length;
                    return <TableCell key={id} className="text-center">
                      <span className={cn("num", total ? styles.matrixCount : "text-muted-foreground")} style={total ? { color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` } : undefined}>{total}</span>
                    </TableCell>;
                  })}
                  <TableCell className="num text-right whitespace-nowrap"><FollowerReading account={account} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <ul aria-label="账号待办和粉丝" className={styles.compactAccounts}>
          {rows.map(row => (
            <li key={row.account.id} className={styles.compactAccount}>
              <AccountLink account={row.account} />
              <div className="num text-right"><FollowerReading account={row.account} label /></div>
              <p className={styles.compactQueue}>
                {queueSize(row) ? QUEUE.filter(({ id }) => row.items[id].length > 0).map(({ id, label, color }) =>
                  <span key={id}>{label} <strong className="num" style={{ color }}>{row.items[id].length}</strong></span>,
                ) : <span>无待办</span>}
              </p>
            </li>
          ))}
        </ul>
      </>}
    </SectionCard>
  );
}

function FollowerGrowth({ accounts }: { accounts: SocialAccount[] }) {
  const comparison = followerComparison(accounts);
  if (!comparison) return <SectionCard id="follower-growth" title="粉丝净增" icon={Users}>
    <p className="text-sm text-muted-foreground">最新读数还缺少可配对的历史日期。</p>
  </SectionCard>;

  const { baseline, end, changes } = comparison;
  const values = changes.map(value => value ?? 0);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const position = (value: number) => (value - min) / (max - min || 1) * 100;
  const zero = position(0);
  return <SectionCard id="follower-growth" title="粉丝净增" icon={Users} description={`${baseline} 至 ${end} · 各账号按相同日期比较`}>
    <ul aria-label="各账号粉丝净增" className={styles.growthChart}>
      {accounts.map((account, index) => {
        const change = changes[index];
        return <li key={account.id} className={styles.growthRow}>
          <AccountLink account={account} />
          <span aria-hidden="true" className={styles.growthTrack}>
            <span className={styles.growthZero} style={{ left: `${zero}%` }} />
            {change != null && <span className={styles.growthBar} data-negative={change < 0}
              style={{ left: `${Math.min(zero, position(change))}%`, width: `${Math.abs(position(change) - zero)}%` }} />}
          </span>
          <span className={cn("num text-right", change == null ? "text-muted-foreground" : "font-semibold")}>
            {change == null ? "缺少读数" : signedCount(change)}
          </span>
        </li>;
      })}
    </ul>
  </SectionCard>;
}

function Results({ post }: { post: SocialPost }) {
  const m = post.day ?? post.latest;
  if (!m) return <><TableCell className="text-muted-foreground" colSpan={5}>{post.state === "published" ? "还没有数据" : ""}</TableCell></>;
  return <>
    <TableCell className="whitespace-nowrap text-muted-foreground">{post.day ? "24 小时" : m.at.slice(5)}</TableCell>
    <TableCell className="num text-right">{count(m.views)}</TableCell>
    <TableCell className="num text-right">{count(m.saves)}<span className="text-muted-foreground"> ({rate(m.save_rate)})</span></TableCell>
    <TableCell className="num text-right">{count(m.comments)}</TableCell>
    <TableCell className="num text-right">{rate(m.ctr)}{m.ctr_peers != null && <span className="text-muted-foreground"> / {rate(m.ctr_peers)}</span>}</TableCell>
  </>;
}

function Posts({ posts }: { posts: SocialPost[] }) {
  return (
    <Table aria-label="帖子和数据" verticalAlign="middle">
      <TableHeader>
        <TableRow isHeaderRow>
          <TableHeaderCell scope="col">帖子</TableHeaderCell>
          <TableHeaderCell scope="col">状态</TableHeaderCell>
          <TableHeaderCell scope="col">读数时间</TableHeaderCell>
          <TableHeaderCell scope="col" className="text-right">浏览</TableHeaderCell>
          <TableHeaderCell scope="col" className="text-right">收藏</TableHeaderCell>
          <TableHeaderCell scope="col" className="text-right">评论</TableHeaderCell>
          <TableHeaderCell scope="col" className="text-right">点击率 / 同类</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {posts.map(post => (
          <TableRow key={post.id} id={`post-${post.id}`} className={styles.postRow}>
            <TableCell>
              <div className="flex min-w-[15rem] items-center gap-3">
                {post.cover
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={mediaUrl(post.cover, post.mark, 120)} alt="" loading="lazy" className="h-16 w-12 shrink-0 rounded-sm object-cover" />
                  : <span className="h-16 w-12 shrink-0 rounded-sm bg-muted" aria-hidden="true" />}
                <div className="min-w-0"><p>{post.title}</p><p className="num mt-1 text-xs text-muted-foreground">{post.published_at ?? post.date}{post.video && " · 视频"}</p></div>
              </div>
            </TableCell>
            <TableCell><Badge variant={VARIANT[post.state]} label={STATE_LABEL[post.state]} /></TableCell>
            <Results post={post} />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Todo({ rows, kinds, all }: { rows: AccountQueue[]; kinds: string[]; all: boolean }) {
  const reviews = rows.flatMap(({ account, items }) => items.review.map(post => ({ account, post })));
  const groups = [
    { id: "approved", lines: rows.flatMap(({ account, items }) => items.approved.map(post => ({ account, key: post.id, title: post.title }))) },
    { id: "changes", lines: rows.flatMap(({ account, items }) => items.changes.map(post => ({ account, key: post.id, title: post.title, detail: post.last_review?.said }))) },
    { id: "errata", lines: rows.flatMap(({ account, items }) => items.errata.map((e, i) => ({ account, key: i, title: `${e.post_dir} 第 ${e.page} 页`, detail: `${e.wrong} → ${e.right}` }))) },
    { id: "due", lines: rows.flatMap(({ account, items }) => items.due.map(d => ({ account, key: `${d.post}-${d.window}`, title: d.post, detail: `${d.window} 数据 · 截至 ${d.until}` }))) },
  ];
  const comments = rows.filter(({ items }) => items.comments.length);
  return (
    <section aria-labelledby="todo" className="space-y-6">
      <h2 id="todo" className="text-lg font-semibold tracking-tight">待处理</h2>
      {!rows.some(queueSize) && <p className="text-sm text-muted-foreground">目前没有待处理事项。</p>}
      {reviews.length > 0 && <div id="queue-review" className="scroll-mt-20 space-y-3">
        <h3 className="text-sm font-semibold">待审（{reviews.length}）</h3>
        {reviews.map(({ account, post }) => <ReviewCard key={`${account.id}-${post.id}-${post.mark}`} post={post} kinds={kinds} accountName={all ? account.nickname : undefined} />)}
      </div>}
      {groups.map(({ id, lines }) => lines.length > 0 && (
        <div key={id} id={`queue-${id}`} className="scroll-mt-20">
          <h3 className="mb-2 text-sm font-semibold">{QUEUE.find(kind => kind.id === id)?.label}（{lines.length}）</h3>
          {id === "approved" && <p className="mb-2 text-sm text-muted-foreground">要发就在 social-lab 的对话里说「发」。</p>}
          {id === "due" && <p className="mb-2 text-sm text-muted-foreground">定时任务会自动读取数据。</p>}
          <ul className="divide-y rounded-lg border bg-card px-4">
            {lines.map(line => <li key={`${line.account.id}-${line.key}`} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="font-medium">{line.title}</p>
                {"detail" in line && line.detail && <p className="mt-1 text-muted-foreground">{line.detail}</p>}
              </div>
              {all && <Link href={accountHref(line.account.id)} className="text-xs text-muted-foreground underline-offset-4 hover:underline">{line.account.nickname}</Link>}
            </li>)}
          </ul>
        </div>
      ))}
      {comments.length > 0 && <div id="queue-comments" className="scroll-mt-20 space-y-4">
        {comments.map(({ account }) => <Comments key={account.id} comments={account.comments!} accountName={all ? account.nickname : undefined} />)}
      </div>}
    </section>
  );
}

function Comments({ comments, accountName }: { comments: NonNullable<SocialAccount["comments"]>; accountName?: string }) {
  const [first, rest] = [comments.open.slice(0, 5), comments.open.slice(5)];
  const list = (rows: typeof first) => <ul className="attention-list">{rows.map(c => (
    <li key={c.id} className="attention-item"><div className="min-w-0 flex-1">
      <p className="[overflow-wrap:anywhere]"><strong className="font-medium">{c.author}</strong>：{c.text || "（只有图片）"}{c.text && c.pictures > 0 && ` （附 ${c.pictures} 张图）`}</p>
      <p className="num mt-1 text-xs text-muted-foreground">{c.at} · {c.note}</p>
    </div></li>))}</ul>;
  return (
    <SectionCard title={`${accountName ? `${accountName} · ` : ""}没回也没赞的留言（${comments.open.length}）`} description={comments.scanned_at ? `留言抓取于 ${comments.scanned_at}，之后的新留言不在这里。` : undefined}>
      {first.length ? list(first) : <p className="text-sm text-muted-foreground">{comments.scanned_at ? "都处理过了。" : "还没有抓过留言。"}</p>}
      {rest.length > 0 && <Collapsible defaultIsOpen={false} className="mt-3" trigger={<span className="text-sm text-muted-foreground">再看 {rest.length} 则</span>}>{list(rest)}</Collapsible>}
    </SectionCard>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{ account?: string | string[] }> }) {
  const wanted = (await searchParams).account;
  let report: SocialReport | null = null;
  try { report = await loadSocialReport(); } catch {}
  const account = report?.accounts.find(a => a.id === wanted);
  const rows = report?.accounts.map(account => ({ account, items: queueFor(account) })) ?? [];
  const visible = account ? rows.filter(row => row.account.id === account.id) : rows;
  const todo = report && <Todo rows={visible} kinds={report.review_kinds} all={!account} />;
  return (
    <DashboardPage className="max-w-6xl space-y-7 md:space-y-9">
      <DashboardHeader title="Social accounts" description="审稿、查看待处理留言和小红书账号表现。审稿结果记录在 social-lab。" />
      {!report || !rows.length ? (
        <DataState state="error" headingLevel={2} title="读不到 social-lab"
          description={<>确认 <code>../social-lab</code> 存在，然后在那里跑 <code>.venv/bin/python3 scripts/accounts_report.py read</code> 看错误。</>}
          action={<ButtonLink href="/social">再试一次</ButtonLink>} />
      ) : <>
        <AccountNav rows={rows} selected={account?.id} />
        <QueueOverview rows={visible} all={!account} />
        {account && todo}
        <SocialTrends key={account?.id ?? "all"} timeline={socialTimeline(visible.map(row => row.account), report.generated_at)} />
        {!account && <>
          <FollowerGrowth accounts={report.accounts} />
          {todo}
        </>}
        {account?.stats && <SectionCard title="发布后 24 小时排行" icon={BarChart3} flush>
          <PostRanking key={account.id} posts={account.posts.flatMap(({ id, title, cover, mark, state, day, date, published_at }) =>
            state === "published" && day ? [{ id, title, cover, mark, day, date, published_at }] : [])} />
        </SectionCard>}
        {account && <>
          {!account.stats && <DataState state="partial" headingLevel={2} statusLabel="未接入数据" title={`${account.nickname} 还没有自动读数据`}
            description={<>帖子和审稿可以用。要读粉丝和浏览，先在 social-lab 的 <code>config/social.yaml</code> 加上这个账号。</>} />}
          <SectionCard title={`帖子（${account.posts.length}）`} description="有 24 小时读数的先用 24 小时，方便比较；没有的用最近一次读数，并标出日期。" flush>
            {account.posts.length ? <Posts posts={account.posts} /> : <p className="p-5 text-sm text-muted-foreground">还没有帖子。</p>}
          </SectionCard>
          {account.comments && !account.comments.open.length && <Comments comments={account.comments} />}
        </>}
      </>}
    </DashboardPage>
  );
}

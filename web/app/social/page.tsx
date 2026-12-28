import Link from "next/link";
import type { Metadata } from "next";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { DataState } from "@/components/shared/data-state";
import { SectionCard } from "@/components/shared/section-card";
import { FollowerChart } from "@/components/social/follower-chart";
import { ReviewCard } from "@/components/social/review-card";
import { ButtonLink } from "@/components/ui/button";
import { STATE_LABEL, followerChange, inState, mediaUrl, type PostState, type SocialAccount, type SocialPost, type SocialReport } from "@/lib/social-lab";
import { loadSocialReport } from "@/lib/social-lab-server";
import { cn, pct } from "@/lib/utils";

export const metadata: Metadata = { title: "Social accounts" };
export const dynamic = "force-dynamic";

const VARIANT: Record<PostState, BadgeVariant> = { review: "warning", changes: "error", approved: "info", idea: "neutral", published: "success", shelved: "neutral" };
const count = (value: number | null | undefined) => value == null ? "–" : value.toLocaleString("en");
const rate = (value: number | null | undefined) => value == null ? "–" : pct(value);

function AccountCard({ account, selected }: { account: SocialAccount; selected: boolean }) {
  const followers = followerChange(account), waiting = inState(account, "review").length;
  return (
    <Link href={`/social?account=${account.id}`} aria-current={selected ? "page" : undefined}
      className={cn("block min-w-0 rounded-lg border bg-card p-5 text-foreground no-underline", selected && "border-action ring-1 ring-action")}>
      <span className="flex items-center justify-between gap-3">
        <span className="font-semibold">{account.nickname}</span>
        {waiting > 0 && <Badge variant="warning" label={`${waiting} 篇等你审`} />}
      </span>
      <span className="num mt-3 block text-2xl font-semibold">{followers ? count(followers.count) : "–"}<span className="ml-2 text-sm font-normal text-muted-foreground">粉丝</span></span>
      <span className="num mt-1 block text-sm text-muted-foreground">
        {followers?.delta != null ? `比 ${followers.since} ${followers.delta >= 0 ? "+" : ""}${followers.delta} · ` : ""}已发布 {inState(account, "published").length} 篇
      </span>
    </Link>
  );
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
    <div role="region" aria-label="帖子和数据" tabIndex={0} className="overflow-x-auto">
      <Table verticalAlign="middle">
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
            <TableRow key={post.id}>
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
    </div>
  );
}

function Todo({ account, kinds }: { account: SocialAccount; kinds: string[] }) {
  const review = inState(account, "review"), approved = inState(account, "approved"), changes = inState(account, "changes");
  const lines = [
    ...account.errata.map(e => ({ key: `e-${e.post_dir}-${e.page}`, text: `勘误：${e.post_dir} 第 ${e.page} 页，${e.wrong} → ${e.right}` })),
    ...approved.map(p => ({ key: p.id, text: `「${p.title}」已通过，还没发布。要发就在 social-lab 的对话里说「发」。` })),
    ...changes.map(p => ({ key: p.id, text: `「${p.title}」已退回：${p.last_review?.said ?? ""}` })),
    ...account.due.map(d => ({ key: `d-${d.post}-${d.window}`, text: `${d.post} 的 ${d.window} 数据要在 ${d.until} 前读，定时任务会自己跑。` })),
  ];
  return (
    <section aria-labelledby="todo" className="space-y-4">
      <h2 id="todo" className="text-base font-semibold tracking-tight md:text-lg">待处理</h2>
      {!review.length && !lines.length && <p className="text-sm text-muted-foreground">这个账号现在没有要处理的事。</p>}
      {review.map(post => <ReviewCard key={`${post.id}-${post.mark}`} post={post} kinds={kinds} />)}
      {lines.length > 0 && <ul className="list-disc space-y-2 pl-5 text-sm leading-6">{lines.map(line => <li key={line.key}>{line.text}</li>)}</ul>}
    </section>
  );
}

function Comments({ comments }: { comments: NonNullable<SocialAccount["comments"]> }) {
  const [first, rest] = [comments.open.slice(0, 5), comments.open.slice(5)];
  const list = (rows: typeof first) => <ul className="attention-list">{rows.map(c => (
    <li key={c.id} className="attention-item"><div className="min-w-0 flex-1">
      <p className="[overflow-wrap:anywhere]"><strong className="font-medium">{c.author}</strong>：{c.text || "（只有图片）"}{c.text && c.pictures > 0 && ` （附 ${c.pictures} 张图）`}</p>
      <p className="num mt-1 text-xs text-muted-foreground">{c.at} · {c.note}</p>
    </div></li>))}</ul>;
  return (
    <SectionCard title={`没回也没赞的留言（${comments.open.length}）`} description={comments.scanned_at ? `留言抓取于 ${comments.scanned_at}，之后的新留言不在这里。` : undefined}>
      {first.length ? list(first) : <p className="text-sm text-muted-foreground">{comments.scanned_at ? "都处理过了。" : "还没有抓过留言。"}</p>}
      {rest.length > 0 && <Collapsible defaultIsOpen={false} className="mt-3" trigger={<span className="text-sm text-muted-foreground">再看 {rest.length} 则</span>}>{list(rest)}</Collapsible>}
    </SectionCard>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{ account?: string | string[] }> }) {
  const wanted = (await searchParams).account;
  let report: SocialReport | null = null;
  try { report = await loadSocialReport(); } catch {}
  const account = report?.accounts.find(a => a.id === wanted) ?? report?.accounts[0];
  return (
    <main id="main-content" className="container max-w-6xl space-y-10 py-10 md:py-14">
      <header>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">Social accounts</h1>
        <p className="mt-2 text-sm text-muted-foreground">小红书账号，数据来自本机的 social-lab{report && `，读取于 ${report.generated_at}`}。在这里通过或退回只会记录下来，不会发布。</p>
      </header>
      {!report || !account ? (
        <DataState state="error" headingLevel={2} title="读不到 social-lab"
          description={<>确认 <code>../social-lab</code> 存在，然后在那里跑 <code>.venv/bin/python3 scripts/accounts_report.py read</code> 看错误。</>}
          action={<ButtonLink href="/social">再试一次</ButtonLink>} />
      ) : <>
        <nav aria-label="账号" className="grid gap-3 sm:grid-cols-3">
          {report.accounts.map(a => <AccountCard key={a.id} account={a} selected={a.id === account.id} />)}
        </nav>
        {!account.stats && <DataState state="partial" headingLevel={2} statusLabel="未接入数据" title={`${account.nickname} 还没有自动读数据`}
          description={<>帖子和审稿可以用。要读粉丝和浏览，先在 social-lab 的 <code>config/social.yaml</code> 加上这个账号。</>} />}
        <Todo account={account} kinds={report.review_kinds} />
        <SectionCard title={`帖子（${account.posts.length}）`} description="有 24 小时读数的先用 24 小时，方便比较；没有的用最近一次读数，并标出日期。" flush>
          {account.posts.length ? <Posts posts={account.posts} /> : <p className="p-5 text-sm text-muted-foreground">还没有帖子。</p>}
        </SectionCard>
        {account.stats && <SectionCard title="粉丝" description="每天最后一次读数；纵轴不从 0 开始。"><FollowerChart rows={account.followers} /></SectionCard>}
        {account.comments && <Comments comments={account.comments} />}
      </>}
    </main>
  );
}

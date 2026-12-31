import { FollowerChart } from "@/components/social/follower-chart";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/action";
import { Collapsible } from "@/components/ui/disclosure";
import { inState, STATE_LABEL, type SocialAccount } from "@/lib/social-lab";
import { loadSocialReport } from "@/lib/social-lab-server";
import { OverviewNote, OverviewSection } from "./section";

function AccountSummary({ account }: { account: SocialAccount }) {
  const queued = inState(account, "review", "approved", "changes");
  const published = inState(account, "published").sort((a, b) =>
    (b.published_at ?? b.date).localeCompare(a.published_at ?? a.date));
  const metrics = [
    { label: "待审稿", value: inState(account, "review").length },
    { label: "待发布", value: inState(account, "approved").length },
    { label: "已退回", value: inState(account, "changes").length },
    { label: "待读数据", value: account.due.length },
    { label: "勘误", value: account.errata.length },
    { label: "待处理留言", value: account.comments?.scanned_at ? account.comments.open.length : "未抓取" },
  ];

  return <SectionCard headingLevel={3} title={account.nickname}
    action={<Button href={`/social?account=${encodeURIComponent(account.id)}`} variant="ghost" label="查看账号" />}>
    <div className="space-y-4">
      <dl className="overview-counts">{metrics.map(metric => <div key={metric.label}>
        <dt>{metric.label}</dt><dd className="num">{metric.value}</dd>
      </div>)}</dl>
      {queued.length > 0 && <div>
        <h4 className="text-sm font-semibold">待处理稿件</h4>
        <ul className="overview-record-list">{queued.slice(0, 4).map(post => <li key={post.id}>
          <div>{post.title}</div><span>{STATE_LABEL[post.state]}</span>
        </li>)}</ul>
        {queued.length > 4 && <Collapsible trigger={`再看 ${queued.length - 4} 篇`}>
          <ul className="overview-record-list">{queued.slice(4).map(post => <li key={post.id}>
            <div>{post.title}</div><span>{STATE_LABEL[post.state]}</span>
          </li>)}</ul>
        </Collapsible>}
      </div>}
      {account.stats && <div>
        <h4 className="mb-2 text-sm font-semibold">粉丝走势</h4>
        <FollowerChart rows={account.followers.slice(-30)} />
      </div>}
      {published.length > 0 && <div>
        <h4 className="text-sm font-semibold">最近发布 · 共 {published.length} 篇</h4>
        <ul className="overview-record-list">{published.slice(0, 4).map(post => {
          const reading = post.day ?? post.latest;
          return <li key={post.id}>
            <div><strong>{post.title}</strong><small>{post.published_at ?? post.date} · {post.day ? "24 小时数据" : reading ? `数据截至 ${reading.at}` : "暂无读数"}</small></div>
            {reading && <span className="num">{reading.views?.toLocaleString("en") ?? "—"} 浏览<br />{reading.saves?.toLocaleString("en") ?? "—"} 收藏</span>}
          </li>;
        })}</ul>
      </div>}
      {!!account.comments?.open.length && <Collapsible trigger={`最近留言 · ${account.comments.open.length} 则待处理`}>
        <ul className="overview-record-list">{account.comments.open.slice(0, 5).map(comment => <li key={comment.id}>
          <div><strong>{comment.author}</strong><small>{comment.text || (comment.pictures ? `图片 ${comment.pictures} 张` : "无文字")}</small><small>{comment.at}</small></div>
        </li>)}</ul>
      </Collapsible>}
    </div>
  </SectionCard>;
}

export async function OverviewSocial() {
  const report = await loadSocialReport().catch(() => null);
  return <OverviewSection id="overview-social" title="Social accounts" href="/social" linkLabel="Open Social accounts">
    {report?.accounts.length ? <div className="overview-grid overview-social-grid">
      {report.accounts.map(account => <AccountSummary key={account.id} account={account} />)}
    </div> : <OverviewNote>{report ? "没有已记录的社媒账号。" : "读不到 social-lab 的账号报告。"}</OverviewNote>}
  </OverviewSection>;
}

// Shapes of ../social-lab/scripts/accounts_report.py. Every number and state is decided there; this app only arranges them.
export type PostState = "review" | "changes" | "approved" | "idea" | "published" | "shelved";
export interface PostMetrics {
  at: string; views: number | null; likes: number | null; saves: number | null; comments: number | null;
  save_rate: number | null; ctr: number | null; ctr_peers: number | null; impressions: number | null;
}
export interface SocialPost {
  id: string; title: string; date: string; status: string; state: PostState; mark: string; published_at: string | null;
  video: boolean; cover: string | null; media: string[];
  last_review: { at_myt: string; verdict: "approved" | "rejected"; kind: string; said: string } | null;
  day: PostMetrics | null; latest: PostMetrics | null;
}
export interface SocialAccount {
  id: string; nickname: string; configured: boolean; stats: boolean; posts: SocialPost[];
  followers: { date: string; count: number }[];
  due: { post: string; window: string; until: string }[];
  errata: { post_dir: string; page: string; wrong: string; right: string; level: string }[];
  comments: { scanned_at: string | null; open: { id: string; note: string; author: string; text: string; pictures: number; at: string }[] } | null;
}
export interface SocialReport { report_schema_version: 1; generated_at: string; review_kinds: string[]; accounts: SocialAccount[] }

export const STATE_LABEL: Record<PostState, string> = {
  review: "等你审", changes: "已退回", approved: "已通过，未发布", idea: "只有想法", published: "已发布", shelved: "搁置",
};
export const KIND_LABEL: Record<string, string> = {
  cover: "封面", layout: "排版", wording: "文字", facts: "事实", scoring: "评分", structure: "结构", process: "流程", sound: "声音",
};
export const REVIEW_ERROR: Record<string, string> = {
  pages_changed: "这篇在你打开后又改过。刷新页面，看完新版再审。",
  already_published: "这篇已经发布，不用再审。",
  no_contact_sheet: "这篇还没有 contact-sheet.png，存不下你看到的版本。先让 agent 生成。",
  unknown_post: "找不到这篇帖子的文件夹。",
  invalid_payload: "内容不完整：退回时要写原因。",
};

export const inState = (account: SocialAccount, ...states: PostState[]) => account.posts.filter(post => states.includes(post.state));

/** Followers now, and the change since the previous day on record. */
export function followerChange(account: SocialAccount): { count: number; delta: number | null; since: string | null } | null {
  const rows = account.followers, last = rows.at(-1), before = rows.at(-2);
  return last ? { count: last.count, delta: before ? last.count - before.count : null, since: before?.date ?? null } : null;
}

/** Keep the latest end date and pick the earliest baseline shared by the most accounts. */
export function followerComparison(accounts: SocialAccount[]) {
  const end = accounts.flatMap(account => account.followers.slice(-1).map(row => row.date)).sort().at(-1);
  if (!end) return null;

  const histories = accounts.map(account => new Map(account.followers.map(({ date, count }) => [date, count])));
  const coverage = new Map<string, number>();
  for (const history of histories) {
    if (!history.has(end)) continue;
    for (const date of history.keys()) {
      if (date < end) coverage.set(date, (coverage.get(date) ?? 0) + 1);
    }
  }
  const baseline = [...coverage].sort(([dateA, countA], [dateB, countB]) => countB - countA || dateA.localeCompare(dateB))[0]?.[0];
  if (!baseline) return null;

  return {
    baseline,
    end,
    changes: histories.map(history => {
      const first = history.get(baseline);
      const last = history.get(end);
      return first === undefined || last === undefined ? null : last - first;
    }),
  };
}

export const mediaUrl = (file: string, version = "", width?: number) =>
  `/api/social/media?${new URLSearchParams({ file, ...(version && { v: version }), ...(width && { w: String(width) }) })}`;

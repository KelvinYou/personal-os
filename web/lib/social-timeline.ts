import type { SocialAccount } from "./social-lab";

export type SocialPeriod = "day" | "month";

// Presentation windows keep the charts legible on mobile.
const WINDOW = { day: 30, month: 12 };

function periodKey(date: string, period: SocialPeriod) {
  return date.slice(0, period === "day" ? 10 : 7);
}

function calendarPeriods(asOf: string, period: SocialPeriod, earliest: string) {
  const cursor = new Date(`${period === "month" ? `${asOf.slice(0, 7)}-01` : asOf}T00:00:00Z`);
  const start = periodKey(earliest, period);
  return Array.from({ length: WINDOW[period] }, () => {
    const key = periodKey(cursor.toISOString(), period);
    if (period === "day") cursor.setUTCDate(cursor.getUTCDate() - 1);
    else cursor.setUTCMonth(cursor.getUTCMonth() - 1);
    return key;
  }).filter(key => key >= start).reverse();
}

function previousDay(date: string) {
  const cursor = new Date(`${date}T00:00:00Z`);
  cursor.setUTCDate(cursor.getUTCDate() - 1);
  return cursor.toISOString().slice(0, 10);
}

export function socialTimeline(accounts: SocialAccount[], generatedAt: string) {
  const asOf = generatedAt.slice(0, 10);
  const followers = accounts.map(({ id, nickname, followers }) => ({
    id, nickname, readings: followers.filter(row => row.date <= asOf),
  }));
  const published = accounts.flatMap(account => account.posts.filter(post => post.state === "published"));
  const dated = published.flatMap(post => {
    const date = post.published_at?.slice(0, 10);
    return date && date <= asOf ? [{ date, views: post.day?.views ?? null }] : [];
  });
  const undated = published.filter(post => !post.published_at).length;
  const earliest = [...dated.map(post => post.date), ...followers.flatMap(account => account.readings.map(row => row.date))].sort()[0];

  function timeline(period: SocialPeriod) {
    const keys = earliest ? calendarPeriods(asOf, period, earliest) : [];
    const posts = new Map(keys.map(key => [key, { published: 0, measured: 0, totalViews: 0 }]));
    for (const post of dated) {
      const bucket = posts.get(periodKey(post.date, period));
      if (!bucket) continue;
      bucket.published += 1;
      if (post.views !== null) {
        bucket.measured += 1;
        bucket.totalViews += post.views;
      }
    }

    return {
      keys,
      followers: followers.map(({ id, nickname, readings }) => {
        const byDay = new Map(readings.map(row => [row.date, row]));
        const firstByPeriod = new Map<string, (typeof readings)[number]>();
        const lastByPeriod = new Map<string, (typeof readings)[number]>();
        for (const row of readings) {
          const key = periodKey(row.date, period);
          if (!firstByPeriod.has(key)) firstByPeriod.set(key, row);
          lastByPeriod.set(key, row);
        }
        return {
          id, nickname,
          readings: keys.map(key => lastByPeriod.get(key) ?? null),
          changes: keys.map(key => {
            const last = lastByPeriod.get(key);
            if (!last) return null;
            const before = period === "day"
              ? byDay.get(previousDay(key))
              : byDay.get(previousDay(`${key}-01`)) ?? firstByPeriod.get(key);
            if (!before || before.date === last.date) return null;
            return { from: before.date, to: last.date, delta: last.count - before.count };
          }),
        };
      }),
      posts: [...posts.values()].map(({ published, measured, totalViews }) => ({
        published, measured, averageViews: measured ? Math.round(totalViews / measured) : null,
      })),
    };
  }

  return { asOf, undated, day: timeline("day"), month: timeline("month") };
}

export type SocialTimeline = ReturnType<typeof socialTimeline>;

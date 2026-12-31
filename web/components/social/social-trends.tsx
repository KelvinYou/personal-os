"use client";

import { useState } from "react";
import { LineChart } from "@/components/shared/line-chart";
import { SectionCard } from "@/components/shared/section-card";
import { Select } from "@/components/shared/select";
import { Collapsible } from "@/components/ui/disclosure";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/choice";
import type { SocialPeriod, SocialTimeline } from "@/lib/social-timeline";
import { BarChart3 } from "lucide-react";
import styles from "./social-trends.module.css";

const seriesColors = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--color-icon-purple)"];
const format = (value: number) => value.toLocaleString("en");
const signed = (value: number) => `${value > 0 ? "+" : ""}${format(value)}`;
type PeriodData = SocialTimeline[SocialPeriod];

function DateAxis({ dates }: { dates: string[] }) {
  const labels = dates.length < 3 ? dates : [dates[0], dates[Math.floor((dates.length - 1) / 2)], dates.at(-1)!];
  return <div aria-hidden="true" className={`num mt-2 flex gap-1 text-xs text-muted-foreground ${labels.length === 1 ? "justify-center" : "justify-between"}`}>
    {labels.map(date => <span key={date}>{date.length === 10 ? date.slice(5) : date}</span>)}
  </div>;
}

function ColumnPlot({ dates, values, selected, tone, onSelect, net = false }: {
  dates: string[]; values: (number | null)[]; selected: number; tone: "blue" | "teal"; onSelect: (date: string) => void; net?: boolean;
}) {
  const measured = values.filter(value => value !== null);
  if (!measured.length) return <p className="mt-3 text-sm text-muted-foreground">这段时间没有可画的读数。</p>;

  const max = Math.max(0, ...measured);
  const min = Math.min(0, ...measured);
  const position = (value: number) => max === min ? (net ? 50 : 100) : (max - value) / (max - min) * 100;
  const zero = position(0);
  const ticks = [...new Set([max, 0, min])];
  return (
    <div className={styles.barChart} data-net={net} aria-hidden="true">
      <div className={styles.barAxis}>
        {ticks.map(value => {
          const top = position(value);
          const shift = top === 0 || top === 100 ? top : 50;
          return <span key={value} className={styles.barTick} style={{ top: `${top}%`, translate: `0 -${shift}%` }}>
            {net ? signed(value) : format(value)}
          </span>;
        })}
      </div>
      <div>
        <div className={styles.barPlot} data-tone={tone}>
          <span className={styles.zeroLine} style={{ top: `${zero}%` }} />
          {values.map((value, index) => {
            const y = value === null ? zero : position(value);
            return <div key={dates[index]} className={styles.barColumn} data-active={values.length > 1 && index === selected}
              data-period={dates[index]} onClick={() => onSelect(dates[index])}
              title={`${dates[index]} · ${value === null ? "缺少读数" : net ? signed(value) : format(value)}`}>
              {value !== null && <span className={styles.bar} data-value={value < 0 ? "negative" : value > 0 ? "positive" : "zero"}
                style={{ top: `${Math.min(zero, y)}%`, height: `${Math.abs(zero - y)}%` }} />}
            </div>;
          })}
        </div>
        <DateAxis dates={dates} />
      </div>
    </div>
  );
}

function PostBars({ title, dates, values, selected, detail, tone, onSelect }: {
  title: string; dates: string[]; values: (number | null)[]; selected: number; detail: string; tone: "blue" | "teal"; onSelect: (date: string) => void;
}) {
  const reading = values[selected];
  return <figure className={styles.panel}>
    <figcaption>
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <strong className="num text-2xl font-semibold">{reading === null ? "—" : format(reading)}</strong>
        <span className="text-xs text-muted-foreground">{detail}</span>
      </div>
    </figcaption>
    <ColumnPlot dates={dates} values={values} selected={selected} tone={tone} onSelect={onSelect} />
  </figure>;
}

function NetFollowers({ data, active, period, onSelect }: { data: PeriodData; active: number; period: SocialPeriod; onSelect: (date: string) => void }) {
  const { keys, followers } = data;
  return <section aria-label={period === "day" ? "每日粉丝净增" : "各月粉丝净增"} className="space-y-3">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 className="text-base font-semibold">{period === "day" ? "每日粉丝净增" : "各月粉丝净增"}</h3>
      <p className="text-xs text-muted-foreground">
        {period === "day" ? "与前一天相比 · 缺少任一天读数时留空" : "按各月实际观测区间计算"}
        {followers.length > 1 && " · 各账号独立刻度"}
      </p>
    </div>
    <div className={styles.netCharts}>
      {followers.map(account => {
        const change = account.changes[active];
        return <figure key={account.id} className={styles.panel}>
          <figcaption className="flex items-baseline justify-between gap-2">
            <h4 className="text-sm font-semibold">{account.nickname}</h4>
            <span className="num shrink-0 text-right" data-net-value={account.id}>
              {change ? <strong>{signed(change.delta)}</strong> : <small className="text-muted-foreground">缺少读数</small>}
            </span>
          </figcaption>
          <ColumnPlot dates={keys} values={account.changes.map(row => row?.delta ?? null)} selected={active} tone="teal" onSelect={onSelect} net />
        </figure>;
      })}
    </div>
  </section>;
}

function MonthReport({ data, active }: { data: PeriodData; active: number }) {
  const { keys, followers, posts } = data;
  const { published, measured, averageViews } = posts[active];
  return <section className={styles.panel} aria-label="月报">
    <h3 className="text-base font-semibold">{keys[active]} 月报</h3>
    <dl className={styles.monthMetrics}>
      <div><dt>发帖量</dt><dd><strong>{format(published)}</strong><small>篇</small></dd></div>
      <div><dt>篇均 24 小时浏览</dt><dd><strong>{averageViews === null ? "—" : format(averageViews)}</strong><small>{measured} / {published} 篇有读数</small></dd></div>
    </dl>
    <h4 className="mt-4 text-sm font-semibold">各账号观测期间净增</h4>
    <ul aria-label="月报粉丝净增" className="mt-1 divide-y">
      {followers.map(account => {
        const change = account.changes[active];
        return <li key={account.id} className={styles.monthAccount}>
          <span className="text-sm font-medium">{account.nickname}</span>
          {change ? <>
            <strong className="num">{signed(change.delta)}</strong>
            <small className={`num text-muted-foreground ${styles.monthDates}`}>{change.from} 至 {change.to}</small>
          </> : <small className="text-muted-foreground">缺少可比较的读数</small>}
        </li>;
      })}
    </ul>
  </section>;
}

function FollowerTotals({ data, active, period, onHover }: {
  data: PeriodData; active: number; period: SocialPeriod; onHover: (index: number | null) => void;
}) {
  const { keys, followers } = data;
  const recordedPeriods = keys.filter((_, index) => followers.some(account => account.readings[index])).length;
  const series = followers.map((account, index) => ({
    label: account.nickname,
    color: seriesColors[index % seriesColors.length],
    values: account.readings.map(row => row?.count ?? null),
  }));

  return <Collapsible trigger="粉丝总量走势">
    <figure className={styles.panel} aria-label="粉丝总量走势">
      <figcaption className="text-xs text-muted-foreground">
        {period === "month" ? `${recordedPeriods} 个月有读数 · 每月取最后一次观测` : "每日最后一次读数 · 未观测处留空"}
      </figcaption>
      {recordedPeriods ? <>
        <dl className={styles.legend}>
          {followers.map((account, index) => {
            const row = account.readings[active];
            return <div key={account.id}>
              <dt><span aria-hidden="true" style={{ backgroundColor: series[index].color }} />{account.nickname}</dt>
              <dd className="num">
                {row ? <><strong>{format(row.count)}</strong>{period === "month" && <small>截至 {row.date.slice(5)}</small>}</> : "缺少读数"}
              </dd>
            </div>;
          })}
        </dl>
        <div className={styles.followerPlot}>
          <LineChart labels={keys} series={series} xPositions={keys.length === 1 ? [0.5] : undefined}
            markers showYAxis hoverIndex={active} onHover={onHover} />
        </div>
        <DateAxis dates={keys} />
      </> : <p className="mt-2 text-sm text-muted-foreground">这段时间没有粉丝读数。</p>}
    </figure>
  </Collapsible>;
}

function TimelineCharts({ timeline, period }: { timeline: SocialTimeline; period: SocialPeriod }) {
  const { asOf, undated } = timeline;
  const data = timeline[period];
  const { keys, followers, posts } = data;
  const [selected, setSelected] = useState("");
  const [hover, setHover] = useState<number | null>(null);
  if (!keys.length) return <p className="text-sm text-muted-foreground">还没有粉丝读数或带发布日期的帖子。{undated > 0 && `另有 ${undated} 篇已发布帖子缺少发布日期。`}</p>;
  const selectedIndex = keys.includes(selected) ? keys.indexOf(selected) : keys.length - 1;
  const active = hover ?? selectedIndex;
  const { published, measured } = posts[active];
  const showHistory = period === "day" || keys.filter((_, index) => posts[index].published > 0 || followers.some(account => account.readings[index])).length > 1;

  return <div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <p className="num text-sm text-muted-foreground">
        {period === "day" ? `${keys[0]} 至 ${asOf}` : `本月数据截至 ${asOf}`}
      </p>
      {keys.length > 1 && <Select aria-label={period === "day" ? "查看日期" : "查看月份"} value={keys[selectedIndex]}
        options={keys.map(value => ({ value, label: value })).reverse()} onValueChange={setSelected} />}
    </div>
    <div aria-live="polite" className="sr-only">当前查看 {keys[active]}</div>
    {period === "month" && <MonthReport data={data} active={active} />}
    {showHistory && <>
      <NetFollowers data={data} period={period} active={active} onSelect={setSelected} />
      <div className={styles.postCharts} aria-label={`帖子趋势 · ${keys[active]}`}>
        <PostBars title="发帖量" dates={keys} values={posts.map(row => row.published)} selected={active} tone="blue" onSelect={setSelected}
          detail={`${keys[active]} · 已发布篇数`} />
        <PostBars title="篇均 24 小时浏览" dates={keys} values={posts.map(row => row.averageViews)} selected={active} tone="teal" onSelect={setSelected}
          detail={`${measured} / ${published} 篇有 24 小时浏览读数`} />
      </div>
    </>}
    <FollowerTotals data={data} active={active} period={period} onHover={setHover} />
    {undated > 0 && <p className="text-xs text-muted-foreground">另有 {undated} 篇已发布帖子缺少发布日期。</p>}
  </div>;
}

export function SocialTrends({ timeline }: { timeline: SocialTimeline }) {
  const [period, setPeriod] = useState<SocialPeriod>("day");
  return <SectionCard id="social-trends" title="社媒趋势" icon={BarChart3} action={
    <SegmentedControl label="图表时间粒度" value={period} size="sm" onChange={value => setPeriod(value === "month" ? "month" : "day")}>
      <SegmentedControlItem value="day" label="按日" />
      <SegmentedControlItem value="month" label="按月" />
    </SegmentedControl>
  }>
    <TimelineCharts key={period} timeline={timeline} period={period} />
  </SectionCard>;
}

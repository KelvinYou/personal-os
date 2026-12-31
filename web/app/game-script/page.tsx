import { ChevronRight, Gamepad2, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DashboardHeader, DashboardPage } from "@/components/shared/dashboard-page";
import { DataState } from "@/components/shared/data-state";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/surface";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@/components/ui/table";
import { loadGameScriptLab, type GameEval } from "@/lib/game-script-lab";
import { isMonitorGame } from "@/lib/game-script-monitor";
import { loadMonitor } from "@/lib/game-script-monitor-server";
import { RunMonitor } from "./run-monitor";
import { EvalTrend } from "./eval-trend";
import { formatDate, formatScore, formatTime } from "./format";
import styles from "./game-script.module.css";

export const metadata: Metadata = { title: "Game Script" };
export const dynamic = "force-dynamic";

type Game = NonNullable<Awaited<ReturnType<typeof loadGameScriptLab>>>["games"][number];

function GameDirectory({ games, selected }: { games: Game[]; selected: Game }) {
  const stopped = games.filter(game => game.stop).length;
  return <nav aria-label="游戏目录" className={styles.directory}>
    <header className={styles.directoryHeader}>
      <h2>游戏目录</h2>
      <p>{games.length} 个实验{stopped > 0 && <> · <span className="text-warning">{stopped} 个已停止</span></>}</p>
    </header>
    <ul className={styles.gameList}>
      {games.map(game => {
        const latest = game.evals[0];
        return <li key={game.id}>
          <Link href={{ pathname: "/game-script", query: { game: game.id } }} scroll={false}
            aria-current={game.id === selected.id ? "page" : undefined}
            aria-label={game.title} aria-description={game.stop ? "已停止" : latest ? `最近评测 ${formatDate(latest.at)}` : "暂无评测"}
            className={styles.gameLink}>
            <span className={styles.gameIcon}><Gamepad2 size={17} aria-hidden="true" /></span>
            <span className={styles.gameText}>
              <span className="block font-semibold">{game.title}</span>
              {game.stop ? <span className="text-warning">已停止</span>
                : latest ? <time dateTime={latest.at}>{formatDate(latest.at)}</time> : <span>暂无评测</span>}
            </span>
            <ChevronRight className={styles.chevron} size={16} aria-hidden="true" />
          </Link>
        </li>;
      })}
    </ul>
  </nav>;
}

function Score({ score, rawScore }: Pick<GameEval, "score" | "rawScore">) {
  if (score === null && rawScore !== null) {
    return <span className="block text-right text-xs text-muted-foreground">原始值 {formatScore(rawScore)}</span>;
  }
  return <div className={styles.score}>
    {score !== null && <meter min={0} max={1} value={score} aria-hidden="true" />}
    <span className="num">{formatScore(score)}</span>
  </div>;
}

function RecentEvals({ game, unavailable }: { game: Game; unavailable: boolean }) {
  return <SectionCard title="最新评测" headingLevel={3} flush
    action={<span className="text-xs text-muted-foreground">每项任务与策略保留最新一笔</span>}>
    {game.evals.length ? <Table aria-label={`${game.title} 的最新评测`} density="compact">
      <TableHeader>
        <TableRow>
          <TableHeaderCell scope="col">任务与策略</TableHeaderCell>
          <TableHeaderCell scope="col" className="whitespace-nowrap text-right">分数（0–1）</TableHeaderCell>
          <TableHeaderCell scope="col" className="whitespace-nowrap text-right">样本数</TableHeaderCell>
          <TableHeaderCell scope="col" className="hidden md:table-cell">评测时间（MYT）</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {game.evals.map(row => <TableRow key={JSON.stringify([row.task, row.policy])}>
          <TableHeaderCell scope="row" className="break-words">
            {row.task}
            <span className="block text-xs font-normal">{row.policy}</span>
            <time dateTime={row.at} className="mt-1 block text-xs font-normal md:hidden">{formatDate(row.at)}</time>
          </TableHeaderCell>
          <TableCell><Score score={row.score} rawScore={row.rawScore} /></TableCell>
          <TableCell className="num text-right">{row.n}</TableCell>
          <TableCell className="hidden whitespace-nowrap md:table-cell"><time dateTime={row.at}>{formatTime(row.at)}</time></TableCell>
        </TableRow>)}
      </TableBody>
    </Table> : <p className="px-4 py-3 text-sm text-muted-foreground">
      {unavailable ? "评测记录暂不可用。" : "暂无评测记录。"}
    </p>}
  </SectionCard>;
}

async function GameDetail({ game, unavailable, openShop }: { game: Game; unavailable: boolean; openShop: boolean }) {
  const monitorGame = isMonitorGame(game.id) ? game.id : null;
  const monitor = monitorGame ? await loadMonitor(monitorGame).catch(() => null) : null;
  const trends = game.histories.filter(rows => rows.filter(row => row.score !== null).length > 1);
  return <section aria-labelledby="game-title" className={styles.detail}>
    <header className={styles.detailHeader}>
      <h2 id="game-title">{game.title}</h2>
      {game.stop && <Badge variant="warning" label="已停止" />}
    </header>
    {game.stop && <div className={styles.stop}>
      <TriangleAlert size={20} className="text-warning" aria-hidden="true" />
      <div>
        <p className="font-semibold text-warning">最近停止原因</p>
        <p className="my-1 break-words">{game.stop.reason || "脚本未记录原因。"}</p>
        <time className="text-xs text-muted-foreground" dateTime={game.stop.at}>{formatTime(game.stop.at)} MYT</time>
      </div>
    </div>}
    {monitorGame && <RunMonitor key={`${monitorGame}/${openShop}`} game={monitorGame} initial={monitor} openShop={openShop} />}
    {trends.length > 0 && <SectionCard title="评测趋势" headingLevel={3} flush>
      <EvalTrend key={game.id} histories={trends} />
    </SectionCard>}
    <RecentEvals game={game} unavailable={unavailable} />
  </section>;
}

export default async function GameScriptPage({ searchParams }: { searchParams: Promise<{ game?: string | string[]; view?: string | string[] }> }) {
  const [lab, params] = await Promise.all([loadGameScriptLab(), searchParams]);
  const games = lab?.games ?? [];
  const mostRecent = games.reduce<Game | undefined>((recent, game) => {
    const last = game.evals[0];
    const previous = recent?.evals[0];
    return last && (!previous || Date.parse(last.at) > Date.parse(previous.at)) ? game : recent;
  }, undefined);
  const selected = games.find(game => game.id === params.game) ?? mostRecent ?? games[0];

  return <DashboardPage className="flex flex-col gap-8">
    <DashboardHeader title="Game Script" description="查看 Game Script Lab 的运行画面、脚本判读与评测。" />
    {!lab ? <DataState headingLevel={2} state="error" statusLabel="来源不可用" title="无法读取 Game Script Lab"
      description={<>确认 Personal OS 同级目录下有可读取的 <code>game-script-lab/games</code>，然后刷新页面。</>} />
      : !selected ? <DataState headingLevel={2} state="empty" title="还没有游戏实验"
        description={<>在 Game Script Lab 的 <code>games/</code> 目录加入游戏和 README 后，刷新页面即可查看。</>} />
      : <>
        {lab.evalsUnavailable && <DataState headingLevel={2} state="partial" statusLabel="评测不可用" title="评测记录读取失败"
          description={<>确认 Game Script Lab 的 <code>eval-results.jsonl</code> 可读取后刷新页面。</>} />}
        <div className={styles.workspace}>
          <GameDirectory games={games} selected={selected} />
          <GameDetail game={selected} unavailable={lab.evalsUnavailable} openShop={selected.id === "teamfight-tactics" && params.view === "shop"} />
        </div>
      </>}
  </DashboardPage>;
}

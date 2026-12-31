"use client";

import { useOffice } from "@/components/office/use-office";
import { Button } from "@/components/ui/action";
import { boardTitles, buildBoard, type BoardCard } from "@/lib/agent-board";
import { projectRadar } from "@/lib/office-radar";
import { Collapsible } from "@/components/ui/disclosure";

export function OverviewAgentActivity() {
  const { snapshot, error, retry } = useOffice(true, false, "all");
  if (error) return <div className="space-y-3">
    <p role="status" className="text-sm text-muted-foreground">{error}</p>
    <Button variant="secondary" label="Retry" onClick={retry} />
  </div>;
  if (!snapshot) return <p role="status" className="text-sm text-muted-foreground">Reading local sessions…</p>;

  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const board = buildBoard(projectRadar(snapshot.sessions, null, false, []), midnight.getTime());
  const working = board.working.flatMap(lane => lane.cards);
  const states = [
    { label: "Needs you", cards: board.needs_you, color: "var(--color-icon-orange)" },
    { label: "Working", cards: working, color: "var(--series-1)" },
    { label: "Finished today", cards: board.done, color: "var(--color-icon-teal)" },
  ];
  const largest = Math.max(1, ...states.map(state => state.cards.length));
  const title = boardTitles(states.flatMap(state => state.cards.map(card => card.worker)));
  const sessionList = (cards: BoardCard[]) => <ul className="overview-record-list">{cards.map(({ worker }) => <li key={worker.session_id}>
    <div><strong>{title(worker)}</strong>{worker.repo && <small>{worker.repo}</small>}</div>
    {worker.last_event_at && <time className="num" dateTime={worker.last_event_at}>{new Date(worker.last_event_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>}
  </li>)}</ul>;
  const statusDetails = ({ label, cards }: (typeof states)[number], limit: number) => cards.length > 0 && <div key={label}>
    <h4 className="text-sm font-semibold">{label}</h4>
    {sessionList(cards.slice(0, limit))}
    {cards.length > limit && <Collapsible trigger={`Show ${cards.length - limit} more · ${label}`}>{sessionList(cards.slice(limit))}</Collapsible>}
  </div>;

  return <div className="overview-agent-layout">
    <figure className="overview-agent-figure" data-overview-chart="agents">
      <ul aria-label="Observed agent sessions by status">
        {states.map(({ label, cards, color }) => <li key={label}>
          <span>{label}</span><strong className="num">{cards.length}</strong>
          <span className="overview-bar-track" aria-hidden="true">
            <span style={{ width: `${100 * cards.length / largest}%`, backgroundColor: color }} />
          </span>
        </li>)}
      </ul>
      <figcaption className="text-xs text-muted-foreground">Observed local sessions{snapshot.source_status === "partial" ? " · some history is partial" : ""}.</figcaption>
    </figure>
    <div className="overview-agent-active space-y-4" aria-label="Active agent sessions">
      {board.total === 0 && <p className="text-sm text-muted-foreground">No observed activity today.</p>}
      {states.slice(0, 2).map(state => statusDetails(state, 3))}
    </div>
    {board.done.length > 0 && <div className="overview-agent-finished">{statusDetails(states[2], 2)}</div>}
  </div>;
}

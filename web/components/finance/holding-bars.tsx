/** A visual scale for an adjacent rate or P&L value already printed in the cell. */
export function HoldingBar({ fraction, diverging = false }: { fraction: number; diverging?: boolean }) {
  const negative = fraction < 0;
  const width = Math.min(1, Math.abs(fraction)) * (diverging ? 50 : 100);
  return <span className="holding-track" data-diverging={diverging || undefined} aria-hidden="true">
    <span data-negative={negative || undefined} style={{
      width: `${width}%`,
      ...(diverging && negative ? { right: "50%" } : { left: diverging ? "50%" : 0 }),
    }} />
  </span>;
}

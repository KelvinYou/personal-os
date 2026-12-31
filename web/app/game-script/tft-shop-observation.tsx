import { Button } from "@/components/ui/action";
import { tftShopFrame as shopFrame, tftShopRect as slotRect } from "@/lib/game-script-monitor";
import styles from "./run-monitor.module.css";

export function isShopFrame(width: number, height: number) {
  return width === shopFrame.width && height === shopFrame.height;
}

type SlotSelector = { slots: (string | null)[]; current: number; onSelect: (index: number) => void };

export function ShopOverlay({ slots, current, onSelect }: SlotSelector) {
  return <div role="group" aria-label="商店截图标注" className={styles.shopOverlay}>
    {slots.map((name, index) => {
      const rect = slotRect(index);
      return <button key={index} type="button" className={styles.shopBox}
        aria-label={`截图标注 ${index + 1}，${name ?? "未识别"}`}
        aria-pressed={index === current} onClick={() => onSelect(index)}
        style={{
          insetInlineStart: `${rect.x / shopFrame.width * 100}%`,
          insetBlockStart: `${rect.y / shopFrame.height * 100}%`,
          width: `${rect.width / shopFrame.width * 100}%`,
          height: `${rect.height / shopFrame.height * 100}%`,
        }}>
        <span aria-hidden="true">{index + 1}</span>
      </button>;
    })}
  </div>;
}

export function ShopReadout({ slots, current, onSelect, src }: SlotSelector & { src?: string }) {
  const rect = slotRect(current);
  return <>
    <p className={styles.shopSummary}>已识别 {slots.filter(Boolean).length} / {slots.length} 个卡位</p>
    <ol className={styles.shopReads} aria-label="商店识别结果">
      {slots.map((name, index) => <li key={index}>
        <Button variant="ghost" size="sm" aria-pressed={index === current} onClick={() => onSelect(index)}
          label={`卡位 ${index + 1} ${name ?? "未识别"}`}>
          <span className={styles.slotNumber} aria-hidden="true">{index + 1}</span>
          <span data-unread={name === null}>{name ?? "未识别"}</span>
        </Button>
      </li>)}
    </ol>
    {src && <figure className={styles.shopCrop}>
      <figcaption>卡位 {current + 1} 的读取区域</figcaption>
      <div role="img" aria-label={`卡位 ${current + 1} 名称区域的原图放大`}
        style={{
          aspectRatio: rect.width / rect.height,
          backgroundImage: `url("${src}")`,
          backgroundSize: `${shopFrame.width / rect.width * 100}% auto`,
          backgroundPosition: `${rect.x / (shopFrame.width - rect.width) * 100}% ${rect.y / (shopFrame.height - rect.height) * 100}%`,
        }} />
    </figure>}
  </>;
}

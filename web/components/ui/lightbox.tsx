"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { IconButton } from "./action";
import { Modal } from "./dialog";

type Media = { src: string; alt: string; type: "image" | "video" };

export function Lightbox({ isOpen, onOpenChange, media, index, onIndexChange, hasZoom }: {
  isOpen: boolean; onOpenChange: (open: boolean) => void; media: Media[];
  index: number; onIndexChange: (index: number) => void; hasZoom?: boolean;
}) {
  const [zoomedSrc, setZoomedSrc] = useState<string>();
  const item = media[index];
  const close = () => { setZoomedSrc(undefined); onOpenChange(false); };
  const move = (next: number) => {
    if (next < 0 || next >= media.length) return;
    setZoomedSrc(undefined);
    onIndexChange(next);
  };
  const zoomed = zoomedSrc === item?.src;
  return <Modal open={isOpen && !!item} label="媒体预览" onClose={close} className="ui-modal ui-lightbox">
    {item && <div onKeyDown={event => {
      if (item.type === "video" && event.target instanceof HTMLVideoElement) return;
      if (event.key === "ArrowLeft") move(index - 1);
      if (event.key === "ArrowRight") move(index + 1);
    }}>
      <header className="ui-lightbox-toolbar">
        <span>{index + 1} / {media.length}</span>
        <IconButton label="上一张" icon={<ChevronLeft size={18} />} onClick={() => move(index - 1)} isDisabled={index === 0} />
        <IconButton label="下一张" icon={<ChevronRight size={18} />} onClick={() => move(index + 1)} isDisabled={index === media.length - 1} />
        {hasZoom && item.type === "image" && <IconButton label={zoomed ? "缩小" : "放大"}
          icon={zoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} />} onClick={() => setZoomedSrc(zoomed ? undefined : item.src)} />}
        <IconButton label="关闭" icon={<X size={18} />} onClick={close} />
      </header>
      <div className="ui-lightbox-media" data-zoom={zoomed}>
        {item.type === "video" ? <video key={item.src} src={item.src} aria-label={item.alt} controls playsInline />
          /* eslint-disable-next-line @next/next/no-img-element */
          : <img src={item.src} alt={item.alt} />}
      </div>
    </div>}
  </Modal>;
}

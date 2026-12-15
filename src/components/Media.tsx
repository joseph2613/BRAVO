"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Photo, cx } from "./ui";
import { useMediaUrl } from "@/lib/media";

/** Photo : accepte les images d'exemple ("demo:…"), les fichiers de la démo ("idb:…") et les adresses web. */
export function MediaImage({ src, alt = "", className }: { src: string; alt?: string; className?: string }) {
  const url = useMediaUrl(src.startsWith("demo:") ? null : src);
  if (src.startsWith("demo:")) return <Photo src={src} alt={alt} className={className} />;
  if (!url) return <div className={cx("animate-pulse bg-sand", className)} />;
  return <Photo src={url} alt={alt} className={className} />;
}

/**
 * Vidéo du fil : muette, en boucle, lancée seulement quand elle est à l'écran
 * (et mise en pause quand on la quitte). Un bouton active le son.
 */
export function AutoVideo({
  src,
  className,
  loop = true,
  autoplayWhenVisible = true,
  onEnded,
  onDuration,
  paused = false,
  muted: mutedProp,
}: {
  src: string;
  className?: string;
  loop?: boolean;
  autoplayWhenVisible?: boolean;
  onEnded?: () => void;
  onDuration?: (seconds: number) => void;
  paused?: boolean;
  muted?: boolean;
}) {
  const url = useMediaUrl(src);
  const ref = useRef<HTMLVideoElement>(null);
  const [mutedState, setMuted] = useState(true);
  const muted = mutedProp ?? mutedState;
  const [visible, setVisible] = useState(!autoplayWhenVisible);

  useEffect(() => {
    const el = ref.current;
    if (!el || !autoplayWhenVisible) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio > 0.5), { threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [autoplayWhenVisible, url]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (visible && !paused) el.play().catch(() => {});
    else el.pause();
  }, [visible, paused, url]);

  if (!url) return <div className={cx("animate-pulse bg-sand", className)} />;
  return (
    <div className={cx("relative overflow-hidden bg-ink", className)}>
      <video
        ref={ref}
        src={url}
        muted={muted}
        loop={loop}
        playsInline
        preload="metadata"
        className="size-full object-cover"
        onEnded={onEnded}
        onLoadedMetadata={(e) => onDuration?.(e.currentTarget.duration)}
      />
      {mutedProp === undefined && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setMuted(!muted);
          }}
          aria-label={muted ? "Activer le son" : "Couper le son"}
          className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-ink/80 text-white ring-1 ring-white/20 transition active:scale-95"
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      )}
    </div>
  );
}

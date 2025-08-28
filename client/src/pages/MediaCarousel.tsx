import React, { useCallback, useEffect, useRef, useState } from "react";

interface MediaCarouselProps {
  media: string[];
  className?: string;
  initialIndex?: number;
  captions?: (string | undefined)[];
  loop?: boolean;
}

export default function MediaCarousel({
  media,
  captions,
  className = "",
  initialIndex = 0,
  loop = false,
}: MediaCarouselProps) {
  const [index, setIndex] = useState(() =>
    clamp(initialIndex, 0, Math.max(0, media.length - 1))
  );
  const [dragging, setDragging] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [preventClick, setPreventClick] = useState(false);

  const startXRef = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const total = media?.length ?? 0;
  if (!total) return null;

  const prev = useCallback(() => {
    setIndex((i) => (loop ? (i - 1 + total) % total : Math.max(0, i - 1)));
  }, [loop, total]);

  const next = useCallback(() => {
    setIndex((i) => (loop ? (i + 1) % total : Math.min(total - 1, i + 1)));
  }, [loop, total]);

  const goTo = useCallback(
    (i: number) => setIndex(clamp(i, 0, total - 1)),
    [total]
  );

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [prev, next]);

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const delta = e.clientX - startXRef.current;
    setDragX(delta);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragging) return;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);

    const delta = dragX;
    const threshold = 50;
    if (delta > threshold) prev();
    else if (delta < -threshold) next();

    if (Math.abs(delta) > 5) setPreventClick(true);

    setDragging(false);
    setDragX(0);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (preventClick) {
      e.preventDefault();
      e.stopPropagation();
      setPreventClick(false);
    }
  };

  const trackStyle: React.CSSProperties = {
    display: "flex",
    transform: `translateX(calc(-${index * 100}% + ${dragX}px))`,
    transition: dragging
      ? "none"
      : "transform 420ms cubic-bezier(0.22,0.61,0.36,1)",
    willChange: "transform",
  };

  return (
    <div
      ref={wrapRef}
      className={`mediaWrap ${className}`}
      role="group"
      aria-roledescription="carousel"
      aria-label="Post media"
      tabIndex={0}
      style={{ touchAction: "pan-y" }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={onClickCapture}
    >
      <div className="mediaTrack" style={trackStyle}>
        {media.map((src, i) => (
          <div className="mediaSlide" key={i}>
            <img
              className="mediaImg"
              src={src}
              alt={`Slide ${i + 1} of ${total}`}
            />
            {captions?.[i] ? (
              <div className="overlayText">{captions[i]}</div>
            ) : null}
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <div className="mediaNav" aria-hidden>
            <button
              className="mediaArrow"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                prev();
              }}
              disabled={!loop && index === 0}
              aria-label="Previous image"
              type="button"
            >
              ‹
            </button>
            <button
              className="mediaArrow"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                next();
              }}
              disabled={!loop && index === total - 1}
              aria-label="Next image"
              type="button"
            >
              ›
            </button>
          </div>

          <div className="mediaDots" aria-hidden>
            {media.map((_, i) => (
              <span
                key={i}
                className={`dot ${i === index ? "active" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  goTo(i);
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

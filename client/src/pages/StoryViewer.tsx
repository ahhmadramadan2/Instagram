import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { Story } from "../types";

type StoryViewerProps = {
  stories: Story[];
  onSeen: (id: string) => void;
  onDeleteStory?: (id: string) => Promise<void> | void;
};

function guessMediaType(url: string) {
  if (!url) return "image";
  if (url.startsWith("data:video")) return "video";
  if (/\.(mp4|webm|ogg)$/i.test(url)) return "video";
  return "image";
}

export default function StoryViewer({
  stories,
  onSeen,
  onDeleteStory,
}: StoryViewerProps) {
  const { storyId } = useParams<{ storyId: string }>();
  const navigate = useNavigate();

  // normalize IDs as strings to avoid mismatch
  const idx = useMemo(
    () => stories.findIndex((s) => String(s.id) === String(storyId)),
    [stories, storyId]
  );
  const story = idx >= 0 ? stories[idx] : null;

  const mediaUrl = story
    ? story.mediaUrl ?? (typeof story.url === "string" ? story.url : "")
    : "";
  const mediaType = story?.mediaType ?? guessMediaType(mediaUrl);

  const [progress, setProgress] = useState(0);

  const handleClose = () => {
    const canGoBack = ((window.history as any)?.state?.idx ?? 0) > 0;
    if (canGoBack) navigate(-1);
    else navigate("/home", { replace: true });
  };

  const goPrev = () => {
    if (idx > 0) navigate(`/stories/${stories[idx - 1].id}`);
    else handleClose();
  };

  const goNext = () => {
    if (idx < stories.length - 1) navigate(`/stories/${stories[idx + 1].id}`);
    else handleClose();
  };

  // mark seen + progress loop for images
  useEffect(() => {
    if (!story) return;
    onSeen(String(story.id));
    setProgress(0);

    const isVideo = mediaType === "video";
    const duration = isVideo ? undefined : story?.durationMs ?? 5000;

    let t: number | undefined;
    if (!isVideo && duration) {
      const started = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - started) / duration);
        setProgress(p);
        if (p < 1) t = requestAnimationFrame(step);
        else goNext();
      };
      t = requestAnimationFrame(step);
    }
    return () => {
      if (t) cancelAnimationFrame(t);
    };
  }, [storyId, mediaType]);

  // keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx]); // minimal deps

  if (!story) {
    return (
      <div className="page">
        <p className="muted">Story not found.</p>
      </div>
    );
  }

  return (
    <div className="storyOverlay" onClick={handleClose}>
      <div className="storyChrome" onClick={(e) => e.stopPropagation()}>
        {/* Progress bar */}
        <div className="progress">
          <div
            className="progressFill"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>

        {/* Top bar */}
        <div className="topBar">
          <button
            type="button"
            className="iconBtn"
            onClick={(e) => {
              e.stopPropagation();
              handleClose();
            }}
            aria-label="Close"
          >
            ✕
          </button>

          <div className="muted tiny">{story.username}</div>

          {onDeleteStory && (
            <button
              type="button"
              className="iconBtn danger"
              onClick={async (e) => {
                e.stopPropagation();
                const nextHas = idx < stories.length - 1;
                try {
                  await onDeleteStory(String(story.id));
                } finally {
                  if (nextHas) navigate(`/stories/${stories[idx + 1]?.id}`);
                  else handleClose();
                }
              }}
              aria-label="Delete story"
              title="Delete story"
            >
              🗑️
            </button>
          )}
        </div>

        {/* Media */}
        <div className="storyStage">
          {mediaType === "video" ? (
            <video
              src={mediaUrl}
              autoPlay
              playsInline
              muted
              controls={false}
              onEnded={goNext}
              className="storyMedia"
            />
          ) : (
            <img src={mediaUrl} alt="" className="storyMedia" />
          )}
          {story.text ? <div className="storyCaption">{story.text}</div> : null}
        </div>

        {/* Tap zones */}
        <div className="navBtns">
          <button
            type="button"
            className="tapZone left"
            onClick={goPrev}
            aria-label="Previous"
          />
          <button
            type="button"
            className="tapZone right"
            onClick={goNext}
            aria-label="Next"
          />
        </div>
      </div>
    </div>
  );
}

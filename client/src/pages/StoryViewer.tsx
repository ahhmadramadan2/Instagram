import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { Story } from "../types";

type StoryViewerProps = {
  stories: Story[] | any[];
  onSeen: (id: string) => void;
  onDeleteStory?: (id: string) => void;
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
  const { storyId } = useParams();
  const navigate = useNavigate();

  const idx = useMemo(
    () => stories.findIndex((s) => s.id === storyId),
    [stories, storyId]
  );
  const story = idx >= 0 ? stories[idx] : null;

  const mediaUrl = story
    ? story.mediaUrl ??
      story.imageUrl ??
      (typeof story.url === "string" ? story.url : "")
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

  // mark seen + start image progress
  useEffect(() => {
    if (!story) return;
    onSeen(story.id);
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
        <div className="progress">
          <div
            className="progressFill"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>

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

          {/* Delete button */}
          <button
            type="button"
            className="iconBtn danger"
            onClick={async (e) => {
              e.stopPropagation();
              if (!story?.id || !onDeleteStory) return;
              const nextHas = idx < stories.length - 1;
              await onDeleteStory(story.id);
              if (nextHas) navigate(`/stories/${stories[idx + 1]?.id}`);
              else handleClose();
            }}
            aria-label="Delete story"
            title="Delete story"
          >
            🗑️
          </button>
        </div>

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

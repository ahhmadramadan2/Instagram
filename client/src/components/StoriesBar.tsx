// src/components/StoriesBar.tsx
import { Link } from "react-router-dom";

export type Story = {
  id: string | number;
  userId?: string;
  username?: string;
  avatarUrl?: string;
  mediaUrl?: string;
  imageUrl?: string;
  url?: string;
  seen?: boolean;
  createdAt: number;
};

type StoriesBarProps = {
  meUsername: string;
  stories?: Story[];
  className?: string;
  onDeleteStory?: (id: string) => void;
  /** If provided, clicking a story calls onOpen(id) instead of navigating */
  onOpen?: (id: string) => void;
};

const PLACEHOLDER = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

function pickThumb(s: Story): string {
  const src =
    s.avatarUrl ||
    s.mediaUrl ||
    s.imageUrl ||
    (typeof s.url === "string" ? s.url : "") ||
    "";
  return src && typeof src === "string" ? src : PLACEHOLDER;
}

export default function StoriesBar({
  meUsername,
  stories = [],
  className = "",
  onDeleteStory,
  onOpen,
}: StoriesBarProps) {
  return (
    <div
      className={`storiesBar ${className}`}
      role="list"
      aria-label="Stories"
      /* ensure the bar receives clicks even if a parent set pointer-events:none */
      style={{ pointerEvents: "auto" }}
    >
      {/* Add story */}
      <Link
        to="/stories/new"
        className="story add"
        role="listitem"
        aria-label="Add story"
      >
        <span className="storyRing">
          <img src={PLACEHOLDER} alt="" className="avatar lg" loading="lazy" />
          <span className="addBadge" aria-hidden>
            +
          </span>
        </span>
        <span className="tiny muted">{meUsername || "You"}</span>
      </Link>

      {/* Stories */}
      {stories.map((raw) => {
        const id = String(raw.id); // normalize to string
        const username = raw.username || "story";
        const seen = !!raw.seen;
        const thumb = pickThumb(raw);

        // Wrapper must be positioned for absolute delete icon
        const Wrap: React.CSSProperties = { position: "relative" };

        const StoryInner = (
          <>
            <span className="storyRing">
              <img
                src={thumb}
                alt={`${username}'s avatar`}
                className="avatar lg"
                loading="lazy"
                decoding="async"
              />
            </span>
            <span className="tiny">{username}</span>
          </>
        );

        return (
          <div key={id} className="storyWrap" style={Wrap}>
            {onOpen ? (
              <button
                type="button"
                className={`story ${seen ? "seen" : ""}`}
                role="listitem"
                aria-label={`${username}'s story`}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(id);
                }}
                // buttons shouldn’t be hidden by overlays consuming clicks
                style={{ pointerEvents: "auto" }}
              >
                {StoryInner}
              </button>
            ) : (
              <Link
                to={`/stories/${encodeURIComponent(id)}`}
                className={`story ${seen ? "seen" : ""}`}
                role="listitem"
                aria-label={`${username}'s story`}
                onClick={(e) => {
                  // don’t let parent overlays swallow this
                  e.stopPropagation();
                }}
                style={{ pointerEvents: "auto" }}
              >
                {StoryInner}
              </Link>
            )}

            {onDeleteStory ? (
              <button
                type="button"
                className="tinyBtn danger"
                title="Delete story"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onDeleteStory(id);
                }}
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  fontSize: "0.8rem",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  // keep it above the ring image
                  zIndex: 2,
                  pointerEvents: "auto",
                }}
              >
                🗑️
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

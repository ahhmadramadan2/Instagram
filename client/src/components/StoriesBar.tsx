import { Link } from "react-router-dom";

export type Story = {
  id: string;
  userId: string;
  username: string;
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
};

const placeholder: string = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

function pickThumb(s: Story): string {
  return (
    s.avatarUrl ||
    s.mediaUrl ||
    s.imageUrl ||
    (typeof s.url === "string" ? s.url : "") ||
    placeholder
  );
}

export default function StoriesBar({
  meUsername,
  stories = [],
  className = "",
  onDeleteStory,
}: StoriesBarProps) {
  return (
    <div className={`storiesBar ${className}`} role="list" aria-label="Stories">
      {/* Add story circle */}
      <Link
        to="/stories/new"
        className="story add"
        role="listitem"
        aria-label="Add story"
      >
        <span className="storyRing">
          <img src={placeholder} alt="" className="avatar lg" loading="lazy" />
          <span className="addBadge" aria-hidden>
            +
          </span>
        </span>
        <span className="tiny muted">{meUsername || "You"}</span>
      </Link>

      {/* Render each story */}
      {stories.map((s) => (
        <div key={s.id} className={`storyWrap`}>
          <Link
            to={`/stories/${s.id}`}
            className={`story ${s.seen ? "seen" : ""}`}
            role="listitem"
            aria-label={`${s.username}'s story`}
          >
            <span className="storyRing">
              <img
                src={pickThumb(s)}
                alt={`${s.username}'s avatar`}
                className="avatar lg"
                loading="lazy"
                decoding="async"
              />
            </span>
            <span className="tiny">{s.username}</span>
          </Link>

          {/* Optional delete button per story */}
          {onDeleteStory ? (
            <button
              type="button"
              className="tinyBtn danger"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onDeleteStory(s.id);
              }}
              title="Delete story"
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                fontSize: "0.8rem",
                background: "transparent",
                border: "none",
                cursor: "pointer",
              }}
            >
              🗑️
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

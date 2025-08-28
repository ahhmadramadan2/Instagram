import { Link, useNavigate } from "react-router-dom";
import StoriesBar, { Story } from "../components/StoriesBar";
import MediaCarousel from "./MediaCarousel";

type User = { id: string; username: string; name?: string };

type Post = {
  id: string;
  authorId: string;
  imageUrls: string[];
  imageCaptions?: (string | undefined)[];
  caption?: string;
  liked?: boolean;
  saved?: boolean;
  likes?: number;
  createdAt: number;
};

type HomeProps = {
  me: User;
  posts: Post[];
  stories?: Story[];
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onDeleteStory: (id: string) => void;
  onDeletePost: (id: string) => void;
};

export default function Home({
  me,
  posts,
  stories = [],
  onToggleLike,
  onToggleSave,
  onDeleteStory,
  onDeletePost,
}: HomeProps) {
  const navigate = useNavigate();

  const handleShare = async (postId: string) => {
    const url = `${window.location.origin}/p/${postId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Check this post", url });
      } else {
        await navigator.clipboard.writeText(url);
        alert("Post link copied!");
      }
    } catch {}
  };

  return (
    <div className="home">
      <div>
        {/* Stories bar goes above the feed */}
        <StoriesBar
          meUsername={me.username}
          stories={stories}
          onDeleteStory={onDeleteStory}
        />

        <div className="feedGrid">
          {posts.length === 0 ? (
            <div className="empty">
              No posts yet. Click “+ Create” to add one.
            </div>
          ) : (
            posts.map((p) => (
              <article key={p.id} className="card">
                <Link
                  to={`/p/${p.id}`}
                  className="cardImgWrap"
                  aria-label="Open post"
                >
                  <MediaCarousel
                    media={p.imageUrls}
                    captions={p.imageCaptions}
                  />
                </Link>

                <div className="cardHeader">
                  <Link
                    to={`/u/${me.id}`}
                    className="avatarLink"
                    aria-label="Open profile"
                  >
                    <span className="avatar sm" aria-hidden />
                  </Link>
                  <div className="metaUser">
                    <Link to={`/u/${me.id}`} className="boldSmall">
                      {me.username}
                    </Link>
                    <span className="muted tiny">
                      {new Date(p.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                <div className="cardActions">
                  <div>
                    <button
                      className="iconBtn"
                      aria-label={p.liked ? "unlike" : "like"}
                      onClick={() => onToggleLike(p.id)}
                    >
                      {p.liked ? "❤️" : "🤍"}
                    </button>

                    <Link
                      to={`/p/${p.id}#comments`}
                      className="iconBtn"
                      aria-label="comment"
                    >
                      💬
                    </Link>

                    <button
                      className="iconBtn"
                      aria-label="share"
                      onClick={() => handleShare(p.id)}
                    >
                      📤
                    </button>

                    <button
                      className="iconBtn"
                      aria-label="delete post"
                      onClick={() => {
                        if (confirm("Delete this post?")) onDeletePost(p.id);
                      }}
                      title="Delete post"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div className="likes">
                  {(p.likes || 0).toLocaleString()} likes
                </div>

                <div className="caption">
                  <Link to={`/u/${me.id}`} className="boldSmall">
                    {me.username}
                  </Link>{" "}
                  {p.caption}
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      <aside className="rightRail">
        <div className="meRow">
          <span className="avatar md" aria-hidden />
          <div>
            <div className="boldSmall">{me.username}</div>
            <div className="muted tiny">{me.name}</div>
          </div>
          <button className="pill ml" onClick={() => navigate("/switch")}>
            Switch
          </button>
        </div>
      </aside>
    </div>
  );
}

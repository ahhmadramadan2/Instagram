// src/App.jsx
import React, { useCallback, useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Reels from "./pages/Reels";
import Messages from "./pages/Messages";
import Notifications from "./pages/Notifications";
import Create from "./pages/Create";
import Next from "./pages/Next";
import "./App.css";
import CreateStoryPage from "./pages/Createstory";
import StoryViewer from "./pages/StoryViewer";
import Search from "./pages/Search";
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080/api",
});






// ---------------- Helpers ----------------
function guessMediaType(url) {
  if (typeof url !== "string") return "image";
  if (
    url.startsWith("data:video") ||
    url.endsWith(".mp4") ||
    url.endsWith(".webm") ||
    url.endsWith(".ogg")
  ) {
    return "video";
  }
  return "image";
}

function normalizeStory(s) {
  const mediaUrl = s?.mediaUrl ?? s?.imageUrl ?? s?.url ?? "";
  const mediaType = s?.mediaType ?? guessMediaType(mediaUrl);

  return {
    ...s,
    id: String(s.id),
    mediaUrl,
    mediaType,
  };
}

function fileOrBlobToDataURL(fileOrBlob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = reject;
    r.readAsDataURL(fileOrBlob);
  });
}

async function toDataUrl(input) {
  if (typeof input === "string" && input.startsWith("data:")) return input;

  if (typeof input === "string" && input.startsWith("blob:")) {
    const resp = await fetch(input);
    const blob = await resp.blob();
    return fileOrBlobToDataURL(blob);
  }

  if (typeof File !== "undefined" && input instanceof File) {
    return fileOrBlobToDataURL(input);
  }
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    return fileOrBlobToDataURL(input);
  }

  if (typeof input === "string") return input;

  return "";
}

function Shell({ children }) {
  return (
    <div className="app">
      <div className="layout">
        <Sidebar />
        <main className="main">{children}</main>
      </div>
    </div>
  );
}

// ---------------- Main App ----------------
export default function App() {
  const [me] = useState({ id: "u_me", username: "you", name: "You" });

  // --------- POSTS / FEED ----------
  const [posts, setPosts] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [feedError, setFeedError] = useState("");

  const normalizePost = (p) => ({
    ...p,
    likes: typeof p.likesCount === "number" ? p.likesCount : p.likes ?? 0,
  });

  const loadFeed = useCallback(async (page = 1) => {
    try {
      setLoadingFeed(true);
      setFeedError("");
      const { data } = await api.get(`/feed`, {
        params: { page, pageSize: 10 },
      });
      const items = Array.isArray(data?.items)
        ? data.items.map(normalizePost)
        : [];
      setPosts(items);
    } catch (e) {
      console.error(e);
      setFeedError("Failed to load feed");
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const deletePost = useCallback(async (id) => {
    try {
      await api.delete(`/posts/${id}`);
      setPosts((ps) => ps.filter((p) => p.id !== id));
    } catch (e) {
      console.error(e);
      alert("Failed to delete post.");
    }
  }, []);

  const handleShare = useCallback(
    async (imageUrls, textOrCaptions, maybeCaption) => {
      const caption = Array.isArray(textOrCaptions)
        ? maybeCaption
        : textOrCaptions;
      try {
        await api.post("/posts", { imageUrls, caption: caption || "" });
        await loadFeed();
      } catch (e) {
        console.error(e);
        alert("Failed to share post.");
      }
    },
    [loadFeed]
  );

  const toggleLike = useCallback(async (id) => {
    try {
      const { data } = await api.post(`/posts/${id}/like`);
      setPosts((ps) =>
        ps.map((p) =>
          p.id === id
            ? {
                ...p,
                liked: !!data?.liked,
                likes:
                  typeof data?.likesCount === "number"
                    ? data.likesCount
                    : (p.likes ?? 0) + (p.liked ? -1 : 1),
              }
            : p
        )
      );
    } catch (e) {
      console.error(e);
      alert("Failed to like post.");
    }
  }, []);

  const toggleSave = useCallback((id) => {
    setPosts((ps) =>
      ps.map((p) => (p.id === id ? { ...p, saved: !p.saved } : p))
    );
  }, []);

  // --------- STORIES ----------
  const [stories, setStories] = useState([]);
  const [storiesError, setStoriesError] = useState("");

  const loadStories = useCallback(async () => {
    try {
      setStoriesError("");
      const { data } = await api.get(`/stories`);
      const arr = Array.isArray(data) ? data.map(normalizeStory) : [];
      setStories(arr);
    } catch (e) {
      console.error(e);
      setStoriesError("Failed to load stories");
    }
  }, []);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const addStory = useCallback(async (arg) => {
    try {
      const raw =
        arg?.imageUrl ?? arg?.url ?? (arg?.target?.files?.[0] ?? null) ?? arg;

      const imageUrl = await toDataUrl(raw);
      if (!imageUrl || typeof imageUrl !== "string")
        throw new Error("Bad story imageUrl");

      const { data } = await api.post(`/stories`, { imageUrl });
      setStories((s) => [normalizeStory(data), ...s]);
      return data?.id;
    } catch (e) {
      console.error(e);
      alert("Failed to add story.");
      return null;
    }
  }, []);

  const deleteStory = useCallback(async (id) => {
    try {
      await api.delete(`/stories/${id}`);
      setStories((s) => s.filter((st) => st.id !== id));
    } catch (e) {
      console.error(e);
      alert("Failed to delete story.");
    }
  }, []);

  const markStorySeen = useCallback((id) => {
    setStories((s) =>
      s.map((st) => (st.id === id ? { ...st, seen: true } : st))
    );
  }, []);

  // --------- ROUTES ----------
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/logout" element={<Next />} />

      <Route
        path="/home"
        element={
          <Shell>
            <Home
              me={me}
              posts={posts}
              stories={stories}
              loadingFeed={loadingFeed}
              feedError={feedError}
              storiesError={storiesError}
              onToggleLike={toggleLike}
              onToggleSave={toggleSave}
              onDeleteStory={deleteStory}
              onDeletePost={deletePost}
            />
          </Shell>
        }
      />

      <Route
        path="/create"
        element={
          <Shell>
            <Create onShare={handleShare} />
          </Shell>
        }
      />

      <Route
        path="/stories/new"
        element={
          <Shell>
            <CreateStoryPage me={me} onAddStory={addStory} />
          </Shell>
        }
      />

      <Route
        path="/stories/:storyId"
        element={
          <Shell>
            <StoryViewer
              stories={stories}
              onSeen={markStorySeen}
              onDeleteStory={deleteStory}
            />
          </Shell>
        }
      />

      <Route
        path="/explore"
        element={
          <Shell>
            <Explore />
          </Shell>
        }
      />
      <Route
        path="/reels"
        element={
          <Shell>
            <Reels />
          </Shell>
        }
      />
      <Route
        path="/search"
        element={
          <Shell>
            <Search />
          </Shell>
        }
      />
      <Route
        path="/messages"
        element={
          <Shell>
            <Messages />
          </Shell>
        }
      />
      <Route
        path="/notifications"
        element={
          <Shell>
            <Notifications />
          </Shell>
        }
      />
      <Route
        path="*"
        element={
          <Shell>
            <div className="empty">Not Found</div>
          </Shell>
        }
      />
    </Routes>
  );
}

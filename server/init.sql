-- USERS
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,                            -- simple INT id (works with your code)
  username       VARCHAR(50)  UNIQUE NOT NULL,
  email          VARCHAR(100) UNIQUE NOT NULL,
  password_hash  TEXT         NOT NULL,
  avatar_url     TEXT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- POSTS
CREATE TABLE IF NOT EXISTS posts (
  id              SERIAL PRIMARY KEY,
  author_id       INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  caption         TEXT,
  image_urls      TEXT[]      NOT NULL DEFAULT '{}',
  image_captions  TEXT[]      NOT NULL DEFAULT '{}',
  likes_count     INT         NOT NULL DEFAULT 0,
  comments_count  INT         NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- STORIES
CREATE TABLE IF NOT EXISTS stories (
  id          SERIAL PRIMARY KEY,
  author_id   INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  image_url   TEXT        NOT NULL,
  caption     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL
);

-- Helpful indexes (optional)
CREATE INDEX IF NOT EXISTS idx_posts_author_created
  ON posts (author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stories_expiring
  ON stories (expires_at);

-- NOTE: post_likes is auto-created by your server (as TEXT columns) if missing.

export type User = { id: string; username: string; name?: string };

export type Post = {
  id: string;
  authorId: string;
  imageUrl: string;
  caption?: string;
  liked?: boolean;
  saved?: boolean;
  likes?: number;
  createdAt: number;

};

export type Story = {
  id: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  mediaUrl: string;
  mediaType?: "image" | "video";
  text?: string;
  seen?: boolean;
  createdAt: number;
  durationMs?: number;
  url?: string;
};

export type Toggle = (id: string) => void;

// src/api.ts
const API = "http://localhost:8080";

// ---------- AUTH ----------
export async function login(identifier: string, password: string) {
  const r = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.error || `Login failed (${r.status})`);
  }
  const data = await r.json();
  localStorage.setItem("token", data.token);
  localStorage.setItem("me", JSON.stringify(data.user));
  return data.user;
}

// Always return a plain object — avoids union type headaches
export function authHeader(): Record<string, string> {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

// ---------- HELPERS ----------
async function safeJson(r: Response) {
  try {
    return await r.json();
  } catch {
    return null;
  }
}

// ---------- FEED ----------
export async function getFeed(page = 1, pageSize = 10) {
  const r = await fetch(`${API}/api/feed?page=${page}&pageSize=${pageSize}`, {
    headers: { ...authHeader() },
    credentials: "include",
  });
  if (!r.ok) throw new Error(`feed error ${r.status}`);
  return safeJson(r);
}

// ---------- STORIES ----------
export async function getStories() {
  const r = await fetch(`${API}/api/stories`, {
    headers: { ...authHeader() },
    credentials: "include",
  });
  if (!r.ok) throw new Error(`stories error ${r.status}`);
  return safeJson(r);
}

export async function postStory(body: { imageUrl: string }) {
  const r = await fetch(`${API}/api/stories`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader() },
    body: JSON.stringify(body),
    credentials: "include",
  });
  if (!r.ok) throw new Error(`upload error ${r.status}`);
  return safeJson(r);
}

export async function deleteStory(id: string) {
  const r = await fetch(`${API}/api/stories/${id}`, {
    method: "DELETE",
    headers: { ...authHeader() },
    credentials: "include",
  });
  if (!r.ok) throw new Error(`delete error ${r.status}`);
  return safeJson(r);
}


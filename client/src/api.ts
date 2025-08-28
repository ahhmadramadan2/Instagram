// src/api.ts
export async function login(identifier: string, password: string) {
  const r = await fetch("http://localhost:8080/api/auth/login", {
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



export function authHeader() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function safeJson(r: Response) {
  try {
    return await r.json();
  } catch {
    return null;
  }
}

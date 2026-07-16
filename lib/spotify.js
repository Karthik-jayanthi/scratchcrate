export const STORAGE_SPOTIFY_CONFIG = "scratchcrate_spotify_config";
export const STORAGE_SPOTIFY_TOKENS = "scratchcrate_spotify_tokens";
export const SPOTIFY_SCOPES = "user-read-currently-playing user-read-playback-state";

export function loadSpotifyConfig() {
  if (typeof window === "undefined") return { clientId: "", redirectUri: "" };
  try {
    const raw = localStorage.getItem(STORAGE_SPOTIFY_CONFIG);
    return raw ? JSON.parse(raw) : { clientId: "", redirectUri: window.location.origin + window.location.pathname };
  } catch {
    return { clientId: "", redirectUri: window.location.origin + window.location.pathname };
  }
}

export function saveSpotifyConfig(config) {
  localStorage.setItem(STORAGE_SPOTIFY_CONFIG, JSON.stringify(config));
}

export function loadSpotifyTokens() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_SPOTIFY_TOKENS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSpotifyTokens(tokens) {
  localStorage.setItem(STORAGE_SPOTIFY_TOKENS, JSON.stringify(tokens));
}

export function clearSpotifyTokens() {
  localStorage.removeItem(STORAGE_SPOTIFY_TOKENS);
}

export function randomString(length) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export async function pkceChallenge(verifier) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export async function beginSpotifyLogin(config) {
  const verifier = randomString(64);
  sessionStorage.setItem("sc_pkce_verifier", verifier);
  const challenge = await pkceChallenge(verifier);
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    scope: SPOTIFY_SCOPES,
    redirect_uri: config.redirectUri,
    code_challenge_method: "S256",
    code_challenge: challenge,
  });
  window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export async function exchangeSpotifyCode(code, config) {
  const verifier = sessionStorage.getItem("sc_pkce_verifier");
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: config.redirectUri,
    client_id: config.clientId,
    code_verifier: verifier,
  });
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) throw new Error("Spotify token exchange failed");
  const data = await res.json();
  return { accessToken: data.access_token, refreshToken: data.refresh_token, expiresAt: Date.now() + data.expires_in * 1000 };
}

export async function refreshSpotifyToken(refreshToken, config) {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: config.clientId,
  });
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) throw new Error("Spotify token refresh failed");
  const data = await res.json();
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

export async function getValidSpotifyToken(config) {
  let tokens = loadSpotifyTokens();
  if (!tokens) return null;
  if (Date.now() > tokens.expiresAt - 30000) {
    tokens = await refreshSpotifyToken(tokens.refreshToken, config);
    saveSpotifyTokens(tokens);
  }
  return tokens.accessToken;
}

export async function searchSpotifyAlbum(accessToken, name, artist) {
  const q = encodeURIComponent(`album:${name} artist:${artist}`);
  const res = await fetch(`https://api.spotify.com/v1/search?q=${q}&type=album&limit=1`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const item = data.albums?.items?.[0];
  if (!item) return null;
  return {
    spotifyId: item.id,
    coverUrl: item.images?.[0]?.url || null,
    spotifyUrl: item.external_urls?.spotify || null,
    totalTracks: item.total_tracks,
  };
}

export async function fetchCurrentlyPlaying(accessToken) {
  const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 204 || !res.ok) return null;
  return res.json();
}


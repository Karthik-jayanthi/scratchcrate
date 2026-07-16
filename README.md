# ScratchCrate

Scratch one card a day, discover a hip-hop or rap album, and get locked in until
you actually finish it.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Connecting Spotify

Live listening sync uses Spotify's PKCE OAuth flow, so no client secret is
ever stored. To connect it:

1. Go to https://developer.spotify.com/dashboard and create an app.
2. Add a Redirect URI matching wherever you're running this:
   - Local dev: `http://127.0.0.1:3000`
   - Production: `https://your-deployed-domain.com`
3. Copy the app's Client ID.
4. In ScratchCrate, go to Profile → Spotify, paste the Client ID, and connect.

Once connected, ScratchCrate polls Spotify's "currently playing" endpoint
while an album is locked, matches played tracks against that album, and
shows a live progress bar. You still confirm completion yourself with
"I Finished Listening" — the Spotify data is a nudge, not an auto-finish.

## Deploying

This is a standard Next.js app, so it deploys to Vercel with no extra config:

```bash
npx vercel
```

Remember to add the deployed URL as a Redirect URI in your Spotify app
settings after deploying.

## Project structure

```
app/            Next.js App Router entry (layout, page, global styles)
components/     ScratchCrateApp.jsx — all UI components
lib/albums.js   Album catalog + leaderboard sample data
lib/storage.js  Daily state persistence (streak, history, locking)
lib/spotify.js  Spotify PKCE auth + Web API helpers
lib/format.js   Small formatting utilities
```

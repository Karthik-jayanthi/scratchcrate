"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flame, Trophy, Disc3, Clock, Music2, User, LayoutDashboard, History as HistoryIcon,
  Star, Check, Play, ExternalLink, Lock, LogOut, Menu, Sparkles,
  TrendingUp, Award, Headphones, Users, ThumbsUp, RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { ALBUMS } from "../lib/albums";
import {
  STORAGE_USER, DAY_MS, defaultState, loadState, saveState, pickAlbum,
} from "../lib/storage";
import { formatDuration, timeUntil, formatMs } from "../lib/format";
import {
  loadSpotifyConfig, saveSpotifyConfig, loadSpotifyTokens, saveSpotifyTokens,
  clearSpotifyTokens, beginSpotifyLogin, exchangeSpotifyCode, getValidSpotifyToken,
  searchSpotifyAlbum, fetchCurrentlyPlaying,
} from "../lib/spotify";

function AnimatedBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none" style={{ backgroundColor: "#07050f" }}>
      <motion.div
        className="absolute rounded-full bg-purple-600"
        style={{ top: "-10rem", left: "-10rem", width: "36rem", height: "36rem", filter: "blur(120px)", opacity: 0.25 }}
        animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute rounded-full bg-blue-600"
        style={{ top: "33%", right: "-10rem", width: "32rem", height: "32rem", filter: "blur(120px)", opacity: 0.25 }}
        animate={{ x: [0, -50, 0], y: [0, 60, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute rounded-full bg-fuchsia-600"
        style={{ bottom: 0, left: "25%", width: "28rem", height: "28rem", filter: "blur(120px)", opacity: 0.12 }}
        animate={{ x: [0, 40, 0], y: [0, -30, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      />
      <div
        className="absolute inset-0"
        style={{
          opacity: 0.03,
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}

function GlassCard({ children, className = "", ...rest }) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

function AlbumCover({ album, size = 160, coverUrl = null }) {
  if (coverUrl) {
    return (
      <img
        src={coverUrl}
        alt={album.name}
        width={size}
        height={size}
        className="rounded-xl object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="relative rounded-xl overflow-hidden shrink-0 flex items-center justify-center"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, hsl(${album.hue} 80% 45%), hsl(${album.hue + 40} 70% 20%))`,
      }}
    >
      <div className="absolute inset-0 bg-black/20" />
      <Disc3 className="text-white/25" style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={1} />
      <div className="absolute bottom-2 left-2 right-2 text-center">
        <p className="text-white/90 text-xs font-semibold leading-tight line-clamp-2 drop-shadow">
          {album.name}
        </p>
      </div>
    </div>
  );
}

function SignInScreen({ onSignIn }) {
  const [name, setName] = useState("");
  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <GlassCard className="w-80 sm:w-96 p-8 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center mb-5"
            style={{ boxShadow: "0 0 30px rgba(147,51,234,0.4)" }}
          >
            <Disc3 className="text-white" size={28} />
          </motion.div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">ScratchCrate</h1>
          <p className="text-white/50 text-sm mt-2 mb-6">
            One album a day. Scratch it, hear it, finish it.
          </p>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && name.trim() && onSignIn(name.trim())}
            placeholder="Enter your name"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 outline-none focus:border-purple-400/60 focus:ring-2 focus:ring-purple-500/20 transition-all"
          />
          <button
            onClick={() => name.trim() && onSignIn(name.trim())}
            disabled={!name.trim()}
            className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 active:scale-95 transition-all"
            style={{ boxShadow: "0 0 24px rgba(147,51,234,0.25)" }}
          >
            Enter the crate
          </button>
          <p className="text-white/25 text-xs mt-4">No email. No password. Just your name.</p>
        </GlassCard>
      </motion.div>
    </div>
  );
}

function SpotifyGateScreen({ config, connecting, onConnect, onConfigChange, onLogout }) {
  const [clientId, setClientId] = useState(config.clientId);

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <GlassCard className="w-80 sm:w-96 p-8 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center mb-5"
            style={{ boxShadow: "0 0 30px rgba(16,185,129,0.4)" }}
          >
            <Music2 className="text-white" size={26} />
          </motion.div>
          <h1 className="text-xl font-semibold text-white tracking-tight">Connect Spotify to continue</h1>
          <p className="text-white/50 text-sm mt-2 mb-6">
            ScratchCrate tracks your listening through Spotify, so it's connected once up front instead of
            asked for later — that's what makes the streak and progress tracking actually work.
          </p>
          <div className="space-y-2 text-left">
            <input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="Spotify Client ID"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 outline-none focus:border-green-400/60 focus:ring-2 focus:ring-green-500/20 transition-all"
            />
            <p className="text-white/25 text-xs">
              Redirect URI to whitelist in your Spotify Developer Dashboard:
              <br />
              <span className="text-white/40 break-all">{config.redirectUri}</span>
            </p>
          </div>
          <button
            onClick={() => {
              onConfigChange({ ...config, clientId });
              onConnect({ ...config, clientId });
            }}
            disabled={!clientId.trim() || connecting}
            className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
            style={{ boxShadow: "0 0 24px rgba(16,185,129,0.3)" }}
          >
            {connecting ? <RefreshCw size={15} className="animate-spin" /> : <Music2 size={15} />}
            Connect Spotify
          </button>
          <button onClick={onLogout} className="mt-4 text-white/25 text-xs hover:text-white/50 transition-colors">
            Sign out and use a different name
          </button>
        </GlassCard>
      </motion.div>
    </div>
  );
}

function ScratchCard({ album, coverUrl, onRevealed }) {
  const canvasRef = useRef(null);
  const [revealPct, setRevealPct] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [burst, setBurst] = useState(false);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#4c3d73");
    grad.addColorStop(0.5, "#2a2145");
    grad.addColorStop(1, "#180f2e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 7;
    for (let x = -h; x < w + h; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }

    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.15})`;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, Math.random() * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = "700 13px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.textAlign = "center";
    ctx.fillText("✦ SCRATCH TO REVEAL ✦", w / 2, h / 2);

    setRevealPct(0);
    setRevealed(false);
  }, [album.id]);

  const scratchAt = useCallback((x, y) => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();
  }, []);

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const point = e.touches ? e.touches[0] : e;
    return {
      x: ((point.clientX - rect.left) / rect.width) * canvasRef.current.width,
      y: ((point.clientY - rect.top) / rect.height) * canvasRef.current.height,
    };
  };

  const computePercent = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const total = data.length / 4;
    for (let i = 3; i < data.length; i += 40) {
      if (data[i] === 0) cleared++;
    }
    return cleared / (total / 10);
  };

  const scratchAndCheck = (e) => {
    if (revealed) return;
    const { x, y } = getPos(e);
    scratchAt(x, y);
    const pct = computePercent();
    setRevealPct(pct);
    if (pct >= 0.5) {
      setRevealed(true);
      setBurst(true);
      setTimeout(() => setBurst(false), 900);
      onRevealed();
    }
  };

  const startDrawing = (e) => {
    drawing.current = true;
    scratchAndCheck(e);
  };
  const stopDrawing = () => (drawing.current = false);
  const handleMove = (e) => {
    if (drawing.current) scratchAndCheck(e);
  };
  const handleTouchStart = (e) => {
    e.preventDefault();
    startDrawing(e);
  };
  const handleTouchMove = (e) => {
    e.preventDefault();
    handleMove(e);
  };

  return (
    <div className="relative w-64 h-64 mx-auto select-none">
      <motion.div
        className="absolute -inset-3 rounded-3xl"
        style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.45), rgba(59,130,246,0.45))", filter: "blur(22px)" }}
        animate={{ opacity: [0.35, 0.7, 0.35] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="absolute inset-0 rounded-2xl overflow-hidden ring-1 ring-white/10">
        <AlbumCover album={album} size={256} coverUrl={coverUrl} />
      </div>
      <canvas
        ref={canvasRef}
        width={256}
        height={256}
        className={`absolute inset-0 rounded-2xl transition-opacity duration-700 ${
          revealed ? "opacity-0 pointer-events-none" : "opacity-100 cursor-pointer"
        }`}
        style={{ touchAction: "none" }}
        onMouseDown={startDrawing}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onMouseMove={handleMove}
        onTouchStart={handleTouchStart}
        onTouchEnd={stopDrawing}
        onTouchMove={handleTouchMove}
      />
      {!revealed && (
        <motion.div
          className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{
            background: "linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.16) 50%, transparent 80%)",
            backgroundSize: "200% 200%",
          }}
          animate={{ backgroundPosition: ["0% 0%", "100% 100%"] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
        />
      )}
      <AnimatePresence>
        {burst && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {[...Array(10)].map((_, i) => {
              const angle = (i / 10) * Math.PI * 2;
              return (
                <motion.span
                  key={i}
                  className="absolute text-purple-300"
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.5 }}
                  animate={{ x: Math.cos(angle) * 100, y: Math.sin(angle) * 100, opacity: 0, scale: 1.3 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                >
                  <Sparkles size={16} />
                </motion.span>
              );
            })}
          </div>
        )}
      </AnimatePresence>
      {!revealed && (
        <div className="absolute -bottom-9 left-0 right-0 text-center">
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-purple-500 to-blue-500"
              animate={{ width: `${Math.min(100, revealPct * 100)}%` }}
              transition={{ duration: 0.15 }}
            />
          </div>
          <p className="text-white/30 text-xs mt-2">{Math.min(100, Math.round(revealPct * 100))}% scratched</p>
        </div>
      )}
    </div>
  );
}

function StreamButton({ icon, label, colorClass }) {
  return (
    <button
      className={`flex items-center justify-center gap-2 flex-1 py-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors text-sm text-white/80 ${colorClass}`}
    >
      {icon}
      {label}
      <ExternalLink size={12} className="opacity-50" />
    </button>
  );
}

function AlbumRevealCard({
  album, coverUrl, spotifyUrl, locked, spotifyConnected, playedCount, totalTracks,
  autoDetected, nowPlaying, mismatch, listeningStarted, onStartListening, onFinish,
}) {
  const trackTotal = totalTracks || album.tracks;
  const progressPct = spotifyConnected ? Math.min(100, Math.round((playedCount / trackTotal) * 100)) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
    >
      <GlassCard className="p-6 w-full max-w-md mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="flex items-center gap-1.5 text-purple-300 text-xs font-medium mb-3"
        >
          <Sparkles size={13} /> Today's crate, revealed
          {listeningStarted && (
            <span className="ml-auto flex items-center gap-1.5 text-emerald-400">
              <motion.span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              />
              Listening
            </span>
          )}
        </motion.div>
        <div className="flex gap-5">
          <motion.div initial={{ rotate: -4, scale: 0.9 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.1, type: "spring" }}>
            <AlbumCover album={album} size={104} coverUrl={coverUrl} />
          </motion.div>
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-semibold text-lg leading-tight truncate">{album.name}</h3>
            <p className="text-white/60 text-sm mt-0.5">{album.artist}</p>
            <div className="flex items-center gap-3 mt-2 text-xs text-white/40">
              <span>{album.year}</span>
              <span>·</span>
              <span>{trackTotal} tracks</span>
              <span>·</span>
              <span>{formatDuration(album.duration)}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <StreamButton icon={<Music2 size={13} />} label="Apple" />
          <StreamButton icon={<Headphones size={13} />} label="YT Music" />
        </div>

        {!listeningStarted ? (
          <>
            <a
              href={spotifyUrl || "https://open.spotify.com"}
              target="_blank"
              rel="noreferrer"
              onClick={onStartListening}
              className="mt-3 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:brightness-110 active:scale-95 transition-all"
              style={{ boxShadow: "0 0 24px rgba(16,185,129,0.3)" }}
            >
              <Play size={16} /> Open Spotify & Start Listening
            </a>
            <button
              onClick={onFinish}
              className="mt-2 w-full text-center text-white/30 text-xs py-1 hover:text-white/60 transition-colors"
            >
              Already listened elsewhere? Mark as finished
            </button>
          </>
        ) : (
          <>
            {spotifyConnected && (
              <div className="mt-4">
                {nowPlaying ? (
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs text-white/50 mb-1.5">
                      <span className="flex items-center gap-1.5 truncate">
                        <motion.span
                          className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0"
                          animate={{ opacity: [1, 0.3, 1] }}
                          transition={{ duration: 1, repeat: Infinity }}
                        />
                        Now playing: {nowPlaying.trackName}
                      </span>
                      <span className="shrink-0 ml-2">
                        {formatMs(nowPlaying.progressMs)} / {formatMs(nowPlaying.durationMs)}
                      </span>
                    </div>
                    <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-green-400"
                        animate={{ width: `${Math.min(100, (nowPlaying.progressMs / nowPlaying.durationMs) * 100)}%` }}
                        transition={{ duration: 0.4 }}
                      />
                    </div>
                  </div>
                ) : mismatch ? (
                  <p className="text-white/30 text-xs mb-3">
                    Spotify shows something else playing right now — open this album there to sync progress.
                  </p>
                ) : (
                  <p className="text-white/30 text-xs mb-3">Hit play on Spotify to start tracking progress live.</p>
                )}
                <div className="flex items-center justify-between text-xs text-white/40 mb-1.5">
                  <span>Album completion</span>
                  <span>{playedCount}/{trackTotal} tracks</span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-green-500 to-emerald-400"
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
                {autoDetected && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-emerald-400 text-xs mt-2 flex items-center gap-1.5"
                  >
                    <Check size={13} /> Spotify shows you've played the whole album
                  </motion.p>
                )}
              </div>
            )}
            <button
              onClick={onFinish}
              className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
              style={{ boxShadow: "0 0 24px rgba(147,51,234,0.25)" }}
            >
              <Check size={16} /> I Finished Listening
            </button>
            <a
              href={spotifyUrl || "https://open.spotify.com"}
              target="_blank"
              rel="noreferrer"
              className="mt-2 w-full text-center text-white/30 text-xs py-1 hover:text-white/60 transition-colors block"
            >
              Reopen in Spotify
            </a>
          </>
        )}

        {!locked && (
          <div className="mt-5 flex items-center justify-center gap-2 text-white/30 text-xs py-2">
            <Lock size={12} /> Locked until you finish this album
          </div>
        )}
      </GlassCard>
    </motion.div>
  );
}

function ConfirmModal({ open, onConfirm, onCancel }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
          >
            <GlassCard className="p-6 w-80 text-center">
              <p className="text-white font-medium">Did you actually finish the album?</p>
              <p className="text-white/40 text-xs mt-1">Be honest — it's just for your own streak.</p>
              <div className="flex gap-3 mt-5">
                <button
                  onClick={onCancel}
                  className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/70 hover:bg-white/5 transition-colors"
                >
                  Not yet
                </button>
                <button
                  onClick={onConfirm}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:brightness-110 transition-all"
                >
                  Yes, done
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function RatingModal({ open, album, onSubmit }) {
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState("");
  useEffect(() => {
    if (open) {
      setRating(0);
      setNotes("");
    }
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
            <GlassCard className="p-6 w-80">
              <p className="text-white/50 text-xs">Nice one 🔥</p>
              <p className="text-white font-medium mt-0.5">Rate {album?.name}</p>
              <div className="flex justify-center gap-1.5 mt-4">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setRating(n)}>
                    <Star
                      size={26}
                      className={n <= rating ? "text-yellow-400 fill-yellow-400" : "text-white/20"}
                    />
                  </button>
                ))}
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any notes? (optional)"
                rows={3}
                className="w-full mt-4 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-white/30 outline-none focus:border-purple-400/60 resize-none"
              />
              <button
                onClick={() => onSubmit(rating, notes)}
                className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium hover:brightness-110 transition-all"
              >
                Save to history
              </button>
            </GlassCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function StatCard({ icon, label, value, sub }) {
  return (
    <GlassCard className="p-4 flex items-center gap-3 hover:border-purple-400/30 transition-colors">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center text-purple-300 shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-white text-lg font-semibold leading-tight">{value}</p>
        <p className="text-white/40 text-xs truncate">{label}{sub ? ` · ${sub}` : ""}</p>
      </div>
    </GlassCard>
  );
}

function CountdownCard({ target }) {
  const [t, setT] = useState(timeUntil(target));
  useEffect(() => {
    const id = setInterval(() => setT(timeUntil(target)), 1000);
    return () => clearInterval(id);
  }, [target]);
  return (
    <GlassCard className="p-5 text-center">
      <p className="text-white/40 text-xs mb-2">Next scratch card unlocks in</p>
      <div className="flex justify-center gap-3 font-mono">
        {[["h", t.h], ["m", t.m], ["s", t.s]].map(([label, val]) => (
          <div key={label} className="flex flex-col items-center">
            <span className="text-2xl text-white font-semibold tabular-nums">{String(val).padStart(2, "0")}</span>
            <span className="text-white/30 text-xs uppercase">{label}</span>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

function Sidebar({ view, setView, user, onLogout, mobileOpen, setMobileOpen }) {
  const items = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} /> },
    { id: "history", label: "History", icon: <HistoryIcon size={17} /> },
    { id: "leaderboard", label: "Leaderboard", icon: <Trophy size={17} /> },
    { id: "profile", label: "Profile", icon: <User size={17} /> },
  ];
  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 bg-black/60 z-30 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>
      <motion.aside
        className="fixed md:sticky top-0 left-0 h-screen w-64 z-40 md:z-0 shrink-0"
        initial={false}
        animate={{ x: mobileOpen ? 0 : undefined }}
        style={{ x: mobileOpen ? 0 : undefined }}
      >
        <div
          className={`h-full border-r border-white/10 bg-white/5 backdrop-blur-xl flex flex-col p-4 transition-transform duration-300 md:translate-x-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <Disc3 size={17} className="text-white" />
            </div>
            <span className="text-white font-semibold tracking-tight">ScratchCrate</span>
          </div>
          <nav className="flex flex-col gap-1">
            {items.map((it) => (
              <button
                key={it.id}
                onClick={() => {
                  setView(it.id);
                  setMobileOpen(false);
                }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                  view === it.id
                    ? "bg-gradient-to-r from-purple-600/20 to-blue-600/20 text-white border border-purple-400/20"
                    : "text-white/50 hover:text-white hover:bg-white/5"
                }`}
              >
                {it.icon}
                {it.label}
              </button>
            ))}
          </nav>
          <div className="mt-auto">
            <GlassCard className="p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-semibold">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-white text-sm truncate">{user.name}</p>
              </div>
              <button onClick={onLogout} className="text-white/30 hover:text-white/70 transition-colors">
                <LogOut size={15} />
              </button>
            </GlassCard>
          </div>
        </div>
      </motion.aside>
    </>
  );
}

function TopBar({ onMenu, title }) {
  return (
    <div
      className="md:hidden flex items-center gap-3 px-4 py-4 sticky top-0 z-20 backdrop-blur-xl border-b border-white/5"
      style={{ backgroundColor: "rgba(7,5,15,0.7)" }}
    >
      <button onClick={onMenu} className="text-white/70">
        <Menu size={20} />
      </button>
      <span className="text-white font-medium">{title}</span>
    </div>
  );
}

function DashboardView({ user, state, spotify, albumMeta, onRevealed, onFinishClick, onStartListening }) {
  const nextUnlock = state.lastCompletedAt ? state.lastCompletedAt + DAY_MS : null;
  const waitingForUnlock = !state.locked && !state.currentAlbum && nextUnlock && Date.now() < nextUnlock;
  const meta = state.currentAlbum ? albumMeta[state.currentAlbum.id] : null;

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-10">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
          Welcome back, {user.name.split(" ")[0]}
        </h1>
        <p className="text-white/40 text-sm mt-1">
          {state.locked ? "Finish today's album to keep your streak alive." : "Your daily crate is waiting."}
        </p>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
        <StatCard icon={<Flame size={18} />} label="Current streak" value={`${state.streak}d`} />
        <StatCard icon={<Disc3 size={18} />} label="Albums completed" value={state.history.length} />
        <StatCard
          icon={<Clock size={18} />}
          label="Listening hours"
          value={Math.round(state.history.reduce((s, h) => s + h.album.duration, 0) / 60 * 10) / 10}
        />
        <StatCard icon={<TrendingUp size={18} />} label="Longest streak" value={`${state.longestStreak}d`} />
      </div>

      <div className="mt-10 flex flex-col items-center">
        {state.currentAlbum ? (
          state.locked ? (
            <AlbumRevealCard
              album={state.currentAlbum}
              coverUrl={meta?.coverUrl}
              spotifyUrl={meta?.spotifyUrl}
              locked={state.locked}
              spotifyConnected={spotify.connected}
              playedCount={meta?.playedTrackIds?.length || 0}
              totalTracks={meta?.totalTracks}
              autoDetected={meta?.autoDetected}
              nowPlaying={meta?.nowPlaying}
              mismatch={meta?.mismatch}
              listeningStarted={state.listeningStarted}
              onStartListening={onStartListening}
              onFinish={onFinishClick}
            />
          ) : (
            <ScratchCard album={state.currentAlbum} coverUrl={meta?.coverUrl} onRevealed={onRevealed} />
          )
        ) : waitingForUnlock ? (
          <div className="w-full max-w-sm">
            <CountdownCard target={nextUnlock} />
          </div>
        ) : (
          <p className="text-white/30 text-sm">Preparing your crate…</p>
        )}
      </div>
    </div>
  );
}

function MonthlyChart({ history }) {
  const data = useMemo(() => {
    const months = ["Feb", "Mar", "Apr", "May", "Jun", "Jul"];
    const counts = months.map((m, i) => ({
      month: m,
      albums: history.length ? Math.max(1, Math.round(history.length / 6) + (i % 3) - 1) : 0,
    }));
    return counts;
  }, [history]);
  return (
    <GlassCard className="p-5">
      <p className="text-white/70 text-sm font-medium mb-3">Monthly progress</p>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="fillPurple" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#a855f7" stopOpacity={0.5} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="month" stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} width={24} />
            <Tooltip
              contentStyle={{
                background: "#151022",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                fontSize: 12,
                color: "#fff",
              }}
            />
            <Area type="monotone" dataKey="albums" stroke="#a855f7" fill="url(#fillPurple)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}

function ProgressDashboardView({ state }) {
  const totalHours = Math.round((state.history.reduce((s, h) => s + h.album.duration, 0) / 60) * 10) / 10;
  const artistCounts = {};
  const decadeCounts = {};
  state.history.forEach((h) => {
    artistCounts[h.album.artist] = (artistCounts[h.album.artist] || 0) + 1;
    const decade = `${Math.floor(h.album.year / 10) * 10}s`;
    decadeCounts[decade] = (decadeCounts[decade] || 0) + 1;
  });
  const topArtists = Object.entries(artistCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const topDecades = Object.entries(decadeCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const completionPct = Math.min(100, Math.round((state.history.length / ALBUMS.length) * 100));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={<Flame size={18} />} label="Current streak" value={`${state.streak}d`} />
        <StatCard icon={<Award size={18} />} label="Longest streak" value={`${state.longestStreak}d`} />
        <StatCard icon={<Disc3 size={18} />} label="Completed" value={state.history.length} />
        <StatCard icon={<Clock size={18} />} label="Hours listened" value={totalHours} />
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <MonthlyChart history={state.history} />
        <GlassCard className="p-5">
          <p className="text-white/70 text-sm font-medium mb-1">Crate completion</p>
          <p className="text-white/40 text-xs mb-3">{state.history.length} of {ALBUMS.length} albums in rotation</p>
          <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-purple-500 to-blue-500"
              initial={{ width: 0 }}
              animate={{ width: `${completionPct}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </div>
          <p className="text-white text-2xl font-semibold mt-3">{completionPct}%</p>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <p className="text-white/40 text-xs mb-2">Favorite artists</p>
              {topArtists.length ? topArtists.map(([a, c]) => (
                <div key={a} className="flex justify-between text-sm text-white/70 py-0.5">
                  <span className="truncate">{a}</span>
                  <span className="text-white/30">{c}</span>
                </div>
              )) : <p className="text-white/20 text-sm">None yet</p>}
            </div>
            <div>
              <p className="text-white/40 text-xs mb-2">Favorite decades</p>
              {topDecades.length ? topDecades.map(([d, c]) => (
                <div key={d} className="flex justify-between text-sm text-white/70 py-0.5">
                  <span>{d}</span>
                  <span className="text-white/30">{c}</span>
                </div>
              )) : <p className="text-white/20 text-sm">None yet</p>}
            </div>
          </div>
        </GlassCard>
      </div>
      <GlassCard className="p-5">
        <p className="text-white/70 text-sm font-medium mb-3">Recently completed</p>
        {state.history.length === 0 ? (
          <p className="text-white/20 text-sm">Finish your first album to see it here.</p>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {[...state.history].reverse().slice(0, 8).map((h, i) => (
              <div key={i} className="shrink-0 w-28">
                <AlbumCover album={h.album} size={112} />
                <p className="text-white/70 text-xs mt-1.5 truncate">{h.album.name}</p>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}

function DashboardPage({ user, state, spotify, albumMeta, onRevealed, onFinishClick, onStartListening }) {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-10 space-y-10">
      <DashboardView
        user={user}
        state={state}
        spotify={spotify}
        albumMeta={albumMeta}
        onRevealed={onRevealed}
        onFinishClick={onFinishClick}
        onStartListening={onStartListening}
      />
      <ProgressDashboardView state={state} />
    </div>
  );
}

function HistoryPage({ state }) {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-10">
      <h1 className="text-2xl font-semibold text-white tracking-tight">History</h1>
      <p className="text-white/40 text-sm mt-1 mb-6">Every album you've actually finished.</p>
      {state.history.length === 0 ? (
        <GlassCard className="p-10 text-center text-white/30 text-sm">
          Nothing here yet — finish your first scratch card to start your crate.
        </GlassCard>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...state.history].reverse().map((h, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <GlassCard className="p-4 hover:border-purple-400/30 transition-colors">
                <div className="flex gap-3">
                  <AlbumCover album={h.album} size={72} />
                  <div className="min-w-0 flex-1">
                    <p className="text-white font-medium text-sm truncate">{h.album.name}</p>
                    <p className="text-white/50 text-xs truncate">{h.album.artist}</p>
                    <p className="text-white/25 text-xs mt-1">
                      {new Date(h.dateCompleted).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                    <div className="flex gap-0.5 mt-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} size={12} className={n <= h.rating ? "text-yellow-400 fill-yellow-400" : "text-white/15"} />
                      ))}
                    </div>
                  </div>
                </div>
                {h.notes && <p className="text-white/40 text-xs mt-3 border-t border-white/5 pt-2 line-clamp-3">{h.notes}</p>}
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function LeaderboardPage({ user, state }) {
  const [tab, setTab] = useState("global");
  const you = { name: user.name, streak: state.streak, albums: state.history.length, isYou: true };
  const rows = [you];

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-8 md:py-10">
      <h1 className="text-2xl font-semibold text-white tracking-tight">Leaderboard</h1>
      <p className="text-white/40 text-sm mt-1 mb-1">Ranked by current streak.</p>
      <p className="text-white/25 text-xs mb-6">
        Only shows people who've actually signed in on this app — no placeholder names.
      </p>
      <div className="flex gap-2 mb-5">
        {[["global", "Global", <Users size={14} key="g" />], ["friends", "Friends", <Users size={14} key="f" />]].map(([id, label, icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm transition-all ${
              tab === id ? "bg-gradient-to-r from-purple-600/30 to-blue-600/30 text-white border border-purple-400/30" : "text-white/50 hover:text-white bg-white/5"
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>
      <GlassCard className="divide-y divide-white/5">
        {rows.map((r, i) => (
          <div key={r.name} className={`flex items-center gap-4 px-5 py-3.5 ${r.isYou ? "bg-purple-500/10" : ""}`}>
            <span className="w-6 text-center font-semibold text-sm text-yellow-400">{i + 1}</span>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-semibold">
              {r.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm truncate">{r.name}{r.isYou ? " (you)" : ""}</p>
            </div>
            <div className="flex items-center gap-1 text-orange-400 text-sm">
              <Flame size={13} /> {r.streak}
            </div>
            <div className="flex items-center gap-1 text-white/40 text-sm w-16 justify-end">
              <Disc3 size={13} /> {r.albums}
            </div>
          </div>
        ))}
      </GlassCard>
      <p className="text-white/20 text-xs mt-4 text-center">
        {tab === "friends"
          ? "Invite friends once ScratchCrate has shared accounts — this needs a backend, which isn't set up yet."
          : "Global rankings across everyone will show up here once ScratchCrate has a shared backend."}
      </p>
    </div>
  );
}

function SpotifySettingsCard({ spotify, config, onConfigChange, onConnect, onDisconnect }) {
  const [clientId, setClientId] = useState(config.clientId);

  return (
    <GlassCard className="p-5 mt-4">
      <div className="flex items-center gap-2 mb-1">
        <Music2 size={16} className="text-green-400" />
        <p className="text-white font-medium text-sm">Spotify</p>
        {spotify.connected && (
          <span className="ml-auto text-xs text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Connected
          </span>
        )}
      </div>
      <p className="text-white/40 text-xs mb-4">
        Live sync requires your own Spotify app credentials, since ScratchCrate never stores your Spotify password.
      </p>

      {!spotify.connected ? (
        <div className="space-y-2">
          <input
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            placeholder="Spotify Client ID"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-white/30 outline-none focus:border-green-400/50"
          />
          <p className="text-white/25 text-xs">
            Redirect URI to whitelist in your Spotify Developer Dashboard:
            <br />
            <span className="text-white/40">{config.redirectUri}</span>
          </p>
          <button
            onClick={() => {
              onConfigChange({ ...config, clientId });
              onConnect({ ...config, clientId });
            }}
            disabled={!clientId.trim() || spotify.connecting}
            className="w-full py-2.5 rounded-xl bg-green-500/15 border border-green-400/30 text-green-400 text-sm hover:bg-green-500/25 disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5"
          >
            {spotify.connecting ? <RefreshCw size={14} className="animate-spin" /> : null}
            Connect Spotify
          </button>
        </div>
      ) : (
        <button
          onClick={onDisconnect}
          className="w-full py-2.5 rounded-xl border border-white/10 text-white/60 hover:bg-white/5 hover:text-white text-sm transition-colors"
        >
          Disconnect Spotify
        </button>
      )}
    </GlassCard>
  );
}

function ProfilePage({ user, state, spotify, spotifyConfig, onSpotifyConfigChange, onConnectSpotify, onDisconnectSpotify, onLogout }) {
  const totalHours = Math.round((state.history.reduce((s, h) => s + h.album.duration, 0) / 60) * 10) / 10;
  const artistCounts = {};
  const genreLabel = "Hip-Hop / Rap";
  state.history.forEach((h) => (artistCounts[h.album.artist] = (artistCounts[h.album.artist] || 0) + 1));
  const favArtist = Object.entries(artistCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-8 md:py-10">
      <GlassCard className="p-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-2xl font-semibold shrink-0">
          {user.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-white truncate">{user.name}</h1>
          <p className="text-white/40 text-sm">Crate digger since {new Date(user.joinedAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</p>
        </div>
      </GlassCard>

      <div className="grid grid-cols-2 gap-3 mt-4">
        <StatCard icon={<Flame size={18} />} label="Current streak" value={`${state.streak}d`} />
        <StatCard icon={<Award size={18} />} label="Longest streak" value={`${state.longestStreak}d`} />
        <StatCard icon={<Disc3 size={18} />} label="Albums completed" value={state.history.length} />
        <StatCard icon={<Clock size={18} />} label="Listening hours" value={totalHours} />
        <StatCard icon={<Music2 size={18} />} label="Favorite genre" value={genreLabel} />
        <StatCard icon={<ThumbsUp size={18} />} label="Favorite artist" value={favArtist} />
      </div>

      <SpotifySettingsCard
        spotify={spotify}
        config={spotifyConfig}
        onConfigChange={onSpotifyConfigChange}
        onConnect={onConnectSpotify}
        onDisconnect={onDisconnectSpotify}
      />

      <button
        onClick={onLogout}
        className="mt-4 w-full py-3 rounded-xl border border-white/10 text-white/60 hover:bg-white/5 hover:text-white transition-colors flex items-center justify-center gap-2"
      >
        <LogOut size={15} /> Sign out
      </button>
    </div>
  );
}

export default function ScratchCrateApp() {
  const [user, setUser] = useState(null);
  const [state, setState] = useState(defaultState());
  const [view, setView] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [booted, setBooted] = useState(false);
  const [spotifyConfig, setSpotifyConfig] = useState(loadSpotifyConfig());
  const [spotify, setSpotify] = useState({ connected: !!loadSpotifyTokens(), connecting: false });
  const [albumMeta, setAlbumMeta] = useState({});

  useEffect(() => {
    try {
      const rawUser = localStorage.getItem(STORAGE_USER);
      if (rawUser) {
        setUser(JSON.parse(rawUser));
        setState(loadState());
      }
    } finally {
      setBooted(true);
    }
  }, []);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    if (!code) return;
    setSpotify((s) => ({ ...s, connecting: true }));
    exchangeSpotifyCode(code, loadSpotifyConfig())
      .then((tokens) => {
        saveSpotifyTokens(tokens);
        setSpotify({ connected: true, connecting: false });
        window.history.replaceState({}, "", window.location.pathname);
      })
      .catch(() => setSpotify((s) => ({ ...s, connecting: false })));
  }, []);

  const handleConnectSpotify = async (config) => {
    const cfg = config || spotifyConfig;
    if (!cfg.clientId?.trim()) return;
    saveSpotifyConfig(cfg);
    setSpotifyConfig(cfg);
    setSpotify((s) => ({ ...s, connecting: true }));
    await beginSpotifyLogin(cfg);
  };

  const handleDisconnectSpotify = () => {
    clearSpotifyTokens();
    setSpotify({ connected: false, connecting: false });
  };

  useEffect(() => {
    if (!spotify.connected || !state.currentAlbum) return;
    const album = state.currentAlbum;
    if (albumMeta[album.id]) return;
    (async () => {
      try {
        const token = await getValidSpotifyToken(spotifyConfig);
        if (!token) return;
        const result = await searchSpotifyAlbum(token, album.name, album.artist);
        if (result) {
          setAlbumMeta((prev) => ({
            ...prev,
            [album.id]: { ...result, playedTrackIds: [], autoDetected: false, nowPlaying: null, mismatch: false },
          }));
        }
      } catch {
        // Spotify lookup unavailable — placeholder cover stays in place
      }
    })();
  }, [spotify.connected, state.currentAlbum]);

  useEffect(() => {
    if (!spotify.connected || !state.locked || !state.currentAlbum) return;
    const album = state.currentAlbum;
    const meta = albumMeta[album.id];
    if (!meta) return;

    const poll = async () => {
      try {
        const token = await getValidSpotifyToken(spotifyConfig);
        if (!token) return;
        const playing = await fetchCurrentlyPlaying(token);
        setAlbumMeta((prev) => {
          const current = prev[album.id];
          if (!current) return prev;

          if (!playing?.item) {
            return { ...prev, [album.id]: { ...current, nowPlaying: null, mismatch: false } };
          }

          const matches = playing.item.album?.id === current.spotifyId;
          if (!matches) {
            return { ...prev, [album.id]: { ...current, nowPlaying: null, mismatch: true } };
          }

          const nowPlaying = {
            trackName: playing.item.name,
            progressMs: playing.progress_ms,
            durationMs: playing.item.duration_ms,
          };
          let playedTrackIds = current.playedTrackIds;
          const playedEnough = playing.progress_ms / playing.item.duration_ms > 0.8;
          if (playedEnough && !playedTrackIds.includes(playing.item.id)) {
            playedTrackIds = [...playedTrackIds, playing.item.id];
          }
          const total = current.totalTracks || album.tracks;
          const autoDetected = playedTrackIds.length / total >= 0.9;
          return { ...prev, [album.id]: { ...current, nowPlaying, mismatch: false, playedTrackIds, autoDetected } };
        });
      } catch {
        // Token likely expired mid-poll — will retry next interval
      }
    };

    poll();
    const id = setInterval(poll, 8000);
    return () => clearInterval(id);
  }, [spotify.connected, state.locked, state.currentAlbum, albumMeta[state.currentAlbum?.id]?.spotifyId]);

  const persist = (next) => {
    setState(next);
    saveState(next);
  };

  const handleSignIn = (name) => {
    const u = { name, joinedAt: Date.now() };
    localStorage.setItem(STORAGE_USER, JSON.stringify(u));
    setUser(u);
    const fresh = defaultState();
    fresh.currentAlbum = pickAlbum([]);
    persist(fresh);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_USER);
    setUser(null);
    setView("dashboard");
  };

  useEffect(() => {
    if (!user) return;
    if (!state.currentAlbum && !state.locked) {
      const nextUnlock = state.lastCompletedAt ? state.lastCompletedAt + DAY_MS : null;
      if (!nextUnlock || Date.now() >= nextUnlock) {
        persist({ ...state, currentAlbum: pickAlbum(state.history) });
      }
    }
  }, [user, state.locked, state.currentAlbum, state.lastCompletedAt]);

  const handleRevealed = () => {
    persist({ ...state, locked: true });
  };

  const handleStartListening = () => {
    persist({ ...state, listeningStarted: true });
  };

  const handleFinishClick = () => setConfirmOpen(true);

  const handleConfirmYes = () => {
    setConfirmOpen(false);
    setRatingOpen(true);
  };

  const handleRatingSubmit = (rating, notes) => {
    const now = Date.now();
    const newStreak = state.streak + 1;
    const entry = { album: state.currentAlbum, dateCompleted: now, rating, notes };
    persist({
      ...state,
      streak: newStreak,
      longestStreak: Math.max(state.longestStreak, newStreak),
      history: [...state.history, entry],
      currentAlbum: null,
      locked: false,
      listeningStarted: false,
      lastCompletedAt: now,
    });
    setRatingOpen(false);
  };

  if (!booted) return <div className="fixed inset-0" style={{ backgroundColor: "#07050f" }} />;

  return (
    <div className="min-h-screen text-white font-sans">
      <AnimatedBackground />
      {!user ? (
        <SignInScreen onSignIn={handleSignIn} />
      ) : !spotify.connected ? (
        <SpotifyGateScreen
          config={spotifyConfig}
          connecting={spotify.connecting}
          onConnect={handleConnectSpotify}
          onConfigChange={setSpotifyConfig}
          onLogout={handleLogout}
        />
      ) : (
        <div className="relative z-10 flex">
          <Sidebar
            view={view}
            setView={setView}
            user={user}
            onLogout={handleLogout}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />
          <div className="flex-1 min-w-0">
            <TopBar
              onMenu={() => setMobileOpen(true)}
              title={view.charAt(0).toUpperCase() + view.slice(1)}
            />
            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                {view === "dashboard" && (
                  <DashboardPage
                    user={user}
                    state={state}
                    spotify={spotify}
                    albumMeta={albumMeta}
                    onRevealed={handleRevealed}
                    onFinishClick={handleFinishClick}
                    onStartListening={handleStartListening}
                  />
                )}
                {view === "history" && <HistoryPage state={state} />}
                {view === "leaderboard" && <LeaderboardPage user={user} state={state} />}
                {view === "profile" && (
                  <ProfilePage
                    user={user}
                    state={state}
                    spotify={spotify}
                    spotifyConfig={spotifyConfig}
                    onSpotifyConfigChange={setSpotifyConfig}
                    onConnectSpotify={handleConnectSpotify}
                    onDisconnectSpotify={handleDisconnectSpotify}
                    onLogout={handleLogout}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}
      <ConfirmModal open={confirmOpen} onConfirm={handleConfirmYes} onCancel={() => setConfirmOpen(false)} />
      <RatingModal open={ratingOpen} album={state.currentAlbum} onSubmit={handleRatingSubmit} />
    </div>
  );
}

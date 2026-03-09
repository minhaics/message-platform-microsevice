"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/useStore";

type LoginResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in?: number;
};

export default function Home() {
  const router = useRouter();
  const setAuthFromToken = useAuthStore((state) => state.setAuthFromToken);
  const [loading, setLoading] = useState(false);

  const handleGuestLogin = async () => {
    setLoading(true);
    try {
      // 🎲 Generate Random Guest ID
      const guestId = Math.random().toString(36).substring(7);
      const username = `guest_${guestId}`;
      const phone_number = `+1000${Date.now().toString().slice(-10)}`;
      const password = "guest_password_secure_123";

      // 1. Auto-Register
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, phone_number, password }),
      });

      // 2. Auto-Login
      const data = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier: username, password }),
      });

      // 3. Store Session in global auth state
      setAuthFromToken(data.access_token, username);

      // 🚀 Redirect to Dashboard
      router.push("/dashboard");
    } catch (err: unknown) {
      alert("Guest access failed: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-600/20 rounded-full blur-[128px] animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/20 rounded-full blur-[128px] animate-pulse delay-700"></div>

      <main className="relative z-10 text-center space-y-8 max-w-4xl">
        <div className="inline-block p-2 bg-sky-500/10 rounded-2xl border border-sky-500/20 mb-4 px-4 py-1 text-sky-400 text-sm font-bold tracking-widest uppercase">
          Microservices v2.1 (Guest Edition)
        </div>

        <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-none">
          MESSENGER <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-400">
            INTELLIGENCE
          </span>
        </h1>

        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed italic">
          "Zero configuration login. Infinite possibilities."
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
          <button
            onClick={handleGuestLogin}
            disabled={loading}
            className={`px-12 py-5 bg-gradient-to-r from-sky-600 to-blue-600 rounded-full font-black text-xl shadow-2xl shadow-sky-600/40 transition-all hover:scale-105 active:scale-95 flex items-center gap-3 border border-sky-400/30 ${loading ? 'opacity-70 animate-pulse' : ''}`}
          >
            {loading ? "Initializing..." : "🚀 START AS GUEST"}
          </button>

          <div className="flex sm:flex-col gap-2">
            <Link
              href="/login"
              className="px-8 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-sm border border-slate-700 transition-all flex items-center justify-center"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="px-8 py-2 bg-slate-900 hover:bg-slate-800 rounded-xl font-bold text-sm border border-slate-800 transition-all flex items-center justify-center text-slate-400"
            >
              Sign up
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 pt-16 border-t border-slate-800/50 mt-16 text-left opacity-60">
          <div className="space-y-1">
            <p className="text-sky-400 font-bold uppercase text-[9px] tracking-widest">Auth</p>
            <p className="text-[11px] text-slate-300">Argon2 Secure</p>
          </div>
          <div className="space-y-1">
            <p className="text-emerald-400 font-bold uppercase text-[9px] tracking-widest">Chat</p>
            <p className="text-[11px] text-slate-300">WebSockets</p>
          </div>
          <div className="space-y-1">
            <p className="text-amber-400 font-bold uppercase text-[9px] tracking-widest">Storage</p>
            <p className="text-[11px] text-slate-300">MinIO S3</p>
          </div>
          <div className="space-y-1">
            <p className="text-purple-400 font-bold uppercase text-[9px] tracking-widest">Search</p>
            <p className="text-[11px] text-slate-300">Full-text Index</p>
          </div>
        </div>
      </main>

      <footer className="absolute bottom-6 text-slate-600 text-[10px] font-mono tracking-widest">
        &copy; 2026 MESSENGER CLOUD. GUEST MODE ENABLED.
      </footer>
    </div>
  );
}

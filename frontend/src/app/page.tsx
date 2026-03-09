"use client";

import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-600/20 rounded-full blur-[128px] animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/20 rounded-full blur-[128px] animate-pulse delay-700"></div>

      <main className="relative z-10 text-center space-y-8 max-w-3xl">
        <div className="inline-block p-2 bg-sky-500/10 rounded-2xl border border-sky-500/20 mb-4 px-4 py-1 text-sky-400 text-sm font-bold tracking-widest uppercase">
          Microservices v2.0
        </div>

        <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-none">
          MESSENGER <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-400">
            INTELLIGENCE
          </span>
        </h1>

        <p className="text-lg md:text-xl text-slate-400 max-w-xl mx-auto leading-relaxed">
          The ultimate communication platform built on distributed microservices.
          Real-time, secure, and infinitely scalable in the cloud.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
          <Link
            href="/login"
            className="px-10 py-4 bg-sky-600 hover:bg-sky-500 rounded-full font-bold text-lg shadow-2xl shadow-sky-600/20 transition-all hover:scale-105 active:scale-95"
          >
            Get Started
          </Link>
          <Link
            href="/register"
            className="px-10 py-4 bg-slate-800 hover:bg-slate-700 rounded-full font-bold text-lg border border-slate-700 transition-all hover:scale-105 active:scale-95"
          >
            Create Account
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-8 pt-16 border-t border-slate-800/50 mt-16 text-left">
          <div className="space-y-2">
            <p className="text-sky-400 font-bold uppercase text-[10px] tracking-widest">Core</p>
            <p className="text-sm text-slate-300 font-medium">10+ Microservices</p>
          </div>
          <div className="space-y-2">
            <p className="text-emerald-400 font-bold uppercase text-[10px] tracking-widest">Network</p>
            <p className="text-sm text-slate-300 font-medium">gRPC & WebSockets</p>
          </div>
          <div className="space-y-2">
            <p className="text-amber-400 font-bold uppercase text-[10px] tracking-widest">Storage</p>
            <p className="text-sm text-slate-300 font-medium">Distributed MinIO</p>
          </div>
        </div>
      </main>

      <footer className="absolute bottom-8 text-slate-500 text-xs font-mono">
        &copy; 2026 MESSENGER CLOUD ARCHITECTURE. INDUSTRIAL GRADE ONLY.
      </footer>
    </div>
  );
}

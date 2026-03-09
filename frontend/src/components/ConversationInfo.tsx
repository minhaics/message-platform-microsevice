"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";

interface ConversationInfoProps {
    friend: any;
    messages: any[];
}

export default function ConversationInfo({ friend, messages }: ConversationInfoProps) {
    const [activeTab, setActiveTab] = useState<"media" | "files">("media");
    const [searchTerm, setSearchTerm] = useState("");

    const mediaFiles = messages.filter(m => m.content.startsWith("FILE:") && (m.content.toLowerCase().endsWith(".png") || m.content.toLowerCase().endsWith(".jpg") || m.content.toLowerCase().endsWith(".jpeg") || m.content.toLowerCase().endsWith(".gif")));
    const docFiles = messages.filter(m => m.content.startsWith("FILE:") && !mediaFiles.includes(m));

    return (
        <div className="w-80 h-full bg-slate-950 border-l border-slate-700/50 flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
            {/* Friend Header */}
            <div className="p-8 text-center space-y-4 border-b border-slate-700/30">
                <div className="relative inline-block">
                    {friend.id === "my-cloud" ? (
                        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white shadow-2xl">
                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                            </svg>
                        </div>
                    ) : (
                        <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friend.username}`}
                            className="w-24 h-24 rounded-full border-2 border-slate-700 shadow-2xl mx-auto"
                            alt="avatar"
                        />
                    )}
                    <div className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-4 border-slate-950 rounded-full"></div>
                </div>
                <div>
                    <h3 className="font-black text-white text-lg tracking-tight truncate max-w-full">
                        {friend.id === "my-cloud" ? "Cloud của tôi" : `@${friend.username}`}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">Messenger Intelligence User</p>
                </div>
            </div>

            {/* Internal Search */}
            <div className="p-4">
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Tìm kiếm tin nhắn..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-10 text-xs text-slate-300 outline-none focus:ring-1 ring-sky-500/50 transition-all font-medium"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <svg className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex px-4 border-b border-slate-700/30">
                <button
                    onClick={() => setActiveTab("media")}
                    className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'media' ? 'text-sky-400 border-b-2 border-sky-400' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    Ảnh / Video
                </button>
                <button
                    onClick={() => setActiveTab("files")}
                    className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'files' ? 'text-sky-400 border-b-2 border-sky-400' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    File / Tài liệu
                </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
                {activeTab === "media" ? (
                    mediaFiles.length > 0 ? (
                        <div className="grid grid-cols-3 gap-2">
                            {mediaFiles.map((m, i) => (
                                <div key={i} className="aspect-square bg-slate-900 rounded-lg overflow-hidden border border-slate-800 cursor-pointer hover:opacity-80 transition-all">
                                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2 opacity-30">
                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <p className="text-[10px] font-bold uppercase tracking-tighter">Chưa có ảnh/video</p>
                        </div>
                    )
                ) : (
                    docFiles.length > 0 ? (
                        <div className="space-y-2">
                            {docFiles.map((m, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-xl border border-slate-800 hover:border-slate-700 transition-all cursor-pointer group">
                                    <div className="bg-sky-500/10 p-2 rounded-lg text-sky-400 group-hover:bg-sky-500/20">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-slate-200 truncate">{m.content.split("|")[0].replace("FILE:", "")}</p>
                                        <p className="text-[9px] text-slate-500 font-mono">28.02.2026 • 24.5 KB</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2 opacity-30">
                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                            <p className="text-[10px] font-bold uppercase tracking-tighter">Chưa có tệp tin</p>
                        </div>
                    )
                )}
            </div>

            {/* Quick Actions */}
            <div className="p-4 border-t border-slate-700/30 space-y-2">
                <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 transition-all text-slate-300 hover:text-white group">
                    <span className="text-xs font-bold">Chế độ im lặng</span>
                    <div className="w-8 h-4 bg-slate-800 rounded-full relative">
                        <div className="absolute left-1 top-1 w-2 h-2 bg-slate-500 rounded-full"></div>
                    </div>
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-red-500/10 transition-all text-slate-400 hover:text-red-400 group">
                    <span className="text-xs font-bold">Chặn người dùng</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                    </svg>
                </button>
            </div>
        </div>
    );
}

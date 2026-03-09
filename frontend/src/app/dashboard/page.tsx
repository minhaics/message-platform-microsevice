"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import ConversationList from "@/components/ConversationList";
import ChatWindow from "@/components/ChatWindow";
import FileUploader from "@/components/FileUploader";
import NotificationCenter from "@/components/NotificationCenter";
import MessageSearch from "@/components/MessageSearch";

export default function Dashboard() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [selectedFriend, setSelectedFriend] = useState<any>(null);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        const token = localStorage.getItem("access_token");

        if (!storedUser || !token) {
            router.push("/login");
            return;
        }
        setUser(JSON.parse(storedUser));
    }, [router]);

    const handleLogout = async (allDevices: boolean) => {
        try {
            await apiFetch("/auth/logout", {
                method: "POST",
                body: JSON.stringify({ all_devices: allDevices }),
            });
            localStorage.clear();
            router.push("/login");
        } catch (err) {
            console.error("Logout failed:", err);
            localStorage.clear();
            router.push("/login");
        }
    };

    if (!user) return null;

    return (
        <div className="h-screen w-screen bg-slate-950 text-slate-200 flex overflow-hidden">
            <NotificationCenter />

            {/* Column 1: Conversation List (Sidebar) */}
            <ConversationList onSelectFriend={(f) => setSelectedFriend(f)} />

            {/* Column 2: Main Chat Area */}
            <div className="flex-1 flex flex-col bg-slate-900 border-r border-slate-700/50">
                {selectedFriend ? (
                    <ChatWindow friendId={selectedFriend.id} friendName={selectedFriend.username} />
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-10 space-y-6">
                        <div className="w-32 h-32 bg-sky-500/10 rounded-full flex items-center justify-center border border-sky-500/20">
                            <svg className="w-16 h-16 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                        </div>
                        <div className="max-w-xs">
                            <h2 className="text-2xl font-black text-white italic">Welcome, @{user.username}</h2>
                            <p className="text-sm text-slate-500 mt-2">Pick a friend from the left sidebar to start messaging with real-time microservices.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Column 3: Tools & Profile (Right Sidebar) */}
            <div className="w-80 h-full bg-slate-950 p-6 flex flex-col overflow-y-auto custom-scrollbar space-y-8">
                {/* User Profile Summary */}
                <div className="text-center space-y-4">
                    <div className="relative inline-block">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-20 h-20 rounded-full border-2 border-emerald-500 shadow-xl mx-auto" alt="me" />
                        <div className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-4 border-slate-950 rounded-full"></div>
                    </div>
                    <div>
                        <h3 className="font-bold text-white uppercase tracking-wider text-sm">My Profile</h3>
                        <p className="text-xs text-slate-500 italic">Senior Developer @ Messenger Cloud</p>
                    </div>
                </div>

                {/* Smart Cloud Features */}
                <div className="space-y-6">
                    <div className="space-y-2">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Knowledge Search</p>
                        <MessageSearch />
                    </div>

                    <div className="space-y-2">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Media Archive</p>
                        <FileUploader />
                    </div>
                </div>

                {/* System Actions */}
                <div className="pt-6 border-t border-slate-800 flex flex-col gap-3">
                    <button
                        onClick={() => handleLogout(false)}
                        className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold transition-all"
                    >
                        Logout Session
                    </button>
                    <button
                        onClick={() => handleLogout(true)}
                        className="w-full py-2.5 rounded-xl bg-red-600/10 hover:bg-red-600/20 text-red-500 border border-red-500/20 text-xs font-bold transition-all"
                    >
                        Logout Everywhere 🛡️
                    </button>
                </div>

                <div className="text-center">
                    <p className="text-[9px] text-slate-600 font-mono tracking-tighter">
                        CONNECTED TO GATEWAY:8080 <br />
                        MODE: FULL_DISTRIBUTED
                    </p>
                </div>
            </div>
        </div>
    );
}

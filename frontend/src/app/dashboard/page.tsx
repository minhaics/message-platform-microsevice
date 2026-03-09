"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import FriendSearch from "@/components/FriendSearch";
import FileUploader from "@/components/FileUploader";
import NotificationCenter from "@/components/NotificationCenter";
import ChatWindow from "@/components/ChatWindow";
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

    const handleLogout = async (allDevices: boolean = false) => {
        // 🚪 Call Gateway -> Auth /logout
        try {
            await apiFetch("/auth/logout", {
                method: "POST",
                body: JSON.stringify({ all_devices: allDevices }),
            });
        } catch (e) {
            console.error("Logout error", e);
        }

        localStorage.clear();
        router.push("/login?message=Logged out successfully");
    };

    if (!user) return <div className="text-slate-200">Loading Identity...</div>;

    return (
        <div className="min-h-screen bg-slate-900 p-8 text-slate-100 flex flex-col items-center justify-center">
            <NotificationCenter />
            <div className="max-w-4xl w-full bg-slate-800 rounded-3xl p-12 border border-slate-700 shadow-3xl text-center space-y-8">
                <div className="inline-block p-4 bg-emerald-500/10 rounded-full">
                    <svg className="w-16 h-16 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>

                <h1 className="text-4xl font-extrabold font-serif">Cloud Dashboard</h1>
                <p className="text-lg text-slate-400">
                    Hello, <span className="text-emerald-400 font-mono">@{user.username}</span>.
                    Your unified microservices hub is ready.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                    <div className="space-y-6">
                        <FriendSearch onSelectFriend={(f: any) => setSelectedFriend(f)} />
                        <MessageSearch />
                        <FileUploader />
                    </div>

                    <div className="space-y-6">
                        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
                            <h2 className="text-xl font-bold text-emerald-400 mb-4">Cloud Status</h2>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Identity:</span>
                                    <span className="text-slate-200">Verified ✅</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Connection:</span>
                                    <span className="text-emerald-500">Fast (8080/ Gateway)</span>
                                </div>
                            </div>
                        </div>
                        {selectedFriend ? (
                            <ChatWindow friendId={selectedFriend.id} friendName={selectedFriend.username} />
                        ) : (
                            <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 h-full flex flex-col justify-center items-center text-center space-y-4">
                                <div className="p-4 bg-sky-500/10 rounded-full">
                                    <svg className="w-12 h-12 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                                    </svg>
                                </div>
                                <h3 className="text-xl font-bold">Real-time Chat</h3>
                                <p className="text-sm text-slate-400">Select a friend from search to start a real-time conversation.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-8">
                    <button
                        onClick={() => handleLogout(false)}
                        className="p-4 bg-slate-700 hover:bg-slate-600 rounded-xl transition-all font-medium"
                    >
                        Logout (Current session)
                    </button>
                    <button
                        onClick={() => handleLogout(true)}
                        className="p-4 bg-red-600/20 hover:bg-red-600/30 text-red-500 rounded-xl transition-all font-bold border border-red-500/30"
                    >
                        Logout Everywhere 🛡️
                    </button>
                </div>

                <p className="text-sm text-slate-500">
                    Next step: <span className="text-sky-400 underline">Phase 3 - Friends & Profiles</span>
                </p>
            </div>
        </div>
    );
}

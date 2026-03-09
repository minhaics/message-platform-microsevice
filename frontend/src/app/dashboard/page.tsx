"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useStore";
import ConversationList from "@/components/ConversationList";
import ChatWindow from "@/components/ChatWindow";
import ConversationInfo from "@/components/ConversationInfo";
import NotificationCenter from "@/components/NotificationCenter";
import SideNav from "@/components/SideNav";
import ProfileModal from "@/components/ProfileModal";

type DashboardUser = {
    id?: string;
    sub?: string;
    username: string;
};

type FriendSummary = {
    id: string;
    username: string;
};

type ChatMessageSummary = {
    content?: string;
    created_at?: string;
};

export default function Dashboard() {
    const router = useRouter();
    const user = useAuthStore((state) => state.user) as DashboardUser | null;
    const token = useAuthStore((state) => state.token);
    const [selectedFriend, setSelectedFriend] = useState<FriendSummary | null>(null);
    const [currentMessages, setCurrentMessages] = useState<ChatMessageSummary[]>([]);
    const [profileToView, setProfileToView] = useState<string | null>(null);
    const viewerId = user?.id || user?.sub || "";

    const handleMessagesUpdate = useCallback((msgs: ChatMessageSummary[]) => {
        setCurrentMessages(msgs);
    }, []);

    useEffect(() => {
        if (!user || !token) {
            router.replace("/login");
        }
    }, [user, token, router]);

    if (!user || !token) return null;

    return (
        <div className="h-screen w-screen bg-slate-950 text-slate-200 flex overflow-hidden font-sans">
            <NotificationCenter />

            {/* Column 0: Navigation Rail */}
            <SideNav user={user} onViewProfile={() => setProfileToView(viewerId)} />

            {/* Column 1: Global Search & Contacts (Sidebar) */}
            <ConversationList
                onSelectFriend={(f) => {
                    setSelectedFriend(f as FriendSummary);
                    setCurrentMessages([]);
                }}
                onViewProfile={(uid) => setProfileToView(uid)}
            />

            {/* Column 2: Main Conversation Area */}
            <div className="flex-1 flex flex-col bg-slate-900 border-r border-slate-700/30">
                {selectedFriend ? (
                    <ChatWindow
                        friendId={selectedFriend.id}
                        friendName={selectedFriend.username}
                        onMessagesUpdate={handleMessagesUpdate}
                    />
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-10 space-y-6">
                        <div className="w-40 h-40 bg-sky-500/5 rounded-full flex items-center justify-center border border-sky-500/10 animate-pulse">
                            <svg className="w-20 h-20 text-sky-500/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                        </div>
                        <div className="max-w-sm">
                            <h2 className="text-3xl font-black text-white italic tracking-tighter uppercase leading-none">Welcome to <br /><span className="text-sky-500">Intelligence</span> Cloud</h2>
                            <p className="text-sm text-slate-500 mt-4 leading-relaxed px-10 font-medium">Chọn một người bạn hoặc Cloud của tôi để bắt đầu hội thoại bảo mật trên nền tảng Microservices.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Column 3: Contextual Info & Media (Sidebar Phải) */}
            {selectedFriend ? (
                <ConversationInfo friend={selectedFriend} messages={currentMessages} />
            ) : (
                <div className="w-80 h-full bg-slate-950 flex flex-col items-center justify-center p-8 opacity-20 border-l border-slate-700/20">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-center">Chọn hội thoại để xem thông tin chi tiết</p>
                </div>
            )}

            {/* Profile Modal Overlay */}
            {profileToView && (
                    <ProfileModal
                        userId={profileToView}
                        currentUserId={viewerId}
                        onClose={() => setProfileToView(null)}
                    />
                )}
        </div>
    );
}

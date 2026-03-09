"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

type SocialProfile = {
    id: string;
    username: string;
    phone_number?: string;
    display_name?: string;
    avatar_url?: string;
};

type PendingRequest = {
    requestor_id: string;
    receiver_id: string;
    status: string;
    username?: string;
    display_name?: string;
    avatar_url?: string;
};

export default function ConversationList({
    onSelectFriend,
    onViewProfile
}: {
    onSelectFriend: (u: SocialProfile) => void,
    onViewProfile: (userId: string) => void
}) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<SocialProfile[]>([]);
    const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
    const [friends, setFriends] = useState<SocialProfile[]>([]);
    const [suggestions, setSuggestions] = useState<SocialProfile[]>([]);
    const [loading, setLoading] = useState(false);

    const loadSocialData = async () => {
        try {
            const [requestData, friendData, suggestionData] = await Promise.all([
                apiFetch<PendingRequest[]>("/user/friend/requests"),
                apiFetch<SocialProfile[]>("/user/friend/list"),
                apiFetch<SocialProfile[]>("/user/suggestions?limit=8"),
            ]);
            setPendingRequests(requestData);
            setFriends(friendData);
            setSuggestions(suggestionData);
        } catch {
            // Keep silent to avoid blocking chat list rendering.
        }
    };

    useEffect(() => {
        void loadSocialData();
    }, []);

    const searchUsers = async (val: string) => {
        setQuery(val);
        if (val.length < 2) {
            setResults([]);
            return;
        }
        setLoading(true);
        try {
            const data = await apiFetch<SocialProfile[]>(`/user/search?username=${val}`);
            setResults(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const acceptRequest = async (requestorId: string) => {
        try {
            await apiFetch(`/user/friend/accept?requestor_id=${requestorId}`, { method: "POST" });
            setPendingRequests((prev) => prev.filter((req) => req.requestor_id !== requestorId));
            await loadSocialData();
        } catch (err) {
            console.error(err);
        }
    };

    const declineRequest = async (requestorId: string) => {
        try {
            await apiFetch(`/user/friend/decline?requestor_id=${requestorId}`, { method: "POST" });
            setPendingRequests((prev) => prev.filter((req) => req.requestor_id !== requestorId));
            await loadSocialData();
        } catch (err) {
            console.error(err);
        }
    };

    const sendRequest = async (friendId: string) => {
        try {
            await apiFetch(`/user/friend/request?friend_id=${friendId}`, { method: "POST" });
            setSuggestions((prev) => prev.filter((item) => item.id !== friendId));
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="w-80 h-full border-r border-slate-700/50 flex flex-col bg-slate-900/50">
            {/* Header */}
            <div className="p-4 border-b border-slate-700/50 space-y-4">
                <div className="flex justify-between items-center px-1">
                    <h1 className="text-2xl font-black text-white">Chats</h1>
                    <button className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 transition-all text-slate-300">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2.000 2.000 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                    </button>
                </div>

                {/* Search Bar */}
                <div className="relative">
                    <input
                        type="text"
                        className="w-full bg-slate-800 border-none rounded-full py-2 px-10 text-sm outline-none focus:ring-1 ring-sky-500 transition-all text-slate-200"
                        placeholder="Search Messenger..."
                        value={query}
                        onChange={(e) => searchUsers(e.target.value)}
                    />
                    <svg className="w-4 h-4 text-slate-500 absolute left-4 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </div>
            </div>

            {/* List Area */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {!query && pendingRequests.length > 0 && (
                    <div className="px-3 pt-3 pb-1 space-y-2">
                        <p className="text-[10px] uppercase tracking-widest text-amber-400 font-black">Friend Requests</p>
                        {pendingRequests.map((req) => (
                            <div key={req.requestor_id} className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                                <div className="flex items-center gap-2">
                                    <img
                                        src={req.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${req.username || req.requestor_id}`}
                                        className="w-8 h-8 rounded-full border border-slate-700"
                                        alt="request-avatar"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-200 font-semibold truncate">@{req.username || "unknown"}</p>
                                        <p className="text-[10px] text-slate-500 truncate">{req.display_name || "Wants to connect"}</p>
                                    </div>
                                </div>
                                <div className="mt-2 flex gap-2">
                                    <button
                                        onClick={() => acceptRequest(req.requestor_id)}
                                        className="flex-1 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black uppercase tracking-wider py-1.5 hover:bg-emerald-600/30"
                                    >
                                        Accept
                                    </button>
                                    <button
                                        onClick={() => declineRequest(req.requestor_id)}
                                        className="flex-1 rounded-lg bg-rose-600/10 border border-rose-500/30 text-rose-300 text-[10px] font-black uppercase tracking-wider py-1.5 hover:bg-rose-600/20"
                                    >
                                        Decline
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!query && suggestions.length > 0 && (
                    <div className="px-3 pt-3 pb-1 space-y-2">
                        <p className="text-[10px] uppercase tracking-widest text-sky-400 font-black">People You May Know</p>
                        {suggestions.map((u) => (
                            <div key={u.id} className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
                                <div className="flex items-center gap-2">
                                    <img
                                        src={u.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`}
                                        className="w-8 h-8 rounded-full border border-slate-700"
                                        alt="suggestion-avatar"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs text-slate-200 font-semibold truncate">@{u.username}</p>
                                        <p className="text-[10px] text-slate-500 truncate">
                                            {u.phone_number || u.display_name || "Suggested contact"}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => sendRequest(u.id)}
                                        className="rounded-lg bg-sky-600/20 border border-sky-500/40 text-sky-300 text-[10px] font-black uppercase tracking-wider px-2 py-1 hover:bg-sky-600/30"
                                    >
                                        Add
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ☁️ Cloud của tôi (Zalo Style) */}
                {!query && (
                    <div
                        onClick={() => onSelectFriend({ id: "my-cloud", username: "Cloud của tôi", avatar_url: "cloud" })}
                        className="flex items-center gap-3 p-3 mx-2 my-1 rounded-xl cursor-pointer hover:bg-sky-500/10 border border-transparent hover:border-sky-500/20 transition-all group"
                    >
                        <div className="relative">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                                </svg>
                            </div>
                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full shadow-sm"></div>
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center">
                                <p className="font-black text-sky-400 truncate tracking-tight">Cloud của tôi</p>
                                <span className="text-[10px] text-slate-500 font-bold">STABLE</span>
                            </div>
                            <p className="text-xs text-slate-400 truncate font-medium italic">Personal storage space</p>
                        </div>
                    </div>
                )}

                <div className="h-px bg-slate-700/30 mx-4 my-2"></div>

                {!query && friends.length > 0 && (
                    <div className="px-2 pb-3">
                        <p className="px-1 pb-2 text-[10px] uppercase tracking-widest text-slate-500 font-black">Friends</p>
                        {friends.map((u) => (
                            <div
                                key={u.id}
                                onClick={() => onSelectFriend(u)}
                                className="flex items-center gap-3 p-3 my-1 rounded-xl cursor-pointer hover:bg-slate-800/80 transition-all group"
                            >
                                <div className="relative">
                                    <img src={u.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`} className="w-10 h-10 rounded-full border border-slate-700" alt="friend-avatar" />
                                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full shadow-sm"></div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-bold text-slate-100 truncate group-hover:text-sky-400">@{u.username}</p>
                                    <p className="text-xs text-slate-500 truncate">{u.phone_number || u.display_name || "Tap to open chat"}</p>
                                </div>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onViewProfile(u.id);
                                    }}
                                    className="text-[10px] text-slate-400 hover:text-sky-400 font-bold uppercase tracking-wide"
                                >
                                    Profile
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {loading && <div className="p-4 text-center text-xs text-slate-500 animate-pulse">Searching friends...</div>}

                {!loading && results.length === 0 && query.length >= 2 && (
                    <div className="p-8 text-center text-slate-500 text-sm italic">No users found.</div>
                )}

                {results.map((u: SocialProfile) => (
                    <div
                        key={u.id}
                        onClick={() => onSelectFriend(u)}
                        className="flex items-center gap-3 p-3 mx-2 my-1 rounded-xl cursor-pointer hover:bg-slate-800/80 transition-all group"
                    >
                        <div className="relative">
                            <img src={u.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`} className="w-12 h-12 rounded-full border border-slate-700" alt="avatar" />
                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full shadow-sm"></div>
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center">
                                <p className="font-bold text-slate-100 truncate group-hover:text-sky-400">@{u.username}</p>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onViewProfile(u.id);
                                    }}
                                    className="text-[10px] text-slate-500 hover:text-sky-400 italic"
                                >
                                    View Profile
                                </button>
                            </div>
                            <p className="text-xs text-slate-400 truncate">{u.phone_number || "Tap to open chat"}</p>
                        </div>
                    </div>
                ))}

                {results.length === 0 && !query && (
                    <div className="p-8 text-center text-slate-500 space-y-2">
                        <div className="opacity-20 flex justify-center">
                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 005.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </div>
                        <p className="text-xs font-medium">Find people you know to start chatting</p>
                    </div>
                )}
            </div>
        </div>
    );
}

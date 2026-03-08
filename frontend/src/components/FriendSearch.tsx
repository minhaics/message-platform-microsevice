"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";

export default function FriendSearch({ onSelectFriend }: { onSelectFriend?: (u: any) => void }) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query) return;
        setLoading(true);
        try {
            const data = await apiFetch(`/user/search?q=${query}`);
            setResults(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const sendRequest = async (friendId: string) => {
        try {
            await apiFetch(`/user/friend/request?friend_id=${friendId}`, { method: "POST" });
            alert("Friend request sent!");
        } catch (err: any) {
            alert(err.message);
        }
    };

    return (
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
            <h2 className="text-xl font-bold text-sky-400">Find Friends</h2>
            <form onSubmit={handleSearch} className="flex gap-2">
                <input
                    type="text"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 outline-none focus:border-sky-500"
                    placeholder="Search by username..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                <button className="bg-sky-600 px-4 py-2 rounded-lg font-bold hover:bg-sky-500 transition-all">
                    {loading ? "..." : "Search"}
                </button>
            </form>

            <div className="space-y-2">
                {results.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-xl border border-slate-700/50">
                        <div className="flex items-center gap-3">
                            <img src={u.avatar_url} className="w-10 h-10 rounded-full" alt="avatar" />
                            <span className="font-medium text-slate-200">@{u.username}</span>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => onSelectFriend && onSelectFriend(u)}
                                className="text-xs bg-sky-600/20 text-sky-400 border border-sky-500/30 px-3 py-1 rounded-full hover:bg-sky-600/40 transition-all font-bold"
                            >
                                Chat
                            </button>
                            <button
                                onClick={() => sendRequest(u.id)}
                                className="text-xs bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full hover:bg-emerald-600/40 transition-all font-bold"
                            >
                                Connect
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

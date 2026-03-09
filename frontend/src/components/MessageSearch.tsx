"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";

export default function MessageSearch() {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState("all");

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query) return;
        setLoading(true);
        try {
            const data = await apiFetch(`/search/messages?q=${query}`);
            setResults(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-amber-400">Smart Cloud Search</h2>
                <div className="flex gap-2">
                    <button
                        onClick={() => setFilter("all")}
                        className={`text-[10px] px-2 py-1 rounded-full border ${filter === 'all' ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'border-slate-600 text-slate-400'}`}
                    >All</button>
                    <button
                        onClick={() => setFilter("media")}
                        className={`text-[10px] px-2 py-1 rounded-full border ${filter === 'media' ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'border-slate-600 text-slate-400'}`}
                    >Media</button>
                </div>
            </div>

            <form onSubmit={handleSearch} className="flex gap-2">
                <input
                    type="text"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 outline-none focus:border-amber-500"
                    placeholder="Search in your cloud..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                <button className="bg-amber-600 px-4 py-2 rounded-lg font-bold hover:bg-amber-500 transition-all text-sm">
                    {loading ? "..." : "Find"}
                </button>
            </form>

            <div className="max-h-[200px] overflow-y-auto space-y-2">
                {results.length === 0 && !loading && query && (
                    <p className="text-center text-slate-500 text-xs py-4">No messages found in your cloud.</p>
                )}
                {results.map((res, i) => (
                    <div key={i} className="p-3 bg-slate-900/50 rounded-xl border border-slate-700/50">
                        <p className="text-xs text-slate-400 mb-1">Sender: {res.sender_id.substring(0, 8)}... at {new Date(res.created_at).toLocaleDateString()}</p>
                        <p className="text-sm text-slate-200">{res.content}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

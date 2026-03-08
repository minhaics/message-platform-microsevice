"use client";

import { useEffect, useState, useRef } from "react";
import { apiFetch } from "@/lib/api";

export default function ChatWindow({ friendId, friendName }: { friendId: string, friendName: string }) {
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState("");
    const socketRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        // 1. Get current User ID from JWT
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const { sub: userId } = JSON.parse(window.atob(base64));

        // 2. Connect to Chat WebSocket
        const ws = new WebSocket(`ws://localhost:8003/ws/${userId}`);
        socketRef.current = ws;

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            // Only keep messages between me and THIS friend
            if (data.sender_id === friendId || data.receiver_id === friendId) {
                setMessages((prev) => [...prev, data]);
            }
        };

        return () => ws.close();
    }, [friendId]);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input || !socketRef.current) return;

        const payload = {
            receiver_id: friendId,
            content: input
        };

        socketRef.current.send(JSON.stringify(payload));

        // Optimistic UI update
        setMessages((prev) => [...prev, { sender_id: "me", content: input }]);
        setInput("");
    };

    return (
        <div className="flex flex-col h-[500px] bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden">
            <div className="bg-slate-800 p-4 border-b border-slate-700 font-bold text-sky-400">
                Chatting with @{friendName}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.sender_id === "me" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${m.sender_id === "me" ? "bg-sky-600 text-white rounded-br-none" : "bg-slate-700 text-slate-200 rounded-bl-none"}`}>
                            {m.content}
                        </div>
                    </div>
                ))}
            </div>

            <form onSubmit={sendMessage} className="p-4 bg-slate-800 border-t border-slate-700 flex gap-2">
                <input
                    type="text"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 outline-none focus:border-sky-500"
                    placeholder="Type a message..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                />
                <button className="bg-sky-600 p-2 rounded-xl hover:bg-sky-500 transition-all">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                </button>
            </form>
        </div>
    );
}

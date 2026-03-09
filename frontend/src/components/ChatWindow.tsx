"use client";

import { useEffect, useState, useRef } from "react";
import { apiFetch } from "@/lib/api";

export default function ChatWindow({ friendId, friendName }: { friendId: string, friendName: string }) {
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState("");
    const socketRef = useRef<WebSocket | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const { sub: userId } = JSON.parse(window.atob(base64));

        const isCloud = friendId === "my-cloud";

        // 🕰️ Load History first
        const loadHistory = async () => {
            try {
                const history = await apiFetch(`/chat/history/${userId}/${friendId}`);
                const normalized = history.map((m: any) => ({
                    ...m,
                    sender_id: m.sender_id === userId ? "me" : m.sender_id
                }));
                setMessages(normalized);
            } catch (err) {
                console.error("History fail:", err);
            }
        };
        loadHistory();

        const ws = new WebSocket(`ws://localhost:8003/ws/${userId}`);
        socketRef.current = ws;

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            const normalizedMsg = {
                ...data,
                sender_id: data.sender_id === userId ? "me" : data.sender_id
            };

            if (isCloud) {
                if (data.sender_id === userId && data.receiver_id === userId) {
                    setMessages((prev) => [...prev, normalizedMsg]);
                }
            } else {
                if (data.sender_id === friendId || data.receiver_id === friendId) {
                    setMessages((prev) => [...prev, normalizedMsg]);
                }
            }
        };

        return () => ws.close();
    }, [friendId]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input || !socketRef.current) return;

        const isCloud = friendId === "my-cloud";
        const token = localStorage.getItem("access_token");
        const base64Url = token?.split('.')[1];
        const base64 = base64Url?.replace(/-/g, '+').replace(/_/g, '/');
        const { sub: userId } = JSON.parse(window.atob(base64 || ""));

        let receiverId = isCloud ? userId : friendId;

        const payload = { receiver_id: receiverId, content: input, type: "text" };
        socketRef.current.send(JSON.stringify(payload));

        setMessages((prev) => [...prev, { sender_id: "me", content: input, type: "text" }]);
        setInput("");
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !socketRef.current) return;

        try {
            const { upload_url, storage_path } = await apiFetch(`/storage/upload-url?filename=${file.name}&content_type=${file.type}`);
            await fetch(upload_url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });

            const token = localStorage.getItem("access_token");
            const base64Url = token?.split('.')[1];
            const base64 = base64Url?.replace(/-/g, '+').replace(/_/g, '/');
            const { sub: userId } = JSON.parse(window.atob(base64 || ""));

            const isCloud = friendId === "my-cloud";
            let receiverId = isCloud ? userId : friendId;

            const payload = {
                receiver_id: receiverId,
                content: `FILE:${file.name}|${storage_path}`,
                type: "file"
            };
            socketRef.current.send(JSON.stringify(payload));
            setMessages((prev) => [...prev, { sender_id: "me", content: payload.content, type: "file" }]);
        } catch (err: any) {
            alert("Upload failed: " + err.message);
        }
    };

    return (
        <div className="flex-1 flex flex-col bg-slate-900 h-full relative">
            {/* Messenger Header */}
            <div className="h-16 border-b border-slate-700/50 flex items-center justify-between px-4 bg-slate-900/80 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-3">
                    {friendId === "my-cloud" ? (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white shadow-lg">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                            </svg>
                        </div>
                    ) : (
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friendName}`} className="w-10 h-10 rounded-full border border-slate-700" alt="avatar" />
                    )}
                    <div>
                        <p className="font-bold text-slate-100 italic">{friendId === "my-cloud" ? "Cloud của tôi" : `@${friendName}`}</p>
                        <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                            <p className="text-[10px] text-slate-400 font-medium">{friendId === "my-cloud" ? "Always active" : "Active now"}</p>
                        </div>
                    </div>
                </div>
                <div className="flex gap-4 text-sky-500">
                    <button className="hover:bg-slate-800 p-2 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg></button>
                    <button className="hover:bg-slate-800 p-2 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></button>
                    <button className="hover:bg-slate-800 p-2 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50 pt-20">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friendName}`} className="w-24 h-24 rounded-full border-4 border-slate-800" alt="avatar" />
                        <div>
                            <p className="text-xl font-black">Say hi to @{friendName}</p>
                            <p className="text-xs">You're now connected on Messenger Intelligence</p>
                        </div>
                    </div>
                )}
                {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.sender_id === "me" ? "justify-end" : "justify-start"}`}>
                        {m.sender_id !== "me" && (
                            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friendName}`} className="w-7 h-7 rounded-full self-end mr-2 mb-1 opacity-50" alt="avatar" />
                        )}
                        <div className={`max-w-[70%] p-3 px-4 rounded-3xl text-sm shadow-sm ${m.sender_id === "me"
                            ? "bg-sky-600 text-white rounded-br-none font-medium"
                            : "bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/50"
                            }`}>
                            {m.content.startsWith("FILE:") ? (
                                <div className="flex items-center gap-3 py-1">
                                    <div className="bg-white/10 p-2 rounded-lg">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-bold truncate text-xs">{m.content.split("|")[0].replace("FILE:", "")}</p>
                                        <button
                                            onClick={() => window.open(`http://localhost:8080/storage/download?path=${m.content.split("|")[1]}`, "_blank")}
                                            className="text-[10px] underline opacity-80 hover:opacity-100"
                                        >
                                            Download
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                m.content
                            )}
                        </div>
                    </div>
                ))}
                <div ref={scrollRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-slate-900 border-t border-slate-700/50">
                <form onSubmit={sendMessage} className="flex items-center gap-3">
                    <input type="file" id="chat-file" className="hidden" onChange={handleFileUpload} />
                    <button type="button" className="text-sky-500 hover:bg-slate-800 p-2 rounded-full transition-all"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></button>
                    <label htmlFor="chat-file" className="cursor-pointer text-sky-500 hover:bg-slate-800 p-2 rounded-full transition-all">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </label>
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            className="w-full bg-slate-800 border-none rounded-full px-5 py-2.5 outline-none focus:ring-1 ring-sky-500 text-slate-200 text-sm"
                            placeholder="Aa"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                        />
                        <div className="absolute right-3 top-2 flex gap-2">
                            <button type="button" className="text-sky-500">😊</button>
                        </div>
                    </div>
                    <button disabled={!input} className={`p-2 rounded-full transition-all ${input ? 'text-sky-500 hover:bg-slate-800' : 'text-slate-700'}`}>
                        <svg className="w-7 h-7 transform rotate-90" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z" /></svg>
                    </button>
                </form>
            </div>
        </div>
    );
}

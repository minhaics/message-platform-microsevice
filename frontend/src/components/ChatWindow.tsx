"use client";

import { useEffect, useState, useRef } from "react";
import { apiFetch } from "@/lib/api";

interface ChatWindowProps {
    friendId: string;
    friendName: string;
    onMessagesUpdate: (msgs: any[]) => void;
}

export default function ChatWindow({ friendId, friendName, onMessagesUpdate }: ChatWindowProps) {
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState("");
    const [replyingTo, setReplyingTo] = useState<any>(null);
    const socketRef = useRef<WebSocket | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [userId, setUserId] = useState<string>("");

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const { sub } = JSON.parse(window.atob(base64));
        setUserId(sub);

        const isCloud = friendId === "my-cloud";

        const loadHistory = async () => {
            try {
                const history = await apiFetch(`/chat/history/${sub}/${friendId}`);
                const normalized = history.map((m: any) => ({
                    ...m,
                    is_me: m.sender_id === sub
                }));
                setMessages(normalized);
                onMessagesUpdate(normalized);
            } catch (err) {
                console.error("History fail:", err);
            }
        };
        loadHistory();

        const ws = new WebSocket(`ws://localhost:8003/ws/${sub}`);
        socketRef.current = ws;

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            const normalizedMsg = {
                ...data,
                is_me: data.sender_id === sub
            };

            if (isCloud) {
                if (data.sender_id === sub && data.receiver_id === sub) {
                    setMessages((prev) => {
                        const next = [...prev, normalizedMsg];
                        onMessagesUpdate(next);
                        return next;
                    });
                }
            } else {
                if (data.sender_id === friendId || data.receiver_id === friendId) {
                    setMessages((prev) => {
                        const next = [...prev, normalizedMsg];
                        onMessagesUpdate(next);
                        return next;
                    });
                }
            }
        };

        return () => ws.close();
    }, [friendId]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!input || !socketRef.current || !userId) return;

        const isCloud = friendId === "my-cloud";
        const receiverId = isCloud ? userId : friendId;

        const payload = {
            receiver_id: receiverId,
            content: replyingTo ? `REP[${replyingTo.content}] ${input}` : input,
            type: "text"
        };
        socketRef.current.send(JSON.stringify(payload));

        const localMsg = {
            sender_id: userId,
            receiver_id: receiverId,
            content: payload.content,
            is_me: true,
            created_at: new Date().toISOString()
        };
        setMessages((prev) => {
            const next = [...prev, localMsg];
            onMessagesUpdate(next);
            return next;
        });
        setInput("");
        setReplyingTo(null);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !socketRef.current || !userId) return;

        try {
            const { upload_url, storage_path } = await apiFetch(`/storage/upload-url?filename=${file.name}&content_type=${file.type}`);
            const uploadRes = await fetch(upload_url, {
                method: "PUT",
                body: file,
                headers: { "Content-Type": file.type }
            });

            if (!uploadRes.ok) throw new Error("Cloud rejection");

            const isCloud = friendId === "my-cloud";
            const receiverId = isCloud ? userId : friendId;

            const payload = {
                receiver_id: receiverId,
                content: `FILE:${file.name}|${storage_path}`,
                type: "file"
            };
            socketRef.current.send(JSON.stringify(payload));

            const localMsg = { sender_id: userId, receiver_id: receiverId, content: payload.content, is_me: true, created_at: new Date().toISOString() };
            setMessages((prev) => {
                const next = [...prev, localMsg];
                onMessagesUpdate(next);
                return next;
            });
        } catch (err: any) {
            alert("Upload failed: " + err.message);
        }
    };

    return (
        <div className="flex-1 flex flex-col bg-slate-900 h-full relative font-sans">
            {/* Messenger Header */}
            <div className="h-16 border-b border-slate-700/30 flex items-center justify-between px-6 bg-slate-900/90 backdrop-blur-xl sticky top-0 z-20">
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
                        <p className="font-black text-slate-100 italic tracking-tight">{friendId === "my-cloud" ? "Cloud của tôi" : `@${friendName}`}</p>
                        <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{friendId === "my-cloud" ? "Stable Storage" : "Active now"}</p>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button className="p-2.5 text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg></button>
                    <button className="p-2.5 text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></button>
                    <button className="p-2.5 text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2.000 2.000 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 to-black">
                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-30 pt-20">
                        <div className="w-24 h-24 bg-slate-800 rounded-full mb-4 animate-pulse"></div>
                        <p className="text-xl font-black italic">Start a secure conversation</p>
                    </div>
                )}
                {messages.map((m, i) => (
                    <div key={i} className={`flex items-end gap-2 group ${m.is_me ? "flex-row-reverse" : "flex-row"}`}>
                        {!m.is_me && (
                            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friendName}`} className="w-8 h-8 rounded-full border border-slate-800 shadow-xl" alt="avatar" />
                        )}
                        <div className="flex flex-col max-w-[75%] space-y-1 relative">
                            {/* Reaction / Reply Buttons (Float on hover) */}
                            <div className={`absolute -top-6 flex gap-1 bg-slate-800 p-1 rounded-full border border-slate-700 opacity-0 group-hover:opacity-100 transition-all z-10 ${m.is_me ? 'right-0' : 'left-0'}`}>
                                <button onClick={() => setReplyingTo(m)} className="p-1 hover:text-sky-400 transition-all"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg></button>
                                <button className="text-[10px] px-1 hover:scale-125 transition-all">👍</button>
                                <button className="text-[10px] px-1 hover:scale-125 transition-all">❤️</button>
                            </div>

                            {/* Main Bubble */}
                            <div className={`p-4 rounded-2xl text-sm shadow-xl font-medium leading-relaxed ${m.is_me
                                ? "bg-gradient-to-br from-sky-600 to-blue-700 text-white rounded-br-none"
                                : "bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/50"
                                }`}>
                                {m.content.startsWith("REP[") && (
                                    <div className="bg-black/20 p-2 rounded-lg mb-2 text-[10px] italic border-l-2 border-white/30 truncate">
                                        {m.content.split("]")[0].replace("REP[", "")}
                                    </div>
                                )}

                                {m.content.startsWith("FILE:") ? (
                                    <div className="flex items-center gap-4 py-1">
                                        <div className="bg-white/20 p-3 rounded-xl shadow-inner">
                                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-black truncate text-xs tracking-tight">{m.content.split("|")[0].replace("FILE:", "").substring(0, 20)}...</p>
                                            <button
                                                onClick={() => window.open(`http://localhost:8080/storage/download?path=${m.content.split("|")[1]}`, "_blank")}
                                                className="text-[10px] font-bold uppercase tracking-widest text-white/70 hover:text-white underline mt-1"
                                            >
                                                Mở tài liệu
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    m.content.includes("] ") ? m.content.split("] ").slice(1).join("] ") : m.content
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                <div ref={scrollRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-slate-900 border-t border-slate-700/30">
                {replyingTo && (
                    <div className="bg-slate-800 p-2 rounded-t-xl mb-0 flex items-center justify-between px-4 border-x border-t border-slate-700 animate-in slide-in-from-bottom duration-200">
                        <p className="text-[10px] text-slate-400 font-bold truncate">Đang trả lời: <span className="italic">{replyingTo.content}</span></p>
                        <button onClick={() => setReplyingTo(null)} className="text-slate-500 hover:text-white"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
                    </div>
                )}
                <div className={`flex items-center gap-2 p-2 bg-slate-800 ${replyingTo ? 'rounded-b-2xl border-t border-slate-700/50' : 'rounded-2xl shadow-2xl transition-all'}`}>
                    <input type="file" id="chat-file" className="hidden" onChange={handleFileUpload} />
                    <button type="button" className="p-2 text-slate-500 hover:text-sky-400 transition-all"><svg className="w-6 h-6 font-bold" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg></button>
                    <label htmlFor="chat-file" className="cursor-pointer p-2 text-slate-500 hover:text-emerald-400 transition-all">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </label>
                    <form onSubmit={sendMessage} className="flex-1">
                        <input
                            className="w-full bg-transparent border-none outline-none text-sm text-slate-100 placeholder:text-slate-600 px-2"
                            placeholder="Nhập tin nhắn..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                        />
                    </form>
                    <button onClick={() => sendMessage()} disabled={!input} className={`p-3 rounded-xl transition-all ${input ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/20 active:scale-95' : 'text-slate-700'}`}>
                        <svg className="w-5 h-5 transform rotate-90" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z" /></svg>
                    </button>
                </div>
            </div>
        </div>
    );
}

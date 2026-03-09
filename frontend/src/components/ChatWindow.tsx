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
    const typingTimeoutRef = useRef<number | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [userId, setUserId] = useState<string>("");
    const [isFriendOnline, setIsFriendOnline] = useState<boolean>(false);
    const [friendLastSeen, setFriendLastSeen] = useState<string | null>(null);
    const [friendTyping, setFriendTyping] = useState<boolean>(false);

    // 🔄 Sync Sidebar Phải (Media Archive) 
    // Dùng useEffect để tránh lỗi "Cannot update component while rendering"
    useEffect(() => {
        onMessagesUpdate(messages);
    }, [messages, onMessagesUpdate]);

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const { sub } = JSON.parse(window.atob(base64));
        setUserId(sub);

        const loadHistory = async () => {
            try {
                const history = await apiFetch(`/chat/history/${sub}/${friendId}`);
                const normalized = history.map((m: any) => ({
                    ...m,
                    is_me: m.sender_id === sub,
                    reactions: m.reactions || [] // Khởi tạo mảng reaction
                }));
                setMessages(normalized);
            } catch (err) {
                console.error("History fail:", err);
            }
        };
        loadHistory();
        if (friendId !== "my-cloud") {
            void apiFetch<{ is_online: boolean; last_seen: string | null }>(`/chat/presence/${friendId}`)
                .then((presence) => {
                    setIsFriendOnline(Boolean(presence.is_online));
                    setFriendLastSeen(presence.last_seen);
                })
                .catch(() => {
                    setIsFriendOnline(false);
                });
        }

        const chatWsBase = process.env.NEXT_PUBLIC_WS_CHAT_URL || "ws://localhost:8003";
        const ws = new WebSocket(`${chatWsBase}/ws/${sub}`);
        socketRef.current = ws;

        ws.onopen = () => {
            if (friendId !== "my-cloud") {
                ws.send(JSON.stringify({ action: "presence_subscribe", target_id: friendId }));
            }
        };

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);

            // Handle Security Errors (gRPC block)
            if (data.error === "SECURITY_BLOCK") {
                alert(data.message);
                return;
            }

            if (data.type === "PRESENCE" && data.user_id === friendId) {
                setIsFriendOnline(Boolean(data.is_online));
                setFriendLastSeen(data.last_seen || null);
                return;
            }

            if (data.type === "TYPING" && data.sender_id === friendId) {
                setFriendTyping(Boolean(data.is_typing));
                return;
            }

            const normalizedMsg = {
                ...data,
                is_me: data.sender_id === sub,
                reactions: []
            };

            const isCloud = friendId === "my-cloud";
            if (isCloud) {
                if (data.sender_id === sub && data.receiver_id === sub) {
                    setMessages((prev) => [...prev, normalizedMsg]);
                }
            } else {
                if (data.sender_id === friendId || data.receiver_id === friendId) {
                    setMessages((prev) => [...prev, normalizedMsg]);
                    if (data.sender_id === friendId) {
                        setFriendTyping(false);
                    }
                }
            }
        };

        const heartbeat = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ action: "ping" }));
            }
        }, 25000);

        return () => {
            window.clearInterval(heartbeat);
            ws.close();
        };
    }, [friendId]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) {
                window.clearTimeout(typingTimeoutRef.current);
            }
        };
    }, []);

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
            reactions: [],
            created_at: new Date().toISOString()
        };
        setMessages((prev) => [...prev, localMsg]);
        setInput("");
        setReplyingTo(null);
        setFriendTyping(false);
    };

    const sendTyping = (isTyping: boolean) => {
        if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;
        if (!userId || friendId === "my-cloud") return;
        socketRef.current.send(
            JSON.stringify({
                action: "typing",
                receiver_id: friendId,
                is_typing: isTyping,
            }),
        );
    };

    const handleInputChange = (value: string) => {
        setInput(value);
        sendTyping(Boolean(value));

        if (typingTimeoutRef.current) {
            window.clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = window.setTimeout(() => {
            sendTyping(false);
        }, 1200);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !socketRef.current || !userId) return;

        try {
            const { upload_url, storage_path } = await apiFetch(`/storage/upload-url?filename=${file.name}&content_type=${file.type}`);
            await fetch(upload_url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });

            const isCloud = friendId === "my-cloud";
            const receiverId = isCloud ? userId : friendId;

            const payload = {
                receiver_id: receiverId,
                content: `FILE:${file.name}|${storage_path}`,
                type: "file"
            };
            socketRef.current.send(JSON.stringify(payload));

            const localMsg = {
                sender_id: userId,
                receiver_id: receiverId,
                content: payload.content,
                is_me: true,
                reactions: [],
                created_at: new Date().toISOString()
            };
            setMessages((prev) => [...prev, localMsg]);
        } catch (err: any) {
            alert("Upload failed: " + err.message);
        }
    };

    const toggleReaction = (msgIndex: number, emoji: string) => {
        setMessages(prev => {
            const next = [...prev];
            const targetMsg = { ...next[msgIndex] }; // Clone message object
            const currentReactions = targetMsg.reactions ? [...targetMsg.reactions] : [];

            if (currentReactions.includes(emoji)) {
                targetMsg.reactions = currentReactions.filter((e: string) => e !== emoji);
            } else {
                targetMsg.reactions = [...currentReactions, emoji];
            }

            next[msgIndex] = targetMsg;
            return next;
        });
    };

    const statusText =
        friendId === "my-cloud"
            ? "Stable Storage"
            : friendTyping
              ? "Typing..."
              : isFriendOnline
                ? "Active now"
                : friendLastSeen
                  ? `Last seen ${new Date(friendLastSeen).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Offline";

    return (
        <div className="flex-1 flex flex-col bg-slate-900 h-full relative font-sans">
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
                            <div className={`w-2 h-2 rounded-full ${friendId === "my-cloud" || isFriendOnline ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-slate-600"}`}></div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{statusText}</p>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button className="p-2.5 text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg></button>
                    <button className="p-2.5 text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 to-black">
                {messages.map((m, i) => (
                    <div key={i} className={`flex items-end gap-2 group ${m.is_me ? "flex-row-reverse" : "flex-row"}`}>
                        {!m.is_me && (
                            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friendName}`} className="w-8 h-8 rounded-full border border-slate-800 shadow-xl" alt="avatar" />
                        )}
                        <div className="flex flex-col max-w-[75%] space-y-1 relative">
                            {/* Toolbar: Reaction & Reply */}
                            <div className={`absolute -top-7 flex gap-1 bg-slate-800 p-1.5 rounded-full border border-slate-700 opacity-0 group-hover:opacity-100 transition-all z-20 shadow-2xl ${m.is_me ? 'right-0' : 'left-0'}`}>
                                <button onClick={() => setReplyingTo(m)} className="p-1 hover:text-sky-400 transition-all"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg></button>
                                <button onClick={() => toggleReaction(i, "👍")} className="px-1.5 hover:scale-150 transition-all text-sm">👍</button>
                                <button onClick={() => toggleReaction(i, "❤️")} className="px-1.5 hover:scale-150 transition-all text-sm">❤️</button>
                                <button onClick={() => toggleReaction(i, "😂")} className="px-1.5 hover:scale-150 transition-all text-sm">😂</button>
                            </div>

                            <div className={`p-4 rounded-2xl text-sm shadow-xl font-medium leading-relaxed relative ${m.is_me
                                ? "bg-gradient-to-br from-sky-600 to-blue-700 text-white rounded-br-none"
                                : "bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/50"
                                }`}>
                                {m.content.startsWith("REP[") && (
                                    <div className="bg-black/20 p-2 rounded-lg mb-2 text-[10px] italic border-l-2 border-white/30 truncate max-w-[200px]">
                                        {m.content.split("]")[0].replace("REP[", "")}
                                    </div>
                                )}

                                {m.content.startsWith("FILE:") ? (
                                    <div className="flex items-center gap-4 py-1">
                                        <div className="bg-white/20 p-3 rounded-xl">
                                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-black truncate text-xs">{m.content.split("|")[0].replace("FILE:", "").substring(0, 20)}...</p>
                                            <button onClick={() => window.open(`http://localhost:8080/storage/download?path=${m.content.split("|")[1]}`, "_blank")} className="text-[10px] font-bold uppercase tracking-widest text-white/70 hover:text-white underline mt-1">Tải về</button>
                                        </div>
                                    </div>
                                ) : (
                                    m.content.includes("] ") ? m.content.split("] ").slice(1).join("] ") : m.content
                                )}

                                {/* Reactions pinned to bubble */}
                                {m.reactions?.length > 0 && (
                                    <div className={`absolute -bottom-4 flex gap-1 bg-slate-900 border border-slate-700 rounded-full px-2 py-0.5 shadow-2xl z-30 transition-all scale-110 ${m.is_me ? 'right-2' : 'left-2'}`}>
                                        {m.reactions.map((emoji: string, idx: number) => (
                                            <span key={idx} className="text-[11px] animate-in zoom-in duration-300 drop-shadow-md">{emoji}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                <div ref={scrollRef} />
            </div>

            <div className="p-4 bg-slate-900 border-t border-slate-700/30">
                {replyingTo && (
                    <div className="bg-slate-800 p-2 rounded-t-xl mb-0 flex items-center justify-between px-4 border-x border-t border-slate-700 animate-in slide-in-from-bottom duration-200">
                        <p className="text-[10px] text-slate-400 font-bold truncate">Replying: <span className="italic">{replyingTo.content}</span></p>
                        <button onClick={() => setReplyingTo(null)} className="text-slate-500 hover:text-white"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
                    </div>
                )}
                <div className={`flex items-center gap-2 p-2 bg-slate-800 ${replyingTo ? 'rounded-b-2xl border-t border-slate-700/50' : 'rounded-2xl'}`}>
                    <input type="file" id="chat-file" className="hidden" onChange={handleFileUpload} />
                    <button type="button" className="p-2 text-slate-500 hover:text-sky-400 transition-all"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg></button>
                    <label htmlFor="chat-file" className="cursor-pointer p-2 text-slate-500 hover:text-emerald-400 transition-all"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></label>
                    <form onSubmit={sendMessage} className="flex-1"><input className="w-full bg-transparent border-none outline-none text-sm text-slate-100 placeholder:text-slate-600 px-2" placeholder="Aa" value={input} onChange={(e) => handleInputChange(e.target.value)} /></form>
                    <button onClick={() => sendMessage()} disabled={!input} className={`p-3 rounded-xl transition-all ${input ? 'bg-sky-600 text-white active:scale-95 shadow-lg shadow-sky-600/20' : 'text-slate-700'}`}><svg className="w-5 h-5 transform rotate-90" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z" /></svg></button>
                </div>
            </div>
        </div>
    );
}

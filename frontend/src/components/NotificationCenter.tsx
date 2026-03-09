"use client";

import { useEffect, useState } from "react";
import { useAuthStore, useChatStore, AppNotification } from "@/store/useStore";

export default function NotificationCenter() {
    const [toasts, setToasts] = useState<AppNotification[]>([]);
    const user = useAuthStore((state) => state.user);
    const addNotification = useChatStore((state) => state.addNotification);

    useEffect(() => {
        const userId = user?.id || user?.sub;
        if (!userId) return;

        const notificationWsBase = process.env.NEXT_PUBLIC_WS_NOTIFICATION_URL || "ws://localhost:8005";
        const ws = new WebSocket(`${notificationWsBase}/ws/notifications/${userId}`);

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            const notificationId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            const notification: AppNotification = {
                id: notificationId,
                type: data.type || "NOTIFICATION",
                message: data.message || "Bạn có thông báo mới.",
                created_at: data.created_at || new Date().toISOString(),
                sender_id: data.sender_id,
            };
            addNotification(notification);
            setToasts((prev) => [notification, ...prev].slice(0, 3));

            // Auto remove after 5s
            setTimeout(() => {
                setToasts((prev) => prev.filter((n) => n.id !== notificationId));
            }, 5000);
        };

        return () => ws.close();
    }, [user?.id, user?.sub, addNotification]);

    return (
        <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm w-full">
            {toasts.map((n) => (
                <div key={n.id} className="bg-sky-600 text-white p-4 rounded-xl shadow-2xl border border-sky-400 animate-bounce-short flex items-center gap-3">
                    <div className="bg-white/20 p-2 rounded-full">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                        </svg>
                    </div>
                    <div>
                        <p className="font-bold text-sm">{n.type}</p>
                        <p className="text-xs opacity-90">{n.message}</p>
                    </div>
                </div>
            ))}
        </div>
    );
}

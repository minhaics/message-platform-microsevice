"use client";

import { useEffect, useState } from "react";

export default function NotificationCenter() {
    const [notifications, setNotifications] = useState<any[]>([]);

    useEffect(() => {
        const userStr = localStorage.getItem("user");
        if (!userStr) return;

        // In real app, we decode user_id from JWT or store it
        // For demo, we need user_id. Let's assume user object has it or we fetch it.
        // Hack for demo: We need the UUID.
        const token = localStorage.getItem("access_token");
        if (!token) return;

        // Quick decode JWT for sub (user_id)
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(window.atob(base64));
        const userId = payload.sub;

        const notificationWsBase = process.env.NEXT_PUBLIC_WS_NOTIFICATION_URL || "ws://localhost:8005";
        const ws = new WebSocket(`${notificationWsBase}/ws/notifications/${userId}`);

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            const notificationId = Date.now();
            setNotifications((prev) => [...prev, { ...data, id: notificationId }]);

            // Auto remove after 5s
            setTimeout(() => {
                setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
            }, 5000);
        };

        return () => ws.close();
    }, []);

    return (
        <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm w-full">
            {notifications.map((n) => (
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

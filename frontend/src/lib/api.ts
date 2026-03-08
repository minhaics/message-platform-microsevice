"use client";

// 🌐 API Configuration (Point to our Gateway)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    // 🎟️ Retrieve Token from Storage
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

    const defaultHeaders = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
    });

    // 🛡️ Security Watchdog: Automically logout if Gateway rejects
    if (response.status === 401) {
        if (typeof window !== "undefined") {
            localStorage.removeItem("access_token");
            localStorage.removeItem("user");
            // Redirect to login (Soft redirect via window.location for simplicity)
            if (!window.location.pathname.startsWith("/login")) {
                window.location.href = "/login";
            }
        }
    }

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.detail || "Something went wrong.");
    }

    return data;
};

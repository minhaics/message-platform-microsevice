"use client";

import { useAuthStore } from "@/store/useStore";

// 🌐 API Configuration (Point to our Gateway)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type ApiErrorPayload = {
    detail?: string;
    message?: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiFetch = async <T = any>(endpoint: string, options: RequestInit = {}): Promise<T> => {
    const storeToken = useAuthStore.getState().token;
    const localToken = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    const token = storeToken || localToken;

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
            useAuthStore.getState().logout();
            // Redirect to login (Soft redirect via window.location for simplicity)
            if (!window.location.pathname.startsWith("/login")) {
                window.location.href = "/login";
            }
        }
    }

    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const data: unknown = isJson ? await response.json() : await response.text();

    if (!response.ok) {
        const errPayload = data as ApiErrorPayload;
        const message =
            errPayload?.detail ||
            errPayload?.message ||
            (typeof data === "string" ? data : "Something went wrong.");
        throw new Error(message);
    }

    return data as T;
};

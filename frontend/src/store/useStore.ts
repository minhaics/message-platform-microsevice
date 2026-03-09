import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
    id: string;
    sub?: string;
    username: string;
    phone_number?: string;
}

interface AuthState {
    user: User | null;
    token: string | null;
    setAuth: (user: User, token: string) => void;
    setAuthFromToken: (token: string, fallbackUsername?: string) => void;
    logout: () => void;
}

interface TokenPayload {
    sub?: string;
    username?: string;
}

function decodeTokenPayload(token: string): TokenPayload | null {
    try {
        const base64Url = token.split(".")[1];
        if (!base64Url) return null;
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(window.atob(base64)) as TokenPayload;
    } catch {
        return null;
    }
}

function persistLegacyAuth(user: User, token: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem("access_token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

function clearLegacyAuth(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            setAuth: (user, token) => {
                persistLegacyAuth(user, token);
                set({ user, token });
            },
            setAuthFromToken: (token, fallbackUsername) => {
                const payload = decodeTokenPayload(token);
                const user: User = {
                    id: payload?.sub || "",
                    sub: payload?.sub,
                    username: payload?.username || fallbackUsername || "user",
                };
                persistLegacyAuth(user, token);
                set({ user, token });
            },
            logout: () => {
                clearLegacyAuth();
                set({ user: null, token: null });
            },
        }),
        { name: 'auth-storage' }
    )
);

export interface AppNotification {
    id: string | number;
    type: string;
    message: string;
    created_at?: string;
    sender_id?: string;
}

interface ChatState {
    activeChat: string | null; // friendId or "my-cloud"
    activeFriendName: string | null;
    notifications: AppNotification[];
    setActiveChat: (id: string | null, name: string | null) => void;
    addNotification: (notif: AppNotification) => void;
    clearNotifications: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
    activeChat: null,
    activeFriendName: null,
    notifications: [],
    setActiveChat: (id, name) => set({ activeChat: id, activeFriendName: name }),
    addNotification: (notif) => set((state) => ({ notifications: [notif, ...state.notifications] })),
    clearNotifications: () => set({ notifications: [] }),
}));

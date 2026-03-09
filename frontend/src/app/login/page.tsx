"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/useStore";
import { z } from "zod";

const loginSchema = z.object({
    identifier: z.string().min(3, "Username or phone number is required."),
    password: z.string().min(6, "Password must be at least 6 characters."),
});

type LoginForm = z.infer<typeof loginSchema>;

type LoginResponse = {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in?: number;
};

export default function Login() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const setAuthFromToken = useAuthStore((state) => state.setAuthFromToken);
    const [formData, setFormData] = useState<LoginForm>({ identifier: "", password: "" });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const message = searchParams.get("message");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = loginSchema.safeParse(formData);
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message || "Invalid form data.");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            // 🚀 Post to Gateway -> Auth Service /login
            const data = await apiFetch<LoginResponse>("/auth/login", {
                method: "POST",
                body: JSON.stringify(parsed.data),
            });

            // 🎟️ Store auth in global state (+ legacy localStorage compatibility)
            setAuthFromToken(data.access_token, parsed.data.identifier);

            router.push("/dashboard");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Login failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 p-8 space-y-6">
                <h1 className="text-3xl font-bold text-sky-400 text-center">Cloud Login</h1>

                {message && (
                    <div className="bg-sky-500/10 border border-sky-500 text-sky-500 p-3 rounded-lg text-sm text-center">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 rounded-lg text-sm text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 text-slate-200">
                    <div>
                        <label className="block text-sm font-medium mb-1">Username or Phone Number</label>
                        <input
                            type="text"
                            required
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 outline-none focus:border-sky-500 transition-all"
                            placeholder="seniordev_99 or +84901234567"
                            onChange={(e) => setFormData({ ...formData, identifier: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Password</label>
                        <input
                            type="password"
                            required
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 outline-none focus:border-sky-500 transition-all"
                            placeholder="••••••••"
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full bg-sky-600 hover:bg-sky-500 text-white font-bold p-3 rounded-lg transition-all ${loading ? "opacity-50" : ""}`}
                    >
                        {loading ? "Authenticating..." : "Step inside"}
                    </button>
                </form>

                <p className="text-center text-slate-400 text-sm">
                    New here?{" "}
                    <Link href="/register" className="text-sky-400 hover:underline">
                        Create an account
                    </Link>
                </p>
            </div>
        </div>
    );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { z } from "zod";

const registerSchema = z.object({
    username: z
        .string()
        .min(3, "Username must be at least 3 characters.")
        .max(50, "Username is too long."),
    phone_number: z
        .string()
        .regex(/^\+?[1-9]\d{8,14}$/, "Please provide a valid phone number."),
    password: z.string().min(6, "Password must be at least 6 characters."),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function Register() {
    const router = useRouter();
    const [formData, setFormData] = useState<RegisterForm>({ username: "", phone_number: "", password: "" });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = registerSchema.safeParse(formData);
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message || "Invalid registration data.");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            // 🚀 Post to Gateway -> Auth Service /register
            await apiFetch("/auth/register", {
                method: "POST",
                body: JSON.stringify(parsed.data),
            });
            // 📍 Redirect to login on success
            router.push("/login?message=Registered successfully. Please login.");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 p-8 space-y-6">
                <h1 className="text-3xl font-bold text-emerald-400 text-center">Messenger Cloud</h1>
                <p className="text-slate-400 text-center">Create your identity to start chatting.</p>

                {error && (
                    <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 rounded-lg text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 text-slate-200">
                    <div>
                        <label className="block text-sm font-medium mb-1">Username</label>
                        <input
                            type="text"
                            required
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 outline-none focus:border-emerald-500 transition-all"
                            placeholder="seniordev_99"
                            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Phone Number</label>
                        <input
                            type="tel"
                            required
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 outline-none focus:border-emerald-500 transition-all"
                            placeholder="+84901234567"
                            onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Password</label>
                        <input
                            type="password"
                            required
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 outline-none focus:border-emerald-500 transition-all"
                            placeholder="••••••••"
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold p-3 rounded-lg transition-all ${loading ? "opacity-50" : ""}`}
                    >
                        {loading ? "Registering..." : "Join the Cloud"}
                    </button>
                </form>

                <p className="text-center text-slate-400 text-sm">
                    Already have an account?{" "}
                    <Link href="/login" className="text-emerald-400 hover:underline">
                        Login here
                    </Link>
                </p>
            </div>
        </div>
    );
}

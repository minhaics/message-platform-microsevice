"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";

export default function ProfileModal({ userId, onClose, currentUserId }: { userId: string, onClose: () => void, currentUserId: string }) {
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [requestSent, setRequestSent] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const data = await apiFetch(`/user/profile/${userId}`);
                setProfile(data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [userId]);

    const sendFriendRequest = async () => {
        try {
            await apiFetch(`/user/friend/request?friend_id=${userId}`, { method: "POST" });
            setRequestSent(true);
        } catch (err) {
            alert("Already requested or error occurred.");
        }
    };

    if (loading) return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="animate-pulse bg-slate-900 w-full max-w-md h-96 rounded-3xl"></div>
        </div>
    );

    const isMe = userId === currentUserId;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="bg-slate-900 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-slate-800 relative">
                <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white z-10">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>

                {/* Cover Area */}
                <div className="h-32 bg-gradient-to-r from-sky-600 to-emerald-600"></div>

                {/* Profile Header */}
                <div className="px-8 pb-8 -mt-12 text-center">
                    <div className="relative inline-block">
                        <img
                            src={profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.username}`}
                            className="w-24 h-24 rounded-full border-4 border-slate-900 bg-slate-800 shadow-xl mx-auto"
                            alt="avatar"
                        />
                        <div className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-4 border-slate-900 rounded-full"></div>
                    </div>

                    <h2 className="text-2xl font-black text-white mt-4 italic tracking-tight">@{profile?.username}</h2>
                    <p className="text-slate-400 text-sm font-medium">Software Engineer • Creative Thinker</p>

                    <div className="flex justify-center gap-2 mt-6">
                        <div className="bg-slate-800/50 px-4 py-2 rounded-xl border border-slate-700">
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Followers</p>
                            <p className="text-lg font-black text-white">1.2k</p>
                        </div>
                        <div className="bg-slate-800/50 px-4 py-2 rounded-xl border border-slate-700">
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Friends</p>
                            <p className="text-lg font-black text-white">452</p>
                        </div>
                    </div>

                    <p className="text-slate-500 text-sm mt-6 italic">
                        {profile?.bio || "No bio yet. This user is too Busy being Awesome."}
                    </p>

                    <div className="mt-8 space-y-3">
                        {isMe ? (
                            <button className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all border border-slate-700 uppercase tracking-widest text-xs">Edit My Profile</button>
                        ) : (
                            <>
                                <button
                                    onClick={sendFriendRequest}
                                    disabled={requestSent}
                                    className={`w-full py-3 rounded-xl font-bold transition-all uppercase tracking-widest text-xs shadow-lg ${requestSent ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-600/20'}`}
                                >
                                    {requestSent ? "Friend Request Sent" : "Add Friend"}
                                </button>
                                <button className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all border border-slate-700 uppercase tracking-widest text-xs">Send Direct Message</button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

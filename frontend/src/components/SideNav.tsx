"use client";

import { useRouter } from "next/navigation";

export default function SideNav({ user, onViewProfile }: { user: any, onViewProfile: () => void }) {
    const router = useRouter();

    const handleLogout = () => {
        localStorage.clear();
        router.push("/login");
    };

    return (
        <div className="w-16 h-full bg-slate-950 border-r border-slate-800 flex flex-col items-center py-6 justify-between z-50">
            {/* Top: Logo & Main Nav */}
            <div className="flex flex-col items-center gap-6">
                <div className="w-10 h-10 bg-gradient-to-br from-sky-400 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-sky-500/20 mb-4">
                    <span className="text-white font-black text-xl italic">M</span>
                </div>

                <button className="p-3 bg-sky-500/10 text-sky-400 rounded-xl hover:bg-sky-500/20 transition-all group relative">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap font-bold uppercase tracking-widest pointer-events-none">Messages</span>
                </button>

                <button className="p-3 text-slate-500 hover:text-sky-400 rounded-xl hover:bg-sky-500/10 transition-all group relative">
                    <div className="relative">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                        </svg>
                        <div className="absolute top-0 right-0 w-2 h-2 bg-rose-500 rounded-full border-2 border-slate-950"></div>
                    </div>
                    <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap font-bold uppercase tracking-widest pointer-events-none">Notifications</span>
                </button>

                <button className="p-3 text-slate-500 hover:text-emerald-400 rounded-xl hover:bg-emerald-500/10 transition-all group relative">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap font-bold uppercase tracking-widest pointer-events-none">People</span>
                </button>
            </div>

            {/* Bottom: Profile & Settings */}
            <div className="flex flex-col items-center gap-4">
                <button className="p-3 text-slate-500 hover:text-slate-200 rounded-xl hover:bg-slate-800 transition-all group relative">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap font-bold uppercase tracking-widest pointer-events-none">General Settings</span>
                </button>

                <div className="relative group p-1 flex items-center justify-center cursor-pointer mb-2">
                    <img
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`}
                        className="w-10 h-10 rounded-full border-2 border-slate-700 hover:border-sky-500 transition-all shadow-xl"
                        alt="my profile"
                    />
                    <div className="absolute bottom-1 right-1 w-3 h-3 bg-emerald-500 border-2 border-slate-950 rounded-full"></div>

                    {/* User Popup Mini Card */}
                    <div className="absolute left-16 bottom-0 w-48 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl opacity-0 group-hover:opacity-100 transition-all pointer-events-none group-hover:pointer-events-auto">
                        <p className="font-black text-white italic tracking-tight truncate">@{user?.username}</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-3">Logged in</p>
                        <div className="h-px bg-slate-800 mb-3"></div>
                        <button onClick={onViewProfile} className="w-full text-left text-xs py-2 text-slate-400 hover:text-white transition-all font-medium">My Profile</button>
                        <button className="w-full text-left text-xs py-2 text-slate-400 hover:text-white transition-all font-medium">Account Security</button>
                        <button onClick={handleLogout} className="w-full text-left text-xs py-2 text-rose-500 hover:text-rose-400 transition-all font-bold">Log out</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

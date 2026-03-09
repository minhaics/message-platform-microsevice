"use client";

import { useMemo, useState } from "react";

interface ConversationInfoProps {
    friend: { id: string; username: string };
    messages: Array<{
        content?: string;
        created_at?: string;
    }>;
}

type MediaItem = {
    name: string;
    path: string;
    ext: string;
    type: "image" | "video";
};

type FileItem = {
    name: string;
    path: string;
    ext: string;
};

type LinkItem = {
    url: string;
    domain: string;
};

const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"]);
const VIDEO_EXTS = new Set(["mp4", "mov", "avi", "mkv", "webm"]);

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const extractLinks = (text: string): string[] => {
    const matches = text.match(/https?:\/\/[^\s]+/gi);
    return matches || [];
};

const parseFilePayload = (content: string): { name: string; path: string } | null => {
    if (!content.startsWith("FILE:")) return null;
    const [, raw] = content.split("FILE:");
    const [name, path] = raw.split("|");
    if (!name || !path) return null;
    return { name, path };
};

const getExt = (name: string): string => {
    const parts = name.toLowerCase().split(".");
    return parts.length > 1 ? parts[parts.length - 1] : "unknown";
};

const EmptyBlock = ({ message }: { message: string }) => (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-center text-xs text-slate-500 italic">
        {message}
    </div>
);

export default function ConversationInfo({ friend, messages }: ConversationInfoProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [mediaFormat, setMediaFormat] = useState("all");
    const [fileFormat, setFileFormat] = useState("all");
    const [linkDomain, setLinkDomain] = useState("all");
    const [openSection, setOpenSection] = useState({
        media: true,
        files: true,
        links: true,
    });

    const parsed = useMemo(() => {
        const media: MediaItem[] = [];
        const files: FileItem[] = [];
        const links: LinkItem[] = [];

        for (const msg of messages) {
            const content = msg.content || "";
            const file = parseFilePayload(content);
            if (file) {
                const ext = getExt(file.name);
                if (IMAGE_EXTS.has(ext)) {
                    media.push({ ...file, ext, type: "image" });
                } else if (VIDEO_EXTS.has(ext)) {
                    media.push({ ...file, ext, type: "video" });
                } else {
                    files.push({ ...file, ext });
                }
                continue;
            }

            const urls = extractLinks(content);
            for (const url of urls) {
                try {
                    const parsedUrl = new URL(url);
                    links.push({ url, domain: parsedUrl.hostname.replace("www.", "") });
                } catch {
                    links.push({ url, domain: "unknown" });
                }
            }
        }

        return { media, files, links };
    }, [messages]);

    const keyword = searchTerm.trim().toLowerCase();

    const mediaFormats = useMemo(
        () => ["all", ...Array.from(new Set(parsed.media.map((item) => item.ext))).sort()],
        [parsed.media],
    );
    const fileFormats = useMemo(
        () => ["all", ...Array.from(new Set(parsed.files.map((item) => item.ext))).sort()],
        [parsed.files],
    );
    const linkDomains = useMemo(
        () => ["all", ...Array.from(new Set(parsed.links.map((item) => item.domain))).sort()],
        [parsed.links],
    );

    const filteredMedia = parsed.media.filter((item) => {
        const matchFormat = mediaFormat === "all" || item.ext === mediaFormat;
        const matchSearch = !keyword || item.name.toLowerCase().includes(keyword);
        return matchFormat && matchSearch;
    });

    const filteredFiles = parsed.files.filter((item) => {
        const matchFormat = fileFormat === "all" || item.ext === fileFormat;
        const matchSearch = !keyword || item.name.toLowerCase().includes(keyword);
        return matchFormat && matchSearch;
    });

    const filteredLinks = parsed.links.filter((item) => {
        const matchDomain = linkDomain === "all" || item.domain === linkDomain;
        const matchSearch = !keyword || item.url.toLowerCase().includes(keyword);
        return matchDomain && matchSearch;
    });

    const toggleSection = (key: "media" | "files" | "links") => {
        setOpenSection((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div className="w-80 h-full bg-slate-950 border-l border-slate-700/50 flex flex-col overflow-hidden">
            <div className="p-6 text-center border-b border-slate-700/30">
                <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friend.username}`}
                    className="w-20 h-20 rounded-full border-2 border-slate-700 shadow-2xl mx-auto"
                    alt="avatar"
                />
                <h3 className="font-black text-white text-lg tracking-tight mt-3 truncate">
                    {friend.id === "my-cloud" ? "Cloud của tôi" : `@${friend.username}`}
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">Thông tin hội thoại</p>
            </div>

            <div className="p-4 border-b border-slate-700/30">
                <input
                    type="text"
                    placeholder="Tìm theo tên file/link..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-300 outline-none focus:ring-1 ring-sky-500/50 transition-all font-medium"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
                <section className="rounded-2xl border border-slate-800 bg-slate-900/40">
                    <button
                        onClick={() => toggleSection("media")}
                        className="w-full flex items-center justify-between px-4 py-3 text-left"
                    >
                        <span className="text-sm font-black text-slate-200">Ảnh/Video</span>
                        <span className="text-[10px] text-slate-500">{filteredMedia.length}</span>
                    </button>
                    {openSection.media && (
                        <div className="px-4 pb-4 space-y-3">
                            <div className="flex flex-wrap gap-1">
                                {mediaFormats.map((fmt) => (
                                    <button
                                        key={fmt}
                                        onClick={() => setMediaFormat(fmt)}
                                        className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                                            mediaFormat === fmt
                                                ? "bg-sky-600/25 text-sky-300 border border-sky-500/40"
                                                : "bg-slate-900 text-slate-500 border border-slate-800"
                                        }`}
                                    >
                                        {fmt}
                                    </button>
                                ))}
                            </div>
                            {filteredMedia.length === 0 && <EmptyBlock message="Chưa có ảnh/video đúng bộ lọc." />}
                            {filteredMedia.length > 0 && (
                                <div className="grid grid-cols-3 gap-2">
                                    {filteredMedia.map((item, idx) => (
                                        <a
                                            key={`${item.path}-${idx}`}
                                            href={`${API_BASE_URL}/storage/download?path=${encodeURIComponent(item.path)}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="aspect-square rounded-lg border border-slate-800 bg-slate-900 flex items-center justify-center text-[10px] text-slate-400 hover:text-sky-300 hover:border-sky-500/40 transition-all text-center px-1"
                                        >
                                            {item.type === "image" ? "IMG" : "VID"}<br />.{item.ext}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900/40">
                    <button
                        onClick={() => toggleSection("files")}
                        className="w-full flex items-center justify-between px-4 py-3 text-left"
                    >
                        <span className="text-sm font-black text-slate-200">File</span>
                        <span className="text-[10px] text-slate-500">{filteredFiles.length}</span>
                    </button>
                    {openSection.files && (
                        <div className="px-4 pb-4 space-y-3">
                            <div className="flex flex-wrap gap-1">
                                {fileFormats.map((fmt) => (
                                    <button
                                        key={fmt}
                                        onClick={() => setFileFormat(fmt)}
                                        className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                                            fileFormat === fmt
                                                ? "bg-emerald-600/25 text-emerald-300 border border-emerald-500/40"
                                                : "bg-slate-900 text-slate-500 border border-slate-800"
                                        }`}
                                    >
                                        {fmt}
                                    </button>
                                ))}
                            </div>
                            {filteredFiles.length === 0 && <EmptyBlock message="Chưa có file đúng bộ lọc." />}
                            {filteredFiles.length > 0 && (
                                <div className="space-y-2">
                                    {filteredFiles.map((item, idx) => (
                                        <a
                                            key={`${item.path}-${idx}`}
                                            href={`${API_BASE_URL}/storage/download?path=${encodeURIComponent(item.path)}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex items-center justify-between p-2 rounded-lg border border-slate-800 hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-xs text-slate-200 truncate font-semibold">{item.name}</p>
                                                <p className="text-[10px] text-slate-500 uppercase">.{item.ext}</p>
                                            </div>
                                            <span className="text-[10px] text-emerald-300 font-bold uppercase">Open</span>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900/40">
                    <button
                        onClick={() => toggleSection("links")}
                        className="w-full flex items-center justify-between px-4 py-3 text-left"
                    >
                        <span className="text-sm font-black text-slate-200">Link</span>
                        <span className="text-[10px] text-slate-500">{filteredLinks.length}</span>
                    </button>
                    {openSection.links && (
                        <div className="px-4 pb-4 space-y-3">
                            <div className="flex flex-wrap gap-1">
                                {linkDomains.map((domain) => (
                                    <button
                                        key={domain}
                                        onClick={() => setLinkDomain(domain)}
                                        className={`px-2 py-1 rounded-full text-[10px] font-bold tracking-wide ${
                                            linkDomain === domain
                                                ? "bg-amber-600/25 text-amber-300 border border-amber-500/40"
                                                : "bg-slate-900 text-slate-500 border border-slate-800"
                                        }`}
                                    >
                                        {domain}
                                    </button>
                                ))}
                            </div>
                            {filteredLinks.length === 0 && <EmptyBlock message="Chưa có link đúng bộ lọc." />}
                            {filteredLinks.length > 0 && (
                                <div className="space-y-2">
                                    {filteredLinks.map((item, idx) => (
                                        <a
                                            key={`${item.url}-${idx}`}
                                            href={item.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="block p-2 rounded-lg border border-slate-800 hover:border-amber-500/40 hover:bg-amber-500/5 transition-all"
                                        >
                                            <p className="text-[10px] text-amber-300 font-bold uppercase">{item.domain}</p>
                                            <p className="text-xs text-slate-300 truncate">{item.url}</p>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

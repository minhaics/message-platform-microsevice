"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";

export default function FileUploader() {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);

        try {
            // 1. Get Presigned URL from Storage Service via Gateway
            const { upload_url, storage_path } = await apiFetch(`/storage/upload-url?filename=${file.name}&content_type=${file.type}`);

            // 2. Upload DIRECTLY to MinIO
            const uploadRes = await fetch(upload_url, {
                method: "PUT",
                body: file,
                headers: { "Content-Type": file.type }
            });

            if (!uploadRes.ok) throw new Error("Upload to Cloud failed.");

            // 3. Confirm to Storage Service
            await apiFetch("/storage/confirm", {
                method: "POST",
                body: JSON.stringify({
                    filename: file.name,
                    storage_path: storage_path,
                    content_type: file.type,
                    size: file.size
                })
            });

            alert("File uploaded to Cloud successfully!");
            setFile(null);
        } catch (err: any) {
            alert(err.message);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
            <h2 className="text-xl font-bold text-emerald-400">Cloud Storage</h2>
            <div className="border-2 border-dashed border-slate-600 rounded-xl p-8 text-center space-y-4 hover:border-emerald-500 transition-all">
                <input
                    type="file"
                    className="hidden"
                    id="fileInput"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                <label htmlFor="fileInput" className="cursor-pointer block">
                    <svg className="w-12 h-12 text-slate-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <span className="text-slate-300 font-medium">
                        {file ? file.name : "Drop files to Cloud"}
                    </span>
                </label>

                {file && !uploading && (
                    <button
                        onClick={handleUpload}
                        className="w-full bg-emerald-600 py-2 rounded-lg font-bold hover:bg-emerald-500 transition-all"
                    >
                        Upload to MinIO
                    </button>
                )}

                {uploading && (
                    <div className="w-full bg-slate-700 rounded-full h-2">
                        <div className="bg-emerald-500 h-2 rounded-full animate-pulse" style={{ width: '70%' }}></div>
                    </div>
                )}
            </div>
        </div>
    );
}

"use client";

import React, { useState } from "react";

import { toast } from "sonner";
import ClipCard from "./ClipCard";

const FileCard = ({ file }: { file: any }) => {
    const [expanded, setExpanded] = useState(false);

    const deleteFile = async () => {
        if (!confirm("Are you sure you want to delete this file?")) return;

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/upload/${file.id}`, {
                method: "DELETE",
                credentials: "include",
            });

            if (response.ok) {
                toast.success(`File successfully deleted`);
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            } else {
                const data = await response.json();
                toast.error(data.error || "Failed to delete file");
            }
        } catch (err) {
            console.error("Delete error:", err);
            toast.error(`An error occurred while deleting the file`);
        }
    }

    if (!file) return null;

    // Format metadata for display
    const clip = {
        id: file.id?.toString() || "unknown",
        title: file.title || file.original_name || "Untitled Video",
        date: file.footage_date ? new Date(file.footage_date).toLocaleDateString() : "No Date",
        duration: file.duration ? `${Math.floor(file.duration / 60)}:${(file.duration % 60).toString().padStart(2, '0')}` : "00:00",
    };

    const metadata = {
        resolution: file.width && file.height ? `${file.width} × ${file.height}` : "Unknown",
        fps: file.fps ? Math.round(file.fps).toString() : "Unknown",
        totalFrames: file.total_frames ? file.total_frames.toLocaleString() : "Unknown",
        uploaded: new Date(file.uploaded_at).toLocaleDateString(),
        videoSize: file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : "Unknown",
        videoLength: clip.duration,
    };

    return (
        <>
            <ClipCard
                {...clip}
                onClick={() => setExpanded(true)}
            />

            {/* Expanded Modal — FileCard only */}
            {expanded && (
                <div
                    onClick={() => setExpanded(false)}
                    className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-zinc-900 rounded-xl w-[900px] max-w-[95%] p-6 border border-zinc-800"
                    >
                        <h2 className="text-white text-lg font-semibold mb-4">
                            {clip.title}
                        </h2>

                        <div className="w-full h-96 bg-zinc-800 rounded-lg mb-5 flex items-center justify-center text-zinc-500">
                            Large Preview Area
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
                            {[
                                { label: "Resolution", value: metadata.resolution },
                                { label: "FPS", value: metadata.fps },
                                { label: "Total Frames", value: metadata.totalFrames },
                                { label: "Uploaded", value: metadata.uploaded },
                                { label: "Video Size", value: metadata.videoSize },
                                { label: "Video Length", value: metadata.videoLength },
                            ].map(({ label, value }) => (
                                <div
                                    key={label}
                                    className="flex flex-col gap-1 bg-zinc-800 rounded-lg px-4 py-3 border border-zinc-700"
                                >
                                    <span className="text-zinc-400 text-[11px] font-medium uppercase tracking-wide">
                                        {label}
                                    </span>
                                    <span className="text-white text-sm font-semibold">
                                        {value}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={deleteFile}
                                className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-medium transition text-white"
                            >
                                Delete
                            </button>
                            <button
                                onClick={() => setExpanded(false)}
                                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-sm font-medium transition text-white"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default FileCard;
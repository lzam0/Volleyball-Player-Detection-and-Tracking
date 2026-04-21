"use client";

import React, { useState } from "react";

import { toast } from "sonner";
import ClipCard from "./ClipCard";

type FileCardProps = {
    file: any;
    mode?: 'media' | 'results' | 'all';
}

const FileCard = ({ file, mode = 'media' }: FileCardProps) => {
    // Expanded state
    const [expanded, setExpanded] = useState(false);

    // Check if this card represents an analysed output (media_type comes from the media view)
    const isResult = file.media_type === 'result';

    // Delete file
    const deleteFile = async () => {
        if (!confirm("Are you sure you want to delete this file?")) return;

        // Result assets: delete only the generated file, not the original upload
        const url = isResult
            ? `${process.env.NEXT_PUBLIC_API_URL}/upload/asset/${file.media_id}`
            : `${process.env.NEXT_PUBLIC_API_URL}/upload/${file.file_id}`;

        try {
            const response = await fetch(url, {
                method: "DELETE",
                credentials: "include",
            });

            // Check response
            if (response.ok) {
                // Success Message
                toast.success(`File successfully deleted`);
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            } else {
                // Error Message
                const data = await response.json();
                toast.error(data.error || "Failed to delete file");
            }
        } catch (err) {
            // Error Message
            console.error("Delete error:", err);
            toast.error(`An error occurred while deleting the file`);
        }
    }

    // If there is no file
    if (!file) return null;

    // Format metadata for display
    const clip = {
        id: file.id?.toString() || "unknown",
        title: file.title || file.display_name || "Untitled Video",
        date: file.footage_date ? new Date(file.footage_date).toLocaleDateString() : "No Date",

        // Mode-aware timestamp - results = date analysed, media = date uploaded
        timestamp: new Date(file.created_at).toLocaleString(),

        duration: file.duration ? `${Math.floor(file.duration / 60)}:${(file.duration % 60).toString().padStart(2, '0')}` : "00:00",
    };

    const metadata = {
        resolution: file.width && file.height ? `${file.width} × ${file.height}` : "Unknown",
        fps: file.fps ? Math.round(file.fps).toString() : "Unknown",
        totalFrames: file.total_frames ? file.total_frames.toLocaleString() : "Unknown",
        videoSize: file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : "Unknown",
        videoLength: clip.duration,

        // Mode-aware timestamp - results = date analysed, media = date uploaded
        timestamp: new Date(file.created_at).toLocaleString(),
    };

    const fileId = file.file_id || file.id;
    const videoUrl = isResult
        ? `${process.env.NEXT_PUBLIC_API_URL}/video/asset/${file.media_id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/video/${fileId}/input`;

    return (
        <>
            <ClipCard
                {...clip}
                model={isResult ? file.model_used ?? undefined : undefined}
                onClick={() => setExpanded(true)}
            />

            {/* Expanded Modal — FileCard only */}
            {expanded && (
                <div
                    onClick={() => setExpanded(false)}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 px-4 transition-all duration-300"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl w-[900px] max-w-[95%] p-7 border border-brand/20 shadow-2xl shadow-brand/10"
                    >
                        <div className="flex justify-between items-center mb-5">
                            <h2 className="text-dark-200 text-xl font-bold tracking-tight">
                                {clip.title}
                            </h2>
                        </div>

                        {/* Video Preview */}
                        <div className="w-full h-96 bg-slate-50 border border-slate-100 rounded-xl mb-6 shadow-inner flex items-center justify-center text-light-200 overflow-hidden relative">
                            {videoUrl ? (
                                <video
                                    src={videoUrl}
                                    controls
                                    autoPlay
                                    className="w-full h-[100%] max-h-full object-contain"
                                    onError={(e) => console.error("Video load error:", videoUrl, e)}
                                />
                            ) : (
                                "No preview available"
                            )}
                        </div>

                        {/* Content */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                            {[
                                { label: "Resolution", value: metadata.resolution },
                                { label: "FPS", value: metadata.fps },
                                { label: "Total Frames", value: metadata.totalFrames },
                                { label: isResult ? "Result Created" : "Uploaded", value: metadata.timestamp },
                                { label: "Video Size", value: metadata.videoSize },
                                { label: "Video Length", value: metadata.videoLength },
                            ].map(({ label, value }) => (
                                <div
                                    key={label}
                                    className="flex flex-col gap-1.5 bg-brand/5 hover:bg-brand/10 transition-colors duration-200 rounded-xl px-5 py-4 border border-brand/10 shadow-sm"
                                >
                                    <span className="text-brand flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                                        {label}
                                    </span>
                                    <span className="text-dark-200 text-sm font-semibold">
                                        {value}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-end gap-3 pt-5 border-t border-slate-100">
                            <button
                                onClick={deleteFile}
                                className="px-5 py-2.5 bg-red-50 text-red-600 hover:bg-red-500 hover:text-white rounded-xl text-sm font-semibold transition-all duration-200 w-full sm:w-auto"
                            >
                                Delete File
                            </button>
                            <button
                                onClick={() => setExpanded(false)}
                                className="px-5 py-2.5 bg-brand hover:bg-brand/90 text-white rounded-xl shadow-drop-1 hover:shadow-drop-2 text-sm font-semibold transition-all duration-200 w-full sm:w-auto"
                            >
                                Close Preview
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default FileCard;
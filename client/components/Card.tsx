"use client"
import React, { useState } from 'react'
import Thumbnail from './Thumbnail'

const Card = () => {
    const [expanded, setExpanded] = useState(false)

    // Placeholder metadata — replace with real props later
    const metadata = {
        resolution: "1920 × 1080",
        fps: "30",
        totalFrames: "18,000",
        uploaded: "03/04/2026",
        videoSize: "512 MB",
        videoLength: "00:00",
    }

    return (
        <>
            {/* Card */}
            <div
                onClick={() => setExpanded(true)}
                className="file-card group"
            >
                {/* Thumbnail */}
                <div className="relative w-full h-36 bg-zinc-950">
                    <Thumbnail />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>

                {/* Content */}
                <div className="p-3">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="card-title line-clamp-2">
                            Untitled Video
                        </h3>
                        <span className="file-card-details">
                            00:00
                        </span>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                            <span className="file-date">Date:</span>
                            <span className="file-date font-medium">
                                Example Date [MM/DD/YYYY]
                            </span>
                        </div>

                        <button
                            onClick={(e) => e.stopPropagation()}
                            className="p-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all duration-200"
                        >
                            ⋮
                        </button>
                    </div>
                </div>
            </div>

            {/* Expanded Modal */}
            {expanded && (
                <div
                    onClick={() => setExpanded(false)}
                    className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-zinc-900 rounded-xl w-[900px] max-w-[95%] p-6 border border-zinc-800"
                    >
                        {/* Title */}
                        <h2 className="text-white text-lg font-semibold mb-4">
                            Untitled Video
                        </h2>

                        {/* Preview */}
                        <div className="w-full h-96 bg-zinc-800 rounded-lg mb-5 flex items-center justify-center text-zinc-500">
                            Large Preview Area
                        </div>

                        {/* Metadata */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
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

                        {/* Footer */}
                        <div className="flex justify-end">
                            <button
                                onClick={() => setExpanded(false)}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium transition text-white"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

export default Card
import React from 'react'


// Generate a thumbnail for the media file as a no preview image for now
// However this will be done later with a js component to generate thumbnails from the media files
const Thumbnail = () => (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-800 to-zinc-900">
        <svg
            className="w-10 h-10 text-zinc-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
        >
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 10l4.553-2.277A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"
            />
        </svg>
        <span className="text-xs text-zinc-600 font-medium tracking-wider uppercase">
            No Preview
        </span>
    </div>
);

export default Thumbnail
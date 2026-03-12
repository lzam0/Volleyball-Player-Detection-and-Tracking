"use client";

import React, { useState, useEffect } from 'react'
import FileCard from './FileCard'

type GalleryMode = 'media' | 'result' | 'all';

const Gallery = ({
    endpoint = "/upload",
    mode = "all"
}: {
    endpoint?: string;
    mode?: GalleryMode;
}) => {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);

    // Refresh file gallery
    useEffect(() => {
        const fetchFiles = async () => {
            try {
                // Fetch files from API regarding the endpoint 
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
                    credentials: "include"
                });

                // Check response
                if (!res.ok) throw new Error("Failed to fetch files");

                // Set files
                const data = await res.json();

                // Filter client-side to be extra safe
                const filtered = data.filter((file: any) => {
                    if (mode === 'all') return true;
                    if (mode === 'media') return file.media_type === 'uploaded';
                    if (mode === 'result') return file.media_type === 'result';
                    return true;
                });
                setFiles(filtered);
            } catch (err) {
                // Log error
                console.error("Error fetching gallery files:", err);
            } finally {
                // Set loading to false
                setLoading(false);
            }
        };

        // Fetch files
        fetchFiles();
    }, [endpoint, mode]);

    // Loading Indicator
    if (loading) return <div className="text-light-200 mt-10">Loading media...</div>;

    // If there are no files
    if (files.length === 0) return (
        <div className="text-light-200 mt-10">
            {mode === 'result'
                ? "No results yet. Analyse some footage to get started!"
                : "No media found. Upload some footage to get started!"}
        </div>
    );

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 mt-6">
            {files.map((file: any) => (
                <FileCard key={file.media_id} file={file} mode={mode} />
            ))}
        </div>
    );
};

export default Gallery
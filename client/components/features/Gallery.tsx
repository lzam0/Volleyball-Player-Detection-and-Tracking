"use client";

import React, { useState, useEffect } from 'react'
import FileCard from './FileCard'

const Gallery = ({ endpoint = "/upload" }: { endpoint?: string }) => {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);

    // Refresh file gallery
    useEffect(() => {
        const fetchFiles = async () => {
            try {
                // Fetch files from API
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
                    credentials: "include"
                });

                // Check response
                if (!res.ok) throw new Error("Failed to fetch files");

                // Set files
                const data = await res.json();
                setFiles(data);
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
    }, [endpoint]);

    if (loading) return <div className="text-light-200 mt-10">Loading media...</div>;
    if (files.length === 0) return <div className="text-light-200 mt-10">No media found. Upload some footage to get started!</div>;

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 mt-6">
            {files.map((file: any) => (
                <FileCard key={file.id} file={file} />
            ))}
        </div>
    );
};

export default Gallery
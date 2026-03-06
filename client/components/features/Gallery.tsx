"use client";

import React, { useState, useEffect } from 'react'
import FileCard from './FileCard'

const Gallery = () => {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFiles = async () => {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}upload`, {
                    credentials: "include"
                });
                if (!res.ok) throw new Error("Failed to fetch files");
                const data = await res.json();
                setFiles(data);
            } catch (err) {
                console.error("Error fetching gallery files:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchFiles();
    }, []);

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
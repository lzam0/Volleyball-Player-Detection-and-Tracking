"use client";

import React, { useState, useEffect } from 'react'
import FileCard from './FileCard'

const Gallery = () => {
    const [files, setFiles] = useState([]);
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 mt-6">
            {/* TODO: Map through the media files */}
            {/* TODO: Order Files */}

            {/* File Cards */}
            <FileCard />
        </div>
    )
}

export default Gallery
import React from 'react'
import Card from './Card'

const Gallery = () => {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 mt-6">
            {/* TODO: Map through the media files */}
            {/* TODO: Order Files */}

            {/* File Cards */}
            <Card />
            <Card />
            <Card />
            <Card />
            <Card />
            <Card />
            <Card />
            <Card />
            <Card />
            <Card />
        </div>
    )
}

export default Gallery
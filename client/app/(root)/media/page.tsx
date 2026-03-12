"use client";

import React, { useState } from 'react'
import Gallery from '@/components/features/Gallery'
import Sort from '@/components/features/Sort'
import Filter from '@/components/features/Filter'

type FilterValue = 'uploaded' | 'result' | 'all';

const MediaPage = () => {
  // Default value
  const [filter, setFilter] = useState<FilterValue>('all');

  // Endpoint map
  const endpointMap = {
    all: '/files/media?type=all',
    uploaded: '/files/media?type=uploaded',
    result: '/files/media?type=result'
  };

  // Mode map
  const modeMap: Record<FilterValue, 'media' | 'result' | 'all'> = {
    all: 'all',
    uploaded: 'media',
    result: 'result',
  };

  return (
    <div className="page-container">
      <section className="w-full">
        <h1 className="h1 capitalize">Media Gallery</h1>
        <p className="text-light-200 text-sm">Manage your uploaded and analysed media files</p>

        <div className="sort-container">
          <Sort />
        </div>

        <div className="filter-container">
          <Filter value={filter} onChange={setFilter} />
        </div>

        <Gallery endpoint={endpointMap[filter]} mode={modeMap[filter]} />

      </section>
    </div>
  )
}

export default MediaPage
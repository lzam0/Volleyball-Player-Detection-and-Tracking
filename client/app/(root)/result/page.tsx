import React from 'react'
import Gallery from '@/components/features/Gallery'

const ResultPage = () => {
    return (
        <div className="page-container">
            <section className="w-full">
                <h1 className="h1 capitalize">Results</h1>
                <Gallery endpoint='/upload/analysed' />
            </section>
        </div>
    )
}

export default ResultPage
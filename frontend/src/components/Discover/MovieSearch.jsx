import { Calendar, CalendarSearch, Locate, MapPin, Search } from 'lucide-react'
import React from 'react'
import { Button } from '@/components/ui/button'
import MovieCards from './MovieCards'

const MovieSearch = () => {
    return (
        <div className='flex py-15 pt-20'>
            <div>
                <div className='text-7xl font-bold py-2'>
                    <p>Book Movies Faster Than Ever</p>
                </div>
                <div className='text-white opacity-40 text-xl pr-30 py-2'>Discover upcoming movies, watch trailers, and reserve your seats instantly.</div>
                <div className='flex py-5'>
                    <div className='flex pl-10'>
                        <input className='pl-8 outline-none' type="text" placeholder='Search' />
                        <Search className='absolute' />
                    </div>
                    <div className='flex'>
                        <input className='pl-8 outline-none' type="text" placeholder='Location' />
                        <MapPin className='absolute' />
                    </div>
                    <div className='flex'>
                        <input className='pl-8 outline-none' type="text" placeholder='Date' disabled />
                        <CalendarSearch className='absolute' />
                    </div>
                </div>
                <div className='py-2 flex items-center gap-3'>
                    <button className="bg-gradient-to-r from-blue-600 to-red-600 text-white font-semibold rounded-full p-1">
                        <span className="flex w-full bg-gray-900 text-white rounded-full p-2 px-5">
                            Book Now
                        </span>
                    </button>
                    <button className='border-3 border-[#21232D] p-2 px-4 rounded-full'>Watch Trailers</button>
                </div>
            </div>
            <MovieCards />
        </div>
    )
}

export default MovieSearch

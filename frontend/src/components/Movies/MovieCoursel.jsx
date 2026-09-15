import React, { useEffect, useState } from 'react'
import NavigationButton from '../Discover/NavigationButton'
import { motion } from 'framer-motion'
import MovieCards from './MovieCards'
import { Link } from 'react-router-dom'
const MovieCoursel = ({ title, data }) => {
    const [x, setX] = useState(0);
    const [selected, setSelected] = useState(0);
    const last = data?.length - 5

    const handleNext = () => {
        setX((x) => x - 265);
        setSelected((selected) => selected + 1);
    }

    const handlePrev = () => {
        setX((x) => x + 265);
        setSelected((selected) => selected - 1);
    }
    return (
        <div className='py-7 overflow-x-hidden'>
            <div className='py-3 flex justify-between items-center'>
                <div className='text-2xl'>{title}</div>
                <div><NavigationButton handleNext={handleNext} handlePrev={handlePrev} selected={selected} last={last}/></div>
            </div>
            <motion.div animate={{ x }} transition={{ type: "spring" }} className='flex flex-row gap-4'>
                {data &&
                    data.map((movie,i) => <Link className='flex' to={`/movies/${movie.id}`} key={movie.id}><MovieCards key={movie.id} data={movie} selected={i === selected} /> </Link>)
                }
            </motion.div>
        </div>
    )
}

export default MovieCoursel

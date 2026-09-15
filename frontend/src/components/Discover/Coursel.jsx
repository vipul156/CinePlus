import React, { useEffect, useState } from 'react'
import Cards from './Cards'
import NavigationButton from './NavigationButton'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
const Coursel = ({title, data}) => {
      const [x, setX] = useState(0);
      const [selected, setSelected] = useState(0);
      const last = data?.length - 8
    
      const handleNext = () => {
        setX((x) => x - 165);
        setSelected((selected) => selected + 1);
      }
    
      const handlePrev = () => {
        setX((x) => x + 165);
        setSelected((selected) => selected - 1);
      }
  return (
    <div className='py-2 overflow-x-hidden'>
      <div className='py-4 flex justify-between items-center'>
        <div className='text-2xl'>{title}</div>
        <div><NavigationButton handleNext={handleNext} selected={selected} last={last} handlePrev={handlePrev}/></div>
      </div>
      <motion.div animate={{x}} transition={{type: "spring"}} className='flex flex-row gap-4'>
        {data &&
          data.map((movie, i) => <Link to={`/movies/${movie.id}`} className='flex' key={movie.id}><Cards data={movie}  selected={i === selected}/></Link>)
        }
      </motion.div>
    </div>
  )
}

export default Coursel

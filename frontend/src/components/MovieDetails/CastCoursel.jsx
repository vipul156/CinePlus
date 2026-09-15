import React, { useEffect, useState } from 'react'
import Cast from './Cast'
import NavigationButton from '../Discover/NavigationButton'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
const CastCoursel = ({casts}) => {
      const [x, setX] = useState(0);
      const [selected, setSelected] = useState(0);
      const last = casts?.length - 4
      const handleNext = () => {
        setX((x) => x - 381);
        setSelected((selected) => selected + 4);

      }
    
      const handlePrev = () => {
        setX((x) => x + 381);
        setSelected((selected) => selected - 4);
      }
  return (
    <div className='overflow-x-hidden'>
      <div className='flex justify-between items-center'>
        <div className='text-xl font-bold'>Cast</div>
        <div><NavigationButton handleNext={handleNext} selected={selected} last={last} handlePrev={handlePrev}/></div>
      </div>
      <motion.div animate={{x}} transition={{type: "spring"}} className='flex flex-row gap-4'>
        {casts &&
          casts.map((cast, i) => <Cast data={cast} key={i} />)
        }
      </motion.div>
    </div>
  )
}

export default CastCoursel

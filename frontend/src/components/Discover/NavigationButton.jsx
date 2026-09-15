import { ChevronLeft, ChevronRight } from 'lucide-react'
import React from 'react'

const NavigationButton = ({handleNext, handlePrev, selected, last}) => {
  return (
    <div className='flex justify-center items-center gap-2'>
      <div onClick={handlePrev} style={selected === 0 ? {pointerEvents: 'none', opacity: '0.4'} : {pointerEvents: 'all'}} className='rounded-full bg-[#21232D] p-1 hover:cursor-pointer'><ChevronLeft /></div>
      <div onClick={handleNext} style={selected >= last ? {pointerEvents: 'none', opacity: '0.4'} : {pointerEvents: 'all'}} className='rounded-full bg-[#21232D] p-1 hover:cursor-pointer'><ChevronRight /></div>
    </div>
  )
}

export default NavigationButton

import React, { useEffect, useState } from 'react'
import Cards from './Cards'
import NavigationButton from './NavigationButton'
import { useAppContext } from '../../context/AppProvider'
import Coursel from './Coursel'

const CommingSoon = () => {
  const { upcomingMovies } = useAppContext();
  return (
    <div className='py-7'>
      <Coursel title='Comming Soon' data={upcomingMovies}/>
    </div>
  )
}

export default CommingSoon

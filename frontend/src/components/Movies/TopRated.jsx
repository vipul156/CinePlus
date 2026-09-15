import React, { useEffect, useState } from 'react'
import { useAppContext } from '../../context/AppProvider'
import MovieCoursel from './MovieCoursel'

const TopRated = () => {
    const { topRatedMovies } = useAppContext();
  return (
    <div>
        <MovieCoursel title='Top Rated' data={topRatedMovies}/>
    </div>
  )
}

export default TopRated

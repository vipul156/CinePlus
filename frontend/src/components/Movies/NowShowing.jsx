import React, { useEffect, useState } from 'react'
import { useAppContext } from '../../context/AppProvider'
import MovieCoursel from './MovieCoursel'

const NowShowing = () => {
  const { playingMovies } = useAppContext();
  return (
    <div>
        <MovieCoursel title='Now Playing' data={playingMovies}/>
    </div>
  )
}

export default NowShowing

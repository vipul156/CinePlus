import React, { useEffect, useState } from 'react'
import { useAppContext } from '../../context/AppProvider'
import Coursel from './Coursel'

const Trending = () => {
  const [trending, setTrending] = useState();
  const { playingMovies } = useAppContext();
  useEffect(() => {
    playingMovies && setTrending(playingMovies.sort((a, b) => b.vote_count - a.vote_count));
  }, [playingMovies])
  return (
    <div>
      <Coursel title='Trending' data={trending}/>
    </div>
  )
}

export default Trending

import React from 'react'
import MovieSearch from '../components/Discover/MovieSearch'
import Trending from '../components/Discover/Trending'
import CommingSoon from '../components/Discover/CommingSoon'

const Discover = () => {
  return (
    <div>
      <MovieSearch/>
      <Trending/>
      <CommingSoon/>
    </div>
  )
}

export default Discover

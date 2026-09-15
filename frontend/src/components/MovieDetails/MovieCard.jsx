import React, { useState, useEffect } from 'react';
import { Play, ChevronLeft, ChevronRight, Star, Apple, Download } from 'lucide-react';
import CastCoursel from './CastCoursel';
import { useAppContext } from '../../context/AppProvider';
import { Link } from 'react-router-dom';

const MovieCard = () => {
  const { setNowBookingMovies } = useAppContext();
  const [movieDetails, setMovieDetails] = React.useState(null);
  const [casts, setCasts] = useState([]);
  useEffect(() => {
    // Fetch movie details if needed
    fetchMovieDetails();
    fetchCasts();
  }, [])

  const fetchMovieDetails = async () => {
    // Logic to fetch movie details from an API
    const response = await fetch("../Movies.json");
    const data = await response.json();
    setMovieDetails(data);
  }
  const fetchCasts = async () => {
    try {
      const response = await fetch('../Cast.json');
      const data = await response.json();
      setCasts(data.cast);
    } catch (error) {
      console.error('Error fetching casts:', error);
    }
  };

  const showtimes = [
    { date: 'Mon, Jan 25', times: ['10:00 AM', '1:30 PM', '5:00 PM'] },
    { date: 'Tue, Jan 26', times: ['1:30 PM', '5:00 PM'] },
    { date: 'Wed, Jan 27', times: ['10:00 AM', '5:00 PM'] },
    { date: 'Thu, Jan 28', times: ['10:00 AM', '5:00 PM'] },
    { date: 'Fri, Jan 29', times: ['1:30 PM', '5:00 PM'] }
  ];

  const handleBooking = (date, time) => {
    // Logic to handle booking action
    setNowBookingMovies({
      id: movieDetails.id,
      title: movieDetails.title,
      poster_path: movieDetails.poster_path,
      date : date,
      time : time
    })
  }

  return (
    <div className="min-h-screen text-white p-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div className="lg:col-span-2 space-y-6">

          <div className="relative rounded-3xl overflow-hidden group shadow-2xl">
            <img
              src={`https://image.tmdb.org/t/p/w1280/${movieDetails?.backdrop_path}`}
              alt={movieDetails?.title}
              className="w-full h-[400px] object-cover"
            />
            
            <div className="absolute bottom-4 left-4 text-sm font-medium">{movieDetails?.title}</div>
          </div>

          <div className="bg-slate-800/30 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
            <h3 className="text-2xl font-bold mb-4">Synopsis</h3>
            <p className="text-gray-300 leading-relaxed">
              {movieDetails?.overview}
            </p>
          </div>
        </div>

        <div className="space-y-6">

          <div className="bg-slate-800/30 backdrop-blur-sm rounded-2xl py-2 px-5 border border-slate-700/50">
            <CastCoursel casts={casts} />
          </div>

          <div className="bg-slate-800/30 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Upcoming Showtimes</h3>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
            <div className="space-y-3">
              {showtimes.map((show, i) => (
                <div key={i} className="space-y-2">
                  <div className="text-sm text-gray-300 font-medium">{show.date}</div>
                  <div className="flex gap-2 flex-wrap">
                    {show.times.map((time, j) => (
                      <Link key={j} to={`/booking/${movieDetails?.id}`}><button
                        onClick={()=>handleBooking(show.date, time)}
                        className="px-4 py-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/50 rounded-lg hover:from-purple-600/40 hover:to-pink-600/40 transition-all text-sm"
                      >
                        {time}
                      </button>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MovieCard

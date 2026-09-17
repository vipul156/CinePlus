import React from 'react'
import Navbar from './components/Discover/Navbar'
import Footer from './components/Discover/Footer'
import Discover from './pages/Discover'
import { Route, Routes } from 'react-router-dom'
import Movies from './pages/Movies'
import MovieDetails from './pages/MovieDetails'
import TheaterSeatBooking from './pages/TheaterSeatBooking'
import Checkout from './pages/Checkout'
import MyBookings from './pages/MyBookings'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ProtectedRoute from './components/Auth/ProtectedRoute'

const App = () => {
  return (
    <div className='bg-[#0c0c14] text-white px-10'>
      <Navbar/>
      <Routes>
        <Route path='/' element={<Discover/>}/>
        <Route path='/login' element={<Login/>}/>
        <Route path='/signup' element={<Signup/>}/>
        <Route path='/movies' element={<Movies/>}/>
        <Route path='/movies/:movieId' element={<MovieDetails/>}/>
        <Route
          path='/booking/:movieId'
          element={
            <ProtectedRoute>
              <TheaterSeatBooking/>
            </ProtectedRoute>
          }
        />
        <Route
          path='/checkout/:bookingId'
          element={
            <ProtectedRoute>
              <Checkout/>
            </ProtectedRoute>
          }
        />
        <Route
          path='/my-bookings'
          element={
            <ProtectedRoute>
              <MyBookings/>
            </ProtectedRoute>
          }
        />
        </Routes>
      <Footer/>
    </div>
  )
}

export default App

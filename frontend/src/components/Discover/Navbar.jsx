import React, { useEffect, useRef, useState } from 'react'
import Menu from './Menu'
import cinepulse_logo from '@/assets/cinepulse_horizontal.svg'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, User } from 'lucide-react'
import { useAuth } from '../../context/AuthProvider'

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  // Close the dropdown when clicking outside
  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleLogout = async () => {
    setMenuOpen(false)
    try {
      await logout()
    } catch {
      // Even if the server call fails, local session is cleared by AuthProvider
    }
    navigate('/')
  }

  return (
    <div className='flex justify-between items-center'>
      <div className='flex justify-center items-center'>
        <Link to="/">
          <img src={cinepulse_logo} alt="cinepulse_logo" height={'25px'} width={'250px'} />
        </Link>
      </div>
      <div className='flex justify-center items-center'>
        <Menu />
      </div>
      <div className='flex justify-center items-center gap-5'>
        {isAuthenticated ? (
          <div className='relative' ref={menuRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className='flex items-center gap-2 border-3 border-[#21232D] p-1 pr-3 rounded-full hover:border-[#3a3d4f] transition-colors'
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className='w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-red-600 flex items-center justify-center text-sm font-bold uppercase'>
                {user?.name?.charAt(0) || 'U'}
              </span>
              <span className='max-w-[120px] truncate text-sm'>{user?.name}</span>
              <ChevronDown className='w-4 h-4 text-gray-400' />
            </button>

            {menuOpen && (
              <div
                className='absolute right-0 mt-2 w-48 bg-[#15161f] border border-[#21232D] rounded-xl shadow-xl overflow-hidden z-50'
                role="menu"
              >
                <div className='px-4 py-3 border-b border-[#21232D]'>
                  <p className='text-sm font-medium truncate'>{user?.name}</p>
                  <p className='text-xs text-gray-500 truncate'>{user?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className='w-full flex items-center gap-2 px-4 py-3 text-sm text-red-400 hover:bg-[#1c1e29] transition-colors'
                  role="menuitem"
                >
                  <LogOut className='w-4 h-4' /> Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link to="/login">
              <button className='border-3 border-[#21232D] p-2 px-4 rounded-full'>Login</button>
            </Link>
            <Link to="/signup">
              <button className="bg-gradient-to-r from-blue-600 to-red-600 text-white font-semibold rounded-full p-1">
                <span className="flex w-full bg-gray-900 text-white rounded-full p-2 px-5">
                  Signup
                </span>
              </button>
            </Link>
          </>
        )}
      </div>
    </div>
  )
}

export default Navbar

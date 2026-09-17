import React from 'react'
import { Link, NavLink } from 'react-router-dom'

const Menu = () => {
    const list = ['Discover', 'Movies', 'My Bookings']
    return (
        <div>
            <div className='flex min-w-[40vw] list-none gap-2 bg-[#3A4359] p-1 rounded-xl justify-between items-center'>
                {list.map((item, index) =>
                (
                    <NavLink
                        key={index}
                        to={
                          item === 'Discover'
                            ? '/'
                            : item === 'My Bookings'
                              ? '/my-bookings'
                              : `/${item.toLowerCase()}`
                        }
                        className={({ isActive }) => isActive ? 'bg-[#577D90] p-2 rounded-xl basis-1/4 text-center' : 'p-2 basis-1/4 text-center'}>
                        {item}
                    </NavLink>
                ))}
            </div>
        </div>
    )
}

export default Menu

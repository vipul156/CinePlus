import { User, UserIcon } from 'lucide-react'
import React from 'react'

const Cast = ({data}) => {
    return (
        <div className="flex-1 text-center">
            <div className="w-20 h-20 mx-auto mb-2 rounded-full overflow-hidden ring-4 ring-purple-500/30">
               { data?.profile_path != null ? <img src={`https://image.tmdb.org/t/p/w500${data?.profile_path}`} alt={data?.name} className="w-full h-full object-cover" /> : <User className="w-full p-2 h-full object-cover" />}
            </div>
            <div className="font-semibold text-xs line-clamp-1">{data?.name}</div>
            <div className="text-xs text-gray-400 line-clamp-1">{data?.character}</div>
        </div>
    )
}

export default Cast
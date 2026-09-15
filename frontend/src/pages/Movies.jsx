import NowShowing from '../components/Movies/NowShowing'
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Search } from 'lucide-react'
import TopRated from '../components/Movies/TopRated'
import CommingSoon from '../components/Movies/CommingSoon'

const Movies = () => {
    return (
        <div className='py-10'>
            <div>
                <h2 className='text-4xl'>Movies</h2>
            </div>
            <div className='flex items-center gap-5'>
                <Select>
                    <SelectTrigger className="
                                    border-none
                                    outline-none
                                    ring-0
                                    ring-offset-0
                                    focus:ring-0
                                    focus:ring-offset-0
                                    focus:outline-none
                                    shadow-none
                                    bg-transparent
                                    px-0
                                    "
                    >
                        <SelectValue placeholder="Genere" />
                    </SelectTrigger>
                    <SelectContent  className="border-none shadow-none bg-[#111] text-white">
                        <SelectItem value="est">Eastern Standard Time (EST)</SelectItem>
                    </SelectContent>
                </Select>
                <Select>
                    <SelectTrigger className="
                                    border-none
                                    outline-none
                                    ring-0
                                    ring-offset-0
                                    focus:ring-0
                                    focus:ring-offset-0
                                    focus:outline-none
                                    shadow-none
                                    bg-transparent
                                    px-0
                                    ">
                        <SelectValue placeholder="Language" />
                    </SelectTrigger>
                    <SelectContent className="border-none shadow-none bg-[#111] text-white">
                        <SelectItem value="est">Eastern Standard Time (EST)</SelectItem>
                    </SelectContent>
                </Select>
                <Select>
                    <SelectTrigger className="
                                    border-none
                                    outline-none
                                    ring-0
                                    ring-offset-0
                                    focus:ring-0
                                    focus:ring-offset-0
                                    focus:outline-none
                                    shadow-none
                                    bg-transparent
                                    px-0
                                    ">
                        <SelectValue placeholder="Date" />
                    </SelectTrigger>
                    <SelectContent className="border-none shadow-none bg-[#111] text-white">
                        <SelectItem value="est">Eastern Standard Time (EST)</SelectItem>
                    </SelectContent>
                </Select>
                <div className='flex items-center gap-2'>
                    <label>Sort By:</label>
                    <Select>
                        <SelectTrigger className="
                                    border-none
                                    outline-none
                                    ring-0
                                    ring-offset-0
                                    focus:ring-0
                                    focus:ring-offset-0
                                    focus:outline-none
                                    shadow-none
                                    bg-transparent
                                    px-0
                                    ">
                            <SelectValue placeholder="Popularity" />
                        </SelectTrigger>
                        <SelectContent className="border-none shadow-none bg-[#111] text-white">
                            <SelectItem value="est">Eastern Standard Time (EST)</SelectItem>
                        </SelectContent>
                    </Select>
                    <div className='flex pl-10'>
                        <input className='pl-8 outline-none' type="text" placeholder='Search Movies' />
                        <Search className='absolute' />
                    </div>
                </div>
            </div>
            <NowShowing />
            <TopRated />
            <CommingSoon/>
        </div>
    )
}

export default Movies

import React from 'react'
import { Card, CardHeader, CardBody, Image } from "@heroui/react";
import { Button } from '../ui/button';
import { useNavigate } from 'react-router-dom';

const MovieCards = ({ data, selected = false }) => {
    const Genre = data?.genre_ids.slice(0, 2);
    const navigate = useNavigate();

    const handleBookNow = (e) => {
        // Prevent the parent Link from navigating to the details page
        e.preventDefault();
        e.stopPropagation();
        navigate(`/booking/${data?.id}`);
    };
    return (
        <Card
            isFooterBlurred
            radius="lg"
            style={
                selected
                    ? { backgroundImage: "linear-gradient(to right, #2563eb, #dc2626)" }
                    : {}
            }
            className="
            p-2 w-[250px] shrink-0 rounded-2xl 
            bg-gray-700
            transition-all duration-300
            "
        >
            <Image
                alt={data?.title}
                className="object-cover rounded-2xl"

                src={`https://image.tmdb.org/t/p/w500/${data?.poster_path}`}
            />

            <CardBody className="overflow-visible py-2 h-full flex justify-between flex-col gap-2">
                <div>
                    <p className="line-clamp-2 text-tiny uppercase font-bold">{data?.title}</p>
                    <small className="text-default-500">Release date: {data?.release_date}</small>
                </div>
                <div className='flex flex-col gap-2'>
                    <div className='flex gap-2'>
                        {Genre?.map((genere) => <button key={genere} className="text-default-500 rounded-md p-1 px-2 opacity-75 bg-primary">{genres[genere]}</button>)}
                    </div>
                    <div>
                        <button
                            onClick={handleBookNow}
                            className="bg-gradient-to-r from-sky-300 to-fuchsia-500 text-white font-semibold rounded-2xl p-1"
                        >
                            <span className="flex w-full bg-gray-900 text-white rounded-xl p-2 px-5">
                                Book Now
                            </span>
                        </button>
                    </div>
                </div>
            </CardBody>
        </Card >
    )
}

export default MovieCards

const genres = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Science Fiction",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western"
};

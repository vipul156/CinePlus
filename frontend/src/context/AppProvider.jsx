import { createContext, useState, useContext, useEffect } from "react";

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
    const [playingMovies, setPlayingMovies] = useState();
    const [upcomingMovies, setUpcomingMovies] = useState();
    const [topRatedMovies, setTopRatedMovies] = useState();
    const [nowBookingMovies, setNowBookingMovies] = useState();
    useEffect(() => {
        getMovies();
    }, []);

    const getMovies = async () => {
        const response = await fetch(
            "./NowPlaying.json"
        );
        const data = await response.json();
        setPlayingMovies(data.results);

        const response2 = await fetch(
            "./ComingSoon.json"
        );
        const data2 = await response2.json();
        setUpcomingMovies(data2.results);

        const response3 = await fetch(
            "./TopRated.json"
        );
        const data3 = await response3.json();
        setTopRatedMovies(data3.results);
    }
    return <AppContext.Provider value={{playingMovies, upcomingMovies, topRatedMovies, nowBookingMovies, setNowBookingMovies}}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
    return useContext(AppContext);
};

export default AppProvider;
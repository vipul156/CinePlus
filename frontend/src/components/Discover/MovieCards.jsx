import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";
import { useAppContext } from "../../context/AppProvider";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

const MovieCards = () => {
  const { playingMovies } = useAppContext();
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (playingMovies) {
      setCards(playingMovies.map((movie) => ({
        id: movie.id,
        url: `https://image.tmdb.org/t/p/w500/${movie.poster_path}`
      })));
    }
  }, [playingMovies]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % cards.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
  };

  return (
    <div className="relative w-full flex items-center justify-center ">
      <div className="grid w-full place-items-center">
        {cards.map((card, index) => (
          <Card
            key={card.id}
            {...card}
            index={index}
            currentIndex={currentIndex}
            totalCards={cards.length}
          />
        ))}
      </div>

      {cards.length > 0 && (
        <>
          <button
            onClick={handlePrev}
            className="absolute left-4 z-10 p-3 bg-white/90 hover:bg-white rounded-full shadow-lg transition-all hover:scale-110"
            aria-label="Previous card"
          >
            <ChevronLeft className="w-6 h-6 text-gray-800" />
          </button>

          <button
            onClick={handleNext}
            className="absolute right-4 z-10 p-3 bg-white/90 hover:bg-white rounded-full shadow-lg transition-all hover:scale-110"
            aria-label="Next card"
          >
            <ChevronRight className="w-6 h-6 text-gray-800" />
          </button>
        </>
      )}
    </div>
  );
};

const Card = ({ id, url, index, currentIndex, totalCards }) => {
  const navigate = useNavigate();
  const isCurrent = index === currentIndex;
  const offset = (index - currentIndex + totalCards) % totalCards;

  const rotation = offset === 0 ? 0 : offset % 2 ? 6 : -6;
  const scale = isCurrent ? 1 : 0.98;
  const zIndex = isCurrent ? 10 : totalCards - offset;

  return (
    <motion.img
      onClick={() => navigate('/movies/' + id)}
      
      src={url}
      alt={`Movie card ${id}`}
      className="h-96 w-72 origin-bottom rounded-lg bg-white object-cover cursor-pointer"
      style={{
        gridRow: 1,
        gridColumn: 1,
      }}
      initial={false}
      animate={{
        rotate: rotation,
        scale: scale,
        zIndex: zIndex,
        boxShadow: isCurrent
          ? "0 20px 25px -5px rgb(0 0 0 / 0.5), 0 8px 10px -6px rgb(0 0 0 / 0.5)"
          : "0 4px 6px -1px rgb(0 0 0 / 0.1)",
      }}
      transition={{
        duration: 0.3,
        ease: "easeInOut"
      }}
    />
  );
};

export default MovieCards;
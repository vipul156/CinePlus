import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { useAppContext } from '../context/AppProvider';
import { useNavigate, useParams } from 'react-router-dom';

export default function TheaterSeatBooking() {
  const navigate = useNavigate();
  const { movieId } = useParams();
  const { nowBookingMovies, setNowBookingMovies, playingMovies, topRatedMovies, upcomingMovies } = useAppContext();
  const [selectedSeats, setSelectedSeats] = useState([]);

  useEffect(() => {
    if (nowBookingMovies) return;

    // Resolve the movie from the loaded catalog when arriving via /booking/:movieId
    const catalog = [
      ...(playingMovies || []),
      ...(topRatedMovies || []),
      ...(upcomingMovies || []),
    ];
    const movie = catalog.find((m) => String(m.id) === String(movieId));

    if (movie) {
      setNowBookingMovies({
        ...movie,
        date: new Date().toISOString().slice(0, 10),
        time: '7:00 PM',
      });
    } else {
      navigate('/movies');
    }
  }, [nowBookingMovies, movieId, playingMovies, topRatedMovies, upcomingMovies, navigate, setNowBookingMovies]);
  // Create seat layout: 10 rows, 14 seats per row
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const seatsPerRow = 14;
  
  // Define occupied and VIP seats
  const occupiedSeats = [
    'C5', 'C6', 'C7', 'C8', 'C9', 'C10',
    'D7', 'D8',
    'E7', 'E8',
    'F7', 'F8',
    'G1', 'G14',
    'H1', 'H14'
  ];
  
  const vipSeats = ['G7', 'G8', 'H7', 'H8'];

  const handleSeatClick = (seatId) => {
    if (occupiedSeats.includes(seatId)) return;
    
    setSelectedSeats(prev => {
      if (prev.includes(seatId)) {
        return prev.filter(s => s !== seatId);
      } else {
        return [...prev, seatId];
      }
    });
  };

  const getSeatStatus = (seatId) => {
    if (occupiedSeats.includes(seatId)) return 'occupied';
    if (selectedSeats.includes(seatId)) return 'selected';
    if (vipSeats.includes(seatId)) return 'vip';
    return 'available';
  };

  const getSeatColor = (status) => {
    switch(status) {
      case 'occupied': return 'bg-gray-500';
      case 'selected': return 'bg-orange-500';
      case 'vip': return 'bg-purple-500';
      default: return 'bg-cyan-500';
    }
  };

  const totalPrice = selectedSeats.length * 15;

  const handleProceedToPay = () => {
    setNowBookingMovies({
      ...nowBookingMovies,
      seats: selectedSeats,
      totalPrice: totalPrice
    });
    // Redirect to payment page or show payment modal
  }

  return (
    <div className="min-h-screen text-white p-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Seat Selection Area */}
        <div className="lg:col-span-2">
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-8 border border-slate-700/50">
            
            {/* Screen */}
            <div className="mb-12">
              <div className="relative mx-auto max-w-2xl">
                <div className="bg-gradient-to-r from-cyan-500 via-purple-500 to-orange-500 p-1 rounded-2xl">
                  <div className="bg-slate-900 rounded-2xl px-12 py-6 text-center">
                    <h2 className="text-2xl font-bold tracking-wider">SCREEN HERE</h2>
                  </div>
                </div>
              </div>
            </div>

            {/* Seats Grid */}
            <div className="space-y-2 mb-8">
              {rows.map((row, rowIndex) => (
                <div key={row} className="flex items-center justify-center gap-2">
                  <span className="w-6 text-center text-sm text-gray-400 font-semibold">{row}</span>
                  {Array.from({ length: seatsPerRow }, (_, i) => {
                    const seatNumber = i + 1;
                    const seatId = `${row}${seatNumber}`;
                    const status = getSeatStatus(seatId);
                    const isAisle = seatNumber === 2 || seatNumber === 13;
                    
                    return (
                      <React.Fragment key={seatNumber}>
                        <button
                          onClick={() => handleSeatClick(seatId)}
                          disabled={status === 'occupied'}
                          className={`
                            w-8 h-8 rounded-full transition-all
                            ${getSeatColor(status)}
                            ${status === 'occupied' ? 'cursor-not-allowed opacity-50' : 'hover:scale-110 cursor-pointer'}
                            ${status === 'vip' ? 'ring-2 ring-purple-400' : ''}
                          `}
                        >
                          {status === 'vip' && (
                            <span className="text-xs">👑</span>
                          )}
                        </button>
                        {isAisle && <div className="w-4" />}
                      </React.Fragment>
                    );
                  })}
                  <span className="w-6 text-center text-sm text-gray-400 font-semibold">{row}</span>
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-8 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-cyan-500"></div>
                <span>Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-orange-500"></div>
                <span>Selected</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-500"></div>
                <span>Occupied</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-purple-500 ring-2 ring-purple-400"></div>
                <span>VIP</span>
              </div>
            </div>
          </div>
        </div>

        {/* Booking Summary */}
        <div className="lg:col-span-1">
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-sm rounded-3xl p-6 border border-slate-700/50 sticky top-8">
            <h3 className="text-2xl font-bold mb-6">Booking Summary</h3>
            
            <div className="space-y-6">
              {/* Movie */}
              <div>
                <div className="text-sm text-gray-400 mb-1">Movie</div>
                <div className="text-lg font-semibold">{nowBookingMovies?.title}</div>
              </div>

              {/* Date & Time */}
              <div>
                <div className="text-sm text-gray-400 mb-1">Date</div>
                <div className="text-lg">
                  <span className="font-semibold">{nowBookingMovies?.date}</span>
                  <span className="text-gray-400"> | Time: </span>
                  <span className="font-semibold">{nowBookingMovies?.time}</span>
                </div>
              </div>

              {/* Seats */}
              <div>
                <div className="text-sm text-gray-400 mb-1">Seats</div>
                <div className="text-lg font-semibold">
                  {selectedSeats.length > 0 ? (
                    <>
                      {selectedSeats.join(', ')}
                      {selectedSeats.some(s => vipSeats.includes(s)) && (
                        <span className="ml-2 text-sm text-purple-400">(VIP)</span>
                      )}
                    </>
                  ) : (
                    <span className="text-gray-400">No seats selected</span>
                  )}
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-gray-700 pt-6">
                <div className="text-sm text-gray-400 mb-2">Total Price</div>
                <div className="text-3xl font-bold text-cyan-400">
                  ${totalPrice.toFixed(2)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {selectedSeats.length} seat{selectedSeats.length !== 1 ? 's' : ''} × $15.00
                </div>
              </div>

              {/* Proceed Button */}
              <button 
                onClick={handleProceedToPay}
                disabled={selectedSeats.length === 0}
                className={`
                  w-full py-4 rounded-xl font-semibold text-lg transition-all
                  ${selectedSeats.length > 0 
                    ? 'bg-gradient-to-r from-cyan-500 to-orange-500 hover:shadow-lg hover:shadow-cyan-500/50 hover:scale-105' 
                    : 'bg-gray-700 cursor-not-allowed opacity-50'
                  }
                `}
              >
                Proceed to Pay
              </button>

              {selectedSeats.length === 0 && (
                <p className="text-center text-sm text-gray-500">
                  Please select at least one seat
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket, Loader2, CalendarDays, MapPin, XCircle } from 'lucide-react';
import { bookingsApi } from '../lib/api';
import { formatLongDate, formatTime, formatCurrency, posterUrl } from '../lib/format';

const STATUS_STYLES = {
  PENDING: 'bg-amber-500/10 text-amber-300 border-amber-500/40',
  CONFIRMED: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40',
  CANCELLED: 'bg-red-500/10 text-red-300 border-red-500/40',
  EXPIRED: 'bg-slate-500/10 text-slate-400 border-slate-500/40',
};

export default function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await bookingsApi.list();
        if (!cancelled) setBookings(data.bookings ?? []);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Could not load your bookings.');
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCancel = async (bookingId) => {
    setCancelling(bookingId);
    setError('');
    try {
      const updated = await bookingsApi.cancel(bookingId, 'Cancelled by user');
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
    } catch (err) {
      setError(err?.message || 'Could not cancel this booking.');
    } finally {
      setCancelling(null);
    }
  };

  if (bookings === null && !error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-live="polite">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
        <span className="sr-only">Loading bookings</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 lg:p-10" role="main">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">My Bookings</h1>
        <p className="text-gray-400 mb-8">Your ticket history and upcoming shows</p>

        {error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300 mb-6" role="alert">
            {error}
          </div>
        ) : null}

        {bookings && bookings.length === 0 ? (
          <div className="text-center py-20 bg-slate-800/30 rounded-3xl border border-slate-700/50">
            <Ticket className="w-12 h-12 text-slate-600 mx-auto mb-4" aria-hidden="true" />
            <p className="text-gray-400 mb-6">You haven't booked any tickets yet.</p>
            <Link
              to="/movies"
              className="px-6 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-orange-500 font-semibold inline-block"
            >
              Browse Movies
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {(bookings ?? []).map((b) => {
              const show = b.showtime;
              const canCancel = b.status === 'PENDING' || b.status === 'CONFIRMED';
              return (
                <li
                  key={b.id}
                  className="bg-slate-800/40 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-5 flex flex-col sm:flex-row gap-5"
                >
                  {posterUrl(show?.movie, 'thumbnail') ? (
                    <img
                      src={posterUrl(show?.movie, 'thumbnail')}
                      alt=""
                      className="w-20 h-28 rounded-xl object-cover shrink-0"
                    />
                  ) : null}

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-lg font-bold">{show?.movie?.title ?? 'Movie'}</h2>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_STYLES[b.status] ?? STATUS_STYLES.EXPIRED}`}
                      >
                        {b.status}
                      </span>
                    </div>

                    {show ? (
                      <div className="text-sm text-gray-400 mt-1 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                          {formatLongDate(show.startTime)} · {formatTime(show.startTime)}
                        </div>
                        {show.screen?.theater ? (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            {show.screen.theater.name}, {show.screen.theater.city}
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="text-sm mt-2">
                      <span className="text-gray-400">Seats: </span>
                      {(b.seats ?? []).map((s) => s.id).join(', ')}
                    </div>
                    <div className="text-xs text-gray-500 font-mono mt-1">{b.bookingReference}</div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                    <div className="text-lg font-bold text-cyan-400">
                      {formatCurrency(b.totalAmount)}
                    </div>
                    <div className="flex gap-2">
                      {b.status === 'PENDING' ? (
                        <button
                          onClick={() => navigate(`/checkout/${b.id}`)}
                          className="px-4 py-2 text-sm rounded-full bg-gradient-to-r from-cyan-500 to-orange-500 font-semibold"
                        >
                          Complete Payment
                        </button>
                        ) : null}
                        {canCancel ? (
                          <button
                            onClick={() => handleCancel(b.id)}
                            disabled={cancelling === b.id}
                            className="px-4 py-2 text-sm rounded-full border border-[#21232D] text-red-300 hover:border-red-500/50 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                          >
                            {cancelling === b.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            Cancel
                          </button>
                        ) : null}
                      </div>
                    </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

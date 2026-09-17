import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Ticket,
  Lock,
  QrCode,
} from 'lucide-react';
import { bookingsApi, paymentsApi, ApiError } from '../lib/api';
import { formatLongDate, formatTime, formatCurrency, posterUrl } from '../lib/format';

const PAYMENT_METHODS = [
  { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
  { id: 'upi', label: 'UPI', icon: QrCode },
];

/**
 * Checkout flow:
 *  1. Load the PENDING booking (with a 10-minute payment window).
 *  2. Create/retrieve the payment intent.
 *  3. Confirm with a payment method -> booking becomes CONFIRMED.
 *  4. Show the confirmation with the booking reference.
 */
export default function Checkout() {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [intent, setIntent] = useState(null);
  const [method, setMethod] = useState('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null); // { booking, payment }
  const [secondsLeft, setSecondsLeft] = useState(null);
  const expiryTimer = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await bookingsApi.get(bookingId);
        if (cancelled) return;
        setBooking(data);
        if (data.status === 'CONFIRMED') {
          setConfirmed({ booking: data, payment: null });
        } else if (data.status === 'PENDING') {
          const i = await paymentsApi.intent(bookingId);
          if (cancelled) return;
          setIntent(i);
        } else {
          setError(
            data.status === 'EXPIRED'
              ? 'This booking has expired. Please start a new booking.'
              : `This booking is ${data.status.toLowerCase()} and can no longer be paid.`
          );
        }
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Could not load your booking.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  // Countdown for the payment window
  useEffect(() => {
    if (!booking || booking.status !== 'PENDING') return undefined;
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.floor((new Date(booking.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);
      if (remaining === 0) {
        setError('Payment window expired. Please start a new booking.');
      }
    };
    tick();
    expiryTimer.current = setInterval(tick, 1000);
    return () => clearInterval(expiryTimer.current);
  }, [booking]);

  const countdown = useCallback(() => {
    if (secondsLeft == null) return '';
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }, [secondsLeft]);

  const last4 = cardNumber.replace(/\D/g, '').slice(-4);

  const handlePay = async (e) => {
    e.preventDefault();
    setError('');

    if (method === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        setError('Please enter a valid card number.');
        return;
      }
      if (!expiry.match(/^\d{2}\/\d{2}$/)) {
        setError('Expiry must be in MM/YY format.');
        return;
      }
      if (cvv.replace(/\D/g, '').length < 3) {
        setError('Please enter a valid CVV.');
        return;
      }
    }

    setPaying(true);
    try {
      const result = await paymentsApi.confirm(bookingId, {
        paymentMethod: method,
        ...(method === 'card' && last4 ? { cardLast4: last4 } : {}),
      });
      setConfirmed(result);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CARD_DECLINED') {
        setError('Your card was declined (test card ending 0002 always declines). Try another card.');
      } else if (err instanceof ApiError && err.code === 'BOOKING_EXPIRED') {
        setError('Payment window expired. Please start a new booking.');
      } else {
        setError(err?.message || 'Payment failed. Please try again.');
      }
    } finally {
      setPaying(false);
    }
  };

  // ------------------------------------------------------------------ confirmed
  if (confirmed) {
    const b = confirmed.booking;
    const show = b.showtime;
    return (
      <div className="min-h-screen flex items-center justify-center p-6" role="main">
        <div className="max-w-lg w-full bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-sm rounded-3xl border border-slate-700/50 p-8 text-center">
          <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-3xl font-bold">Booking Confirmed!</h1>
          <p className="text-gray-400 mt-2">Your seats are reserved. Enjoy the show!</p>

          <div className="my-6 p-4 rounded-2xl bg-slate-900/70 border border-slate-700/60">
            <QrCode className="w-14 h-14 text-cyan-400 mx-auto mb-2" aria-hidden="true" />
            <div className="text-xs text-gray-500 uppercase tracking-widest">Booking reference</div>
            <div className="text-xl font-bold font-mono mt-1">{b.bookingReference}</div>
          </div>

          <dl className="text-left space-y-3 text-sm">
            <Row label="Movie">
              <span className="font-semibold">{show?.movie?.title ?? b.movie?.title}</span>
            </Row>
            {show ? (
              <Row label="Showtime">
                <span>
                  {formatLongDate(show.startTime)} · {formatTime(show.startTime)}
                </span>
              </Row>
            ) : null}
            {show?.screen?.theater ? (
              <Row label="Theater">
                <span>
                  {show.screen.theater.name}, {show.screen.theater.city}
                </span>
              </Row>
            ) : null}
            <Row label="Seats">
              <span className="font-semibold">
                {(b.seats ?? []).map((s) => s.id).join(', ')}
              </span>
            </Row>
            <Row label="Amount paid">
              <span className="font-bold text-cyan-400">{formatCurrency(b.totalAmount)}</span>
            </Row>
            {b.pointsEarned ? (
              <Row label="Points earned">
                <span className="text-purple-300 font-semibold">+{b.pointsEarned}</span>
              </Row>
            ) : null}
          </dl>

          <div className="mt-8 flex gap-3 justify-center">
            <button
              onClick={() => navigate('/my-bookings')}
              className="px-6 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-orange-500 font-semibold hover:scale-105 transition-transform"
            >
              My Bookings
            </button>
            <Link
              to="/"
              className="px-6 py-3 rounded-full border border-[#21232D] font-semibold hover:border-[#3a3d4f] transition-colors inline-flex items-center"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ loading
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-live="polite">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
        <span className="sr-only">Loading checkout</span>
      </div>
    );
  }

  // ------------------------------------------------------------------ error / expired
  if (!booking || (error && booking.status !== 'PENDING')) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6" role="main">
        <div className="max-w-md text-center bg-slate-800/50 rounded-3xl border border-slate-700/50 p-8">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-xl font-bold mb-2">Checkout unavailable</h1>
          <p className="text-gray-400 text-sm">{error || 'Booking not found.'}</p>
          <button
            onClick={() => navigate('/movies')}
            className="mt-6 px-6 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-orange-500 font-semibold"
          >
            Browse Movies
          </button>
        </div>
      </div>
    );
  }

  const show = booking.showtime;
  const expired = secondsLeft === 0;

  // ------------------------------------------------------------------ payment form
  return (
    <div className="min-h-screen p-6" role="main">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Summary */}
        <div className="lg:col-span-2">
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-sm rounded-3xl p-6 border border-slate-700/50">
            <h2 className="text-xl font-bold mb-4">Order Summary</h2>
            <div className="flex gap-4">
              {posterUrl(show?.movie, 'thumbnail') ? (
                <img
                  src={posterUrl(show?.movie, 'thumbnail')}
                  alt=""
                  className="w-20 h-28 rounded-xl object-cover"
                />
              ) : (
                <div className="w-20 h-28 rounded-xl bg-slate-700 flex items-center justify-center">
                  <Ticket className="w-6 h-6 text-slate-500" aria-hidden="true" />
                </div>
              )}
              <div>
                <div className="font-semibold">{show?.movie?.title}</div>
                {show ? (
                  <div className="text-sm text-gray-400 mt-1">
                    {formatLongDate(show.startTime)} · {formatTime(show.startTime)}
                  </div>
                ) : null}
                {show?.screen?.theater ? (
                  <div className="text-sm text-gray-400">
                    {show.screen.theater.name}, {show.screen.theater.city}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">
                  Seats ({booking.seatCount})
                </span>
                <span>{(booking.seats ?? []).map((s) => s.id).join(', ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Subtotal</span>
                <span>{formatCurrency(booking.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Tax</span>
                <span>{formatCurrency(booking.tax)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-700 pt-2 text-base font-bold">
                <span>Total</span>
                <span className="text-cyan-400">{formatCurrency(booking.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment */}
        <div className="lg:col-span-3">
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-6 lg:p-8 border border-slate-700/50">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Payment</h2>
              {secondsLeft != null && !expired ? (
                <span
                  className={`text-sm font-mono px-3 py-1 rounded-full ${
                    secondsLeft < 60
                      ? 'bg-red-500/10 text-red-300 border border-red-500/40'
                      : 'bg-slate-900 text-gray-300 border border-slate-700'
                  }`}
                  aria-live="polite"
                >
                  <Lock className="w-3 h-3 inline mr-1" aria-hidden="true" />
                  {countdown()} left
                </span>
              ) : null}
            </div>

            {error ? (
              <div
                className="mb-6 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300 flex items-start gap-2"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                {error}
              </div>
            ) : null}

            {expired ? (
              <button
                onClick={() => navigate(`/booking/${show?.movie?.id ?? ''}`)}
                className="w-full py-4 rounded-xl font-semibold bg-gradient-to-r from-cyan-500 to-orange-500"
              >
                Start a New Booking
              </button>
            ) : (
              <form onSubmit={handlePay} className="space-y-5" noValidate>
                <fieldset>
                  <legend className="text-sm text-gray-400 mb-2">Payment method</legend>
                  <div className="grid grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setMethod(id)}
                        aria-pressed={method === id}
                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                          method === id
                            ? 'border-cyan-400 bg-cyan-500/10 text-white'
                            : 'border-[#21232D] hover:border-[#3a3d4f] text-gray-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {method === 'card' ? (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="card-number" className="block text-sm text-gray-300 mb-1.5">
                        Card number
                      </label>
                      <input
                        id="card-number"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        placeholder="4242 4242 4242 4242"
                        value={cardNumber}
                        onChange={(e) =>
                          setCardNumber(
                            e.target.value
                              .replace(/\D/g, '')
                              .slice(0, 16)
                              .replace(/(\d{4})(?=\d)/g, '$1 ')
                          )
                        }
                        className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 px-4 text-white placeholder-gray-500 outline-none focus:border-cyan-400/60"
                      />
                    </div>
                    <div>
                      <label htmlFor="card-name" className="block text-sm text-gray-300 mb-1.5">
                        Name on card
                      </label>
                      <input
                        id="card-name"
                        autoComplete="cc-name"
                        placeholder="JOHN DOE"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 px-4 text-white placeholder-gray-500 outline-none focus:border-cyan-400/60"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="card-expiry" className="block text-sm text-gray-300 mb-1.5">
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="card-expiry"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          placeholder="12/28"
                          value={expiry}
                          onChange={(e) => {
                            const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                            setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                          }}
                          className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 px-4 text-white placeholder-gray-500 outline-none focus:border-cyan-400/60"
                        />
                      </div>
                      <div>
                        <label htmlFor="card-cvv" className="block text-sm text-gray-300 mb-1.5">
                          CVV
                        </label>
                        <input
                          id="card-cvv"
                          type="password"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          placeholder="•••"
                          value={cvv}
                          onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 px-4 text-white placeholder-gray-500 outline-none focus:border-cyan-400/60"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-gray-500">
                      Test mode: any card succeeds except ones ending in 0002 (declined). No real
                      charge is made.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#21232D] bg-[#15161f] p-6 text-center">
                    <QrCode className="w-20 h-20 text-white mx-auto mb-3" aria-hidden="true" />
                    <p className="text-sm text-gray-400">
                      Scan with any UPI app to pay {formatCurrency(booking.totalAmount)}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={paying}
                  className="w-full py-4 rounded-xl font-semibold text-lg bg-gradient-to-r from-cyan-500 to-orange-500 hover:shadow-lg hover:shadow-cyan-500/50 transition-all disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
                >
                  {paying ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" /> Processing…
                    </span>
                  ) : (
                    `Pay ${formatCurrency(booking.totalAmount)}`
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-4">
    <dt className="text-gray-400">{label}</dt>
    <dd className="text-right">{children}</dd>
  </div>
);

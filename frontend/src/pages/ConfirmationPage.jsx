import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  MapPin,
  Printer,
  ShieldCheck,
  Smartphone,
  Ticket,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createBooking } from '../services/api';

const PAYMENT_METHODS = [
  { id: 'card', label: 'Credit / Debit Card (Mock)', icon: CreditCard },
  { id: 'upi', label: 'UPI Instant Pay (Mock)', icon: Smartphone },
  { id: 'wallet', label: 'Movie Magic Wallet (Mock)', icon: Wallet },
];

export default function ConfirmationPage({
  draftCheckout,
  onBackToSeats,
  onGoBookings,
  onGoHome,
}) {
  const { user, latestConfirmation, setLatestConfirmation } = useApp();
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const confirmed = latestConfirmation;

  if (confirmed) {
    const qrPayload = JSON.stringify({
      bookingId: confirmed.bookingId,
      movie: confirmed.movieTitle,
      theatre: confirmed.theatreName,
      date: confirmed.date,
      time: confirmed.time,
      seats: confirmed.seats,
      total: confirmed.totalAmount,
    });

    return (
      <div className="mm-page mm-confirm-page">
        <div className="mm-ticket-card">
          <div className="mm-ticket-header">
            <div className="mm-confirm-badge">
              <CheckCircle2 size={20} />
              <span>BOOKING CONFIRMED</span>
            </div>
            <h1>Your 3D Cinema Pass</h1>
            <p>Present this QR code at the auditorium entrance for instant scanning.</p>
          </div>

          <div className="mm-ticket-body">
            <div className="mm-ticket-details">
              <div className="mm-ticket-id-row">
                <span>BOOKING ID</span>
                <strong>{confirmed.bookingId}</strong>
              </div>

              <h2>{confirmed.movieTitle}</h2>
              <div className="mm-ticket-meta-grid">
                <div>
                  <span>Theatre &amp; Screen</span>
                  <strong>{confirmed.theatreName}</strong>
                </div>
                <div>
                  <span>Date &amp; Showtime</span>
                  <strong>
                    {confirmed.date} • {confirmed.time}
                  </strong>
                </div>
                <div>
                  <span>Seats ({confirmed.seats.length})</span>
                  <strong>{confirmed.seats.join(', ')}</strong>
                </div>
                <div>
                  <span>Total Paid</span>
                  <strong>₹{confirmed.totalAmount}</strong>
                </div>
              </div>

              <div className="mm-ticket-sns-note">
                <ShieldCheck size={15} />
                <span>{confirmed.snsNotification || 'Confirmation dispatched.'}</span>
              </div>
            </div>

            <div className="mm-ticket-qr-col">
              <div className="mm-qr-frame">
                <QRCodeSVG
                  value={qrPayload}
                  size={158}
                  bgColor="#F5F0E8"
                  fgColor="#191A1D"
                  level="M"
                />
              </div>
              <small>{confirmed.bookingId}</small>
            </div>
          </div>

          <div className="mm-ticket-actions">
            <button
              type="button"
              className="mm-btn mm-btn-outline"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              <span>Print / Save Ticket</span>
            </button>
            <button
              type="button"
              className="mm-btn mm-btn-burgundy"
              onClick={onGoBookings}
            >
              <Ticket size={16} />
              <span>View Booking History</span>
            </button>
            <button type="button" className="mm-btn mm-btn-ghost" onClick={onGoHome}>
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!draftCheckout) {
    return (
      <div className="mm-page mm-confirm-page">
        <div className="mm-empty-state">
          <p>No active seat selection found. Select seats in the 3D Auditorium first.</p>
          <button type="button" className="mm-btn mm-btn-burgundy" onClick={onGoHome}>
            Explore Movies
          </button>
        </div>
      </div>
    );
  }

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    setError('');
    if (!guestName.trim() || !guestEmail.trim()) {
      setError('Please enter your full name and email address for ticket delivery.');
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await createBooking({
        movieId: draftCheckout.movie.id,
        movieTitle: draftCheckout.movie.title,
        theatreId: draftCheckout.theatre.id,
        theatreName: `${draftCheckout.theatre.name} (${draftCheckout.theatre.screenName})`,
        date: draftCheckout.date,
        time: draftCheckout.time,
        seats: draftCheckout.seats.map((s) => s.id),
        seatDetails: draftCheckout.seats.map((s) => ({
          id: s.id,
          category: s.category,
          price: s.price,
        })),
        subtotal: draftCheckout.subtotal,
        fee: draftCheckout.fee,
        totalAmount: draftCheckout.totalAmount,
        paymentMethod,
        customerName: guestName.trim(),
        userEmail: guestEmail.trim().toLowerCase(),
      });
      setLatestConfirmation(booking);
    } catch (err) {
      setError(err.message || 'Unable to complete booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mm-page mm-confirm-page">
      <button type="button" className="mm-back-link" onClick={onBackToSeats}>
        <ArrowLeft size={16} />
        <span>Modify Seats in 3D Auditorium</span>
      </button>

      <div className="mm-checkout-grid">
        <form className="mm-checkout-form-card" onSubmit={handleConfirmPayment}>
          <span className="mm-section-kicker">STEP 2 OF 2 • MOCK PAYMENT &amp; TICKET ISSUANCE</span>
          <h1>Complete Your Reservation</h1>

          <div className="mm-form-row">
            <label>
              <span>Full Name</span>
              <input
                type="text"
                required
                placeholder="e.g. Ananya Sharma"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
              />
            </label>

            <label>
              <span>Email for E-Ticket &amp; SNS Confirmation</span>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
              />
            </label>
          </div>

          <div className="mm-payment-section">
            <h3>Select Payment Method</h3>
            <p className="mm-payment-note">
              Development mock payment mode is active — no real card charge is processed.
            </p>
            <div className="mm-payment-options">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    className={`mm-payment-opt ${paymentMethod === pm.id ? 'active' : ''}`}
                    onClick={() => setPaymentMethod(pm.id)}
                  >
                    <Icon size={17} />
                    <span>{pm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <div className="mm-error-banner">{error}</div>}

          <button
            type="submit"
            className="mm-btn mm-btn-burgundy mm-btn-lg mm-btn-block"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? 'Locking Seats & Generating QR Pass...'
              : `Confirm & Pay ₹${draftCheckout.totalAmount}`}
          </button>
        </form>

        <aside className="mm-summary-card">
          <span className="mm-section-kicker">BOOKING SUMMARY</span>
          <h2>{draftCheckout.movie.title}</h2>

          <div className="mm-summary-meta">
            <div>
              <MapPin size={14} />
              <span>
                {draftCheckout.theatre.name} • {draftCheckout.theatre.screenName}
              </span>
            </div>
            <div>
              <Calendar size={14} />
              <span>
                {draftCheckout.date} at {draftCheckout.time}
              </span>
            </div>
          </div>

          <div className="mm-summary-seat-list">
            <h4>Selected Seats</h4>
            {draftCheckout.seats.map((s) => (
              <div key={s.id} className="mm-summary-seat-row">
                <span>
                  Seat {s.id} <small>({s.category})</small>
                </span>
                <strong>₹{s.price}</strong>
              </div>
            ))}
          </div>

          <div className="mm-checkout-totals">
            <div>
              <span>Tickets Subtotal</span>
              <span>₹{draftCheckout.subtotal}</span>
            </div>
            <div>
              <span>Convenience &amp; 3D Optics</span>
              <span>₹{draftCheckout.fee}</span>
            </div>
            <div className="mm-total-line">
              <strong>Total Amount</strong>
              <strong>₹{draftCheckout.totalAmount}</strong>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

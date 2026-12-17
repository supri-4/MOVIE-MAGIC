import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, LogOut, MapPin, Ticket, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchMyBookings } from '../services/api';

export default function ProfileBookingsPage({ onNavigate }) {
  const { user, signOut } = useApp();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedQrId, setExpandedQrId] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const list = await fetchMyBookings(user?.email);
      if (active) {
        setBookings(list);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.email]);

  return (
    <div className="mm-page mm-bookings-page">
      <div className="mm-profile-banner">
        <div className="mm-profile-identity">
          <div className="mm-avatar">
            <User size={24} />
          </div>
          <div>
            <span className="mm-section-kicker">PATRON PROFILE</span>
            <h1>{user ? user.name : 'Guest Cinema Session'}</h1>
            <p>{user ? user.email : 'Sign in to sync bookings across devices'}</p>
          </div>
        </div>

        <div className="mm-profile-actions">
          {user ? (
            <button
              type="button"
              className="mm-btn mm-btn-outline mm-btn-sm"
              onClick={async () => {
                await signOut();
                onNavigate('home');
              }}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          ) : (
            <button
              type="button"
              className="mm-btn mm-btn-burgundy mm-btn-sm"
              onClick={() => onNavigate('auth')}
            >
              Sign In / Register
            </button>
          )}
        </div>
      </div>

      <section className="mm-section">
        <div className="mm-section-head">
          <div>
            <span className="mm-section-kicker">RESERVATION ARCHIVE</span>
            <h2>My Booking History</h2>
          </div>
          <span className="mm-section-sub">{bookings.length} reservations</span>
        </div>

        {loading ? (
          <div className="mm-empty-state">Loading your bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="mm-empty-state">
            <Ticket size={28} />
            <p>You have no bookings yet. Explore the 3D auditorium to reserve your seats.</p>
            <button
              type="button"
              className="mm-btn mm-btn-burgundy"
              onClick={() => onNavigate('auditorium')}
            >
              Enter 3D Auditorium
            </button>
          </div>
        ) : (
          <div className="mm-history-list">
            {bookings.map((b) => {
              const showQr = expandedQrId === b.bookingId;
              const qrValue = JSON.stringify({
                bookingId: b.bookingId,
                movie: b.movieTitle,
                date: b.date,
                time: b.time,
                seats: b.seats,
              });
              return (
                <article key={b.bookingId} className="mm-history-card">
                  <div className="mm-history-main">
                    <div className="mm-history-top">
                      <span className="mm-pill-gold">{b.bookingId}</span>
                      <span className="mm-status-ok">{b.status || 'CONFIRMED'}</span>
                    </div>
                    <h3>{b.movieTitle}</h3>
                    <div className="mm-history-meta">
                      <span>
                        <MapPin size={14} /> {b.theatreName}
                      </span>
                      <span>
                        <Calendar size={14} /> {b.date} • {b.time}
                      </span>
                    </div>
                    <div className="mm-history-seats">
                      <strong>Seats:</strong> {(b.seats || []).join(', ')} •{' '}
                      <strong>Total:</strong> ₹{b.totalAmount}
                    </div>
                  </div>

                  <div className="mm-history-qr-area">
                    {showQr ? (
                      <div className="mm-history-qr-box">
                        <QRCodeSVG
                          value={qrValue}
                          size={104}
                          bgColor="#F5F0E8"
                          fgColor="#191A1D"
                        />
                        <button
                          type="button"
                          className="mm-link-btn"
                          onClick={() => setExpandedQrId(null)}
                        >
                          Hide QR
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="mm-btn mm-btn-outline mm-btn-sm"
                        onClick={() => setExpandedQrId(b.bookingId)}
                      >
                        Show QR Pass
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

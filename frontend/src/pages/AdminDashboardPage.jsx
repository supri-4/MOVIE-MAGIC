import React, { useEffect, useState } from 'react';
import { BarChart3, Building2, Film, Plus, Armchair, Ticket } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { adminAddMovie, adminUpdateShowSeats, fetchAdminOverview, fetchBookedSeats } from '../services/api';
import { AUDITORIUM_SEATS } from '../data/theatreLayout';
import { SHOWTIMES, getUpcomingDates } from '../data/mockCatalog';

export default function AdminDashboardPage() {
  const { refreshCatalog } = useApp();
  const [tab, setTab] = useState('stats');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  const [newMovie, setNewMovie] = useState({
    title: '',
    genre: 'Action',
    duration: '2h 15m',
    language: 'English / Hindi',
    rating: '8.5',
    status: 'now_showing',
    tagline: '',
    description: '',
  });
  const [adminMsg, setAdminMsg] = useState('');

  const dates = getUpcomingDates();
  const [seatMgrShow, setSeatMgrShow] = useState({
    movieId: '',
    theatreId: '',
    date: dates[0].iso,
    time: SHOWTIMES[2],
  });
  const [managedBooked, setManagedBooked] = useState([]);

  const loadOverview = async () => {
    setLoading(true);
    const data = await fetchAdminOverview();
    setOverview(data);
    if (data.movies?.length && !seatMgrShow.movieId) {
      setSeatMgrShow((prev) => ({
        ...prev,
        movieId: data.movies[0].id,
        theatreId: data.theatres?.[0]?.id || '',
      }));
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (!seatMgrShow.movieId || !seatMgrShow.theatreId) return;
    (async () => {
      const booked = await fetchBookedSeats(seatMgrShow);
      setManagedBooked(booked);
    })();
  }, [seatMgrShow.movieId, seatMgrShow.theatreId, seatMgrShow.date, seatMgrShow.time]);

  const handleAddMovie = async (e) => {
    e.preventDefault();
    setAdminMsg('');
    if (!newMovie.title.trim()) return;
    await adminAddMovie(newMovie);
    setNewMovie({
      title: '',
      genre: 'Action',
      duration: '2h 15m',
      language: 'English / Hindi',
      rating: '8.5',
      status: 'now_showing',
      tagline: '',
      description: '',
    });
    setAdminMsg('Movie added to catalog successfully.');
    await Promise.all([loadOverview(), refreshCatalog()]);
  };

  const toggleSeatAvailability = async (seatId) => {
    const next = managedBooked.includes(seatId)
      ? managedBooked.filter((id) => id !== seatId)
      : [...managedBooked, seatId];
    setManagedBooked(next);
    await adminUpdateShowSeats({ ...seatMgrShow, bookedSeats: next });
  };

  if (loading || !overview) {
    return <div className="mm-page mm-empty-state">Loading Admin Console...</div>;
  }

  return (
    <div className="mm-page mm-admin-page">
      <div className="mm-admin-header">
        <div>
          <span className="mm-section-kicker">OPERATIONS &amp; AWS TELEMETRY</span>
          <h1>Cinema Management Console</h1>
        </div>
        <div className="mm-admin-tabs">
          <button
            type="button"
            className={tab === 'stats' ? 'active' : ''}
            onClick={() => setTab('stats')}
          >
            <BarChart3 size={15} /> Statistics
          </button>
          <button
            type="button"
            className={tab === 'movies' ? 'active' : ''}
            onClick={() => setTab('movies')}
          >
            <Film size={15} /> Movies
          </button>
          <button
            type="button"
            className={tab === 'theatres' ? 'active' : ''}
            onClick={() => setTab('theatres')}
          >
            <Building2 size={15} /> Theatres &amp; Shows
          </button>
          <button
            type="button"
            className={tab === 'seats' ? 'active' : ''}
            onClick={() => setTab('seats')}
          >
            <Armchair size={15} /> Seat Availability
          </button>
          <button
            type="button"
            className={tab === 'bookings' ? 'active' : ''}
            onClick={() => setTab('bookings')}
          >
            <Ticket size={15} /> Bookings
          </button>
        </div>
      </div>

      {adminMsg && <div className="mm-success-banner">{adminMsg}</div>}

      {tab === 'stats' && (
        <div className="mm-stats-grid">
          <div className="mm-stat-card">
            <span>Total Bookings</span>
            <strong>{overview.stats.totalBookings}</strong>
            <small>Confirmed ticket orders</small>
          </div>
          <div className="mm-stat-card">
            <span>Tickets Issued</span>
            <strong>{overview.stats.totalTickets}</strong>
            <small>Across all auditorium tiers</small>
          </div>
          <div className="mm-stat-card">
            <span>Box Office Revenue</span>
            <strong>₹{overview.stats.totalRevenue}</strong>
            <small>Gross ticket &amp; 3D optics</small>
          </div>
          <div className="mm-stat-card">
            <span>Active Programming</span>
            <strong>
              {overview.stats.activeMovies} Films • {overview.stats.totalTheatres} Halls
            </strong>
            <small>92 3D-mapped seats per auditorium</small>
          </div>
        </div>
      )}

      {tab === 'movies' && (
        <div className="mm-admin-split">
          <form className="mm-admin-card" onSubmit={handleAddMovie}>
            <h3>
              <Plus size={16} /> Add New Movie
            </h3>
            <label>
              <span>Movie Title</span>
              <input
                type="text"
                required
                value={newMovie.title}
                onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })}
              />
            </label>
            <div className="mm-form-row">
              <label>
                <span>Genre</span>
                <input
                  type="text"
                  value={newMovie.genre}
                  onChange={(e) => setNewMovie({ ...newMovie, genre: e.target.value })}
                />
              </label>
              <label>
                <span>Duration</span>
                <input
                  type="text"
                  value={newMovie.duration}
                  onChange={(e) => setNewMovie({ ...newMovie, duration: e.target.value })}
                />
              </label>
            </div>
            <div className="mm-form-row">
              <label>
                <span>Language</span>
                <input
                  type="text"
                  value={newMovie.language}
                  onChange={(e) => setNewMovie({ ...newMovie, language: e.target.value })}
                />
              </label>
              <label>
                <span>Status</span>
                <select
                  value={newMovie.status}
                  onChange={(e) => setNewMovie({ ...newMovie, status: e.target.value })}
                >
                  <option value="now_showing">Now Showing</option>
                  <option value="upcoming">Upcoming</option>
                </select>
              </label>
            </div>
            <label>
              <span>Tagline</span>
              <input
                type="text"
                value={newMovie.tagline}
                onChange={(e) => setNewMovie({ ...newMovie, tagline: e.target.value })}
              />
            </label>
            <label>
              <span>Synopsis</span>
              <textarea
                rows={3}
                value={newMovie.description}
                onChange={(e) => setNewMovie({ ...newMovie, description: e.target.value })}
              />
            </label>
            <button type="submit" className="mm-btn mm-btn-burgundy">
              Publish Movie
            </button>
          </form>

          <div className="mm-admin-card">
            <h3>Catalog ({overview.movies.length})</h3>
            <div className="mm-admin-list">
              {overview.movies.map((m) => (
                <div key={m.id} className="mm-admin-list-row">
                  <div>
                    <strong>{m.title}</strong>
                    <small>
                      {m.genre} • {m.duration} • {m.language}
                    </small>
                  </div>
                  <span className="mm-pill-subtle">
                    {m.status === 'now_showing' ? 'Now Showing' : 'Upcoming'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'theatres' && (
        <div className="mm-admin-card">
          <h3>Configured Cinema Halls &amp; Showtimes</h3>
          <div className="mm-admin-list">
            {overview.theatres.map((th) => (
              <div key={th.id} className="mm-admin-list-row">
                <div>
                  <strong>{th.name}</strong>
                  <small>
                    {th.city} • {th.screenName} • {th.address}
                  </small>
                </div>
                <span className="mm-pill-gold">{SHOWTIMES.join(' | ')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'seats' && (
        <div className="mm-admin-card">
          <div className="mm-admin-seat-controls">
            <h3>Toggle Seat Availability (Lock / Release)</h3>
            <div className="mm-studio-selectors">
              <select
                value={seatMgrShow.movieId}
                onChange={(e) => setSeatMgrShow({ ...seatMgrShow, movieId: e.target.value })}
              >
                {overview.movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
              <select
                value={seatMgrShow.theatreId}
                onChange={(e) => setSeatMgrShow({ ...seatMgrShow, theatreId: e.target.value })}
              >
                {overview.theatres.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                value={seatMgrShow.time}
                onChange={(e) => setSeatMgrShow({ ...seatMgrShow, time: e.target.value })}
              >
                {SHOWTIMES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mm-compare-hint">
            Click any seat below to toggle between Available (green) and Booked/Locked (red).
          </p>
          <div className="mm-quick-seat-grid">
            {AUDITORIUM_SEATS.map((seat) => {
              const isBooked = managedBooked.includes(seat.id);
              return (
                <button
                  key={seat.id}
                  type="button"
                  className={`mm-mini-seat ${isBooked ? 'booked' : 'available'}`}
                  onClick={() => toggleSeatAvailability(seat.id)}
                >
                  {seat.id}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="mm-admin-card">
          <h3>Recent Bookings ({overview.bookings.length})</h3>
          {overview.bookings.length === 0 ? (
            <p className="mm-checkout-empty">No bookings recorded yet.</p>
          ) : (
            <div className="mm-admin-table-wrap">
              <table className="mm-admin-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Patron</th>
                    <th>Movie &amp; Show</th>
                    <th>Seats</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.bookings.map((b) => (
                    <tr key={b.bookingId}>
                      <td>{b.bookingId}</td>
                      <td>{b.customerName || b.userEmail}</td>
                      <td>
                        {b.movieTitle} ({b.date} {b.time})
                      </td>
                      <td>{(b.seats || []).join(', ')}</td>
                      <td>₹{b.totalAmount}</td>
                      <td>
                        <span className="mm-status-ok">{b.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useMemo } from 'react';
import { ArrowLeft, Calendar, Clock, Eye, Film, MapPin, Star, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import MoviePoster from '../components/MoviePoster';
import { SHOWTIMES, getInitialBookedSeats, getUpcomingDates } from '../data/mockCatalog';

export default function MovieDetailPage({ onBack, onProceedTo3D }) {
  const {
    movies,
    theatres,
    selectedCity,
    bookingContext,
    setBookingContext,
  } = useApp();

  const movie = useMemo(
    () => movies.find((m) => m.id === bookingContext.movieId) || movies[0],
    [movies, bookingContext.movieId]
  );

  const dates = useMemo(() => getUpcomingDates(), []);

  const orderedTheatres = useMemo(() => {
    const inCity = theatres.filter((t) => t.city === selectedCity);
    const others = theatres.filter((t) => t.city !== selectedCity);
    return [...inCity, ...others];
  }, [theatres, selectedCity]);

  const activeTheatre =
    theatres.find((t) => t.id === bookingContext.theatreId) || orderedTheatres[0];

  return (
    <div className="mm-page mm-detail-page">
      <button type="button" className="mm-back-link" onClick={onBack}>
        <ArrowLeft size={16} />
        <span>Back to All Movies</span>
      </button>

      <div className="mm-detail-hero">
        <div className="mm-detail-poster">
          <MoviePoster movie={movie} />
        </div>

        <div className="mm-detail-info">
          <div className="mm-detail-badges">
            <span className="mm-pill-gold">{movie.genre}</span>
            <span className="mm-pill-subtle">{movie.certificate || 'UA 13+'}</span>
            <span className="mm-pill-subtle">3D Laser • Atmos</span>
          </div>

          <h1>{movie.title}</h1>
          <p className="mm-detail-tagline">{movie.tagline}</p>
          <p className="mm-detail-desc">{movie.description}</p>

          <div className="mm-detail-specs">
            <div>
              <Clock size={15} />
              <span>{movie.duration}</span>
            </div>
            <div>
              <Film size={15} />
              <span>{movie.language}</span>
            </div>
            <div>
              <Star size={15} />
              <span>Rating: {movie.rating}</span>
            </div>
            {movie.director && (
              <div>
                <Users size={15} />
                <span>Dir. {movie.director}</span>
              </div>
            )}
          </div>

          {movie.cast?.length > 0 && (
            <div className="mm-cast-line">
              <strong>Starring:</strong> {movie.cast.join(' • ')}
            </div>
          )}
        </div>
      </div>

      <div className="mm-show-config">
        <div className="mm-config-block">
          <h3>1. Select Theatre</h3>
          <div className="mm-theatre-list">
            {orderedTheatres.map((th) => {
              const selected = activeTheatre?.id === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  className={`mm-theatre-card ${selected ? 'active' : ''}`}
                  onClick={() =>
                    setBookingContext((prev) => ({ ...prev, theatreId: th.id }))
                  }
                >
                  <div className="mm-theatre-top">
                    <strong>{th.name}</strong>
                    <span className="mm-city-tag">
                      <MapPin size={12} /> {th.city}
                    </span>
                  </div>
                  <div className="mm-theatre-sub">{th.screenName}</div>
                  <div className="mm-theatre-amenities">
                    {th.amenities?.map((a) => (
                      <span key={a}>{a}</span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mm-config-row">
          <div className="mm-config-block">
            <h3>
              <Calendar size={16} /> 2. Select Date
            </h3>
            <div className="mm-date-pills">
              {dates.map((d) => (
                <button
                  key={d.iso}
                  type="button"
                  className={`mm-date-pill ${bookingContext.date === d.iso ? 'active' : ''}`}
                  onClick={() =>
                    setBookingContext((prev) => ({ ...prev, date: d.iso }))
                  }
                >
                  <strong>{d.dayName}</strong>
                  <span>{d.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mm-config-block">
            <h3>
              <Clock size={16} /> 3. Select Showtime
            </h3>
            <div className="mm-time-pills">
              {SHOWTIMES.map((time) => {
                const bookedCount = getInitialBookedSeats(
                  movie.id,
                  activeTheatre?.id || '',
                  bookingContext.date,
                  time
                ).length;
                const availableCount = 92 - bookedCount;
                return (
                  <button
                    key={time}
                    type="button"
                    className={`mm-time-pill ${bookingContext.time === time ? 'active' : ''}`}
                    onClick={() =>
                      setBookingContext((prev) => ({ ...prev, time }))
                    }
                  >
                    <strong>{time}</strong>
                    <small>{availableCount} seats open</small>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mm-enter-3d-bar">
          <div>
            <span className="mm-section-kicker">READY FOR SEAT SELECTION</span>
            <h4>
              {movie.title} • {activeTheatre?.name} • {bookingContext.date} at{' '}
              {bookingContext.time}
            </h4>
          </div>
          <button
            type="button"
            className="mm-btn mm-btn-burgundy mm-btn-lg"
            onClick={onProceedTo3D}
          >
            <Eye size={18} />
            <span>Enter 3D Auditorium &amp; Preview Seats</span>
          </button>
        </div>
      </div>
    </div>
  );
}

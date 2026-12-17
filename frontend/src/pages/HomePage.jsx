import React, { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Eye, MapPin, Search, Sparkles, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import MoviePoster from '../components/MoviePoster';
import { CITIES } from '../data/mockCatalog';

export default function HomePage({ onSelectMovie, onEnterAuditorium }) {
  const {
    movies,
    theatres,
    selectedCity,
    setSelectedCity,
    bookingContext,
    setBookingContext,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');

  const cityTheatres = useMemo(
    () => theatres.filter((t) => t.city === selectedCity),
    [theatres, selectedCity]
  );

  const genres = useMemo(() => {
    const set = new Set(movies.map((m) => m.genre));
    return ['All', ...Array.from(set)];
  }, [movies]);

  const featuredMovies = useMemo(
    () => movies.filter((m) => m.featured && m.status === 'now_showing'),
    [movies]
  );

  const heroMovie = featuredMovies[0] || movies[0];

  const filteredNowShowing = useMemo(() => {
    return movies.filter((m) => {
      if (m.status !== 'now_showing') return false;
      const matchesGenre = selectedGenre === 'All' || m.genre === selectedGenre;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.genre.toLowerCase().includes(q) ||
        m.language.toLowerCase().includes(q);
      return matchesGenre && matchesSearch;
    });
  }, [movies, selectedGenre, searchQuery]);

  const upcomingMovies = useMemo(
    () => movies.filter((m) => m.status === 'upcoming'),
    [movies]
  );

  return (
    <div className="mm-page">
      <section className="mm-hero">
        <div className="mm-hero-backdrop" />
        <div className="mm-hero-grid">
          <div className="mm-hero-copy">
            <div className="mm-eyebrow">
              <Sparkles size={14} />
              <span>INTERACTIVE 3D AUDITORIUM • SEAT-LEVEL SCREEN PREVIEW</span>
            </div>
            <h1>
              Experience Every Seat
              <span> Before You Book.</span>
            </h1>
            <p>
              Step inside our architectural 3D cinema hall, inspect exact screen distance and
              viewing angles from any individual chair, compare sightlines side by side, and reserve
              your ideal view.
            </p>

            <div className="mm-hero-actions">
              <button
                type="button"
                className="mm-btn mm-btn-burgundy"
                onClick={() => onEnterAuditorium(heroMovie)}
              >
                <Eye size={17} />
                <span>Explore 3D Auditorium</span>
              </button>
              <button
                type="button"
                className="mm-btn mm-btn-outline"
                onClick={() => onSelectMovie(heroMovie)}
              >
                <span>Book {heroMovie.title}</span>
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="mm-hero-metrics">
              <div>
                <strong>92 Seats</strong>
                <span>Individually clickable in 3D</span>
              </div>
              <div>
                <strong>Live POV Cam</strong>
                <span>True 3D seat coordinates</span>
              </div>
              <div>
                <strong>4 Tiers</strong>
                <span>Regular, Gold, Premium &amp; Recliners</span>
              </div>
            </div>
          </div>

          {heroMovie && (
            <div className="mm-hero-spotlight">
              <div className="mm-spotlight-card" onClick={() => onSelectMovie(heroMovie)}>
                <MoviePoster movie={heroMovie} />
                <div className="mm-spotlight-meta">
                  <div className="mm-spotlight-top">
                    <span className="mm-pill-gold">FEATURED PREMIERE</span>
                    <span className="mm-rating">
                      <Star size={13} fill="currentColor" /> {heroMovie.rating}
                    </span>
                  </div>
                  <h3>{heroMovie.title}</h3>
                  <p>
                    {heroMovie.duration} • {heroMovie.language}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="mm-filter-bar">
        <div className="mm-filter-group mm-search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search films by title, genre, or language..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="mm-filter-group">
          <MapPin size={15} />
          <select
            aria-label="Filter by city"
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
          >
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div className="mm-filter-group">
          <select
            aria-label="Select preferred theatre"
            value={bookingContext.theatreId}
            onChange={(e) =>
              setBookingContext((prev) => ({ ...prev, theatreId: e.target.value }))
            }
          >
            {(cityTheatres.length ? cityTheatres : theatres).map((th) => (
              <option key={th.id} value={th.id}>
                {th.name} ({th.screenName})
              </option>
            ))}
          </select>
        </div>

        <div className="mm-genre-pills">
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              className={`mm-genre-pill ${selectedGenre === g ? 'active' : ''}`}
              onClick={() => setSelectedGenre(g)}
            >
              {g}
            </button>
          ))}
        </div>
      </section>

      <section className="mm-section">
        <div className="mm-section-head">
          <div>
            <span className="mm-section-kicker">CURATED REPERTOIRE</span>
            <h2>Featured in 3D Laser</h2>
          </div>
          <span className="mm-section-sub">
            Showing in {selectedCity} • {cityTheatres[0]?.name || theatres[0].name}
          </span>
        </div>

        <div className="mm-featured-grid">
          {featuredMovies.map((movie) => (
            <article key={movie.id} className="mm-featured-card">
              <div className="mm-featured-poster" onClick={() => onSelectMovie(movie)}>
                <MoviePoster movie={movie} />
              </div>
              <div className="mm-featured-info">
                <div className="mm-card-meta-row">
                  <span>{movie.genre}</span>
                  <span>{movie.duration}</span>
                  <span className="mm-gold-text">★ {movie.rating}</span>
                </div>
                <h3>{movie.title}</h3>
                <p>{movie.description}</p>
                <div className="mm-card-actions">
                  <button
                    type="button"
                    className="mm-btn mm-btn-burgundy mm-btn-sm"
                    onClick={() => onSelectMovie(movie)}
                  >
                    Book Now
                  </button>
                  <button
                    type="button"
                    className="mm-btn mm-btn-ghost mm-btn-sm"
                    onClick={() => onEnterAuditorium(movie)}
                  >
                    Preview 3D Hall
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mm-section" id="now-showing">
        <div className="mm-section-head">
          <div>
            <span className="mm-section-kicker">NOW PLAYING</span>
            <h2>Currently Showing</h2>
          </div>
          <span className="mm-section-sub">{filteredNowShowing.length} films available</span>
        </div>

        {filteredNowShowing.length === 0 ? (
          <div className="mm-empty-state">
            <p>No films match &ldquo;{searchQuery}&rdquo; in {selectedGenre}.</p>
            <button
              type="button"
              className="mm-btn mm-btn-outline mm-btn-sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedGenre('All');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mm-movie-grid">
            {filteredNowShowing.map((movie) => (
              <article key={movie.id} className="mm-movie-card">
                <div className="mm-movie-poster-wrap" onClick={() => onSelectMovie(movie)}>
                  <MoviePoster movie={movie} compact />
                </div>
                <div className="mm-movie-card-body">
                  <div className="mm-card-meta-row">
                    <span>{movie.language}</span>
                    <span>{movie.duration}</span>
                  </div>
                  <h3>{movie.title}</h3>
                  <p className="mm-movie-desc">{movie.description}</p>
                  <div className="mm-movie-card-foot">
                    <button
                      type="button"
                      className="mm-btn mm-btn-burgundy mm-btn-block"
                      onClick={() => onSelectMovie(movie)}
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mm-section">
        <div className="mm-section-head">
          <div>
            <span className="mm-section-kicker">COMING SOON</span>
            <h2>Upcoming Releases</h2>
          </div>
        </div>

        <div className="mm-upcoming-grid">
          {upcomingMovies.map((movie) => (
            <article key={movie.id} className="mm-upcoming-card">
              <div className="mm-upcoming-poster">
                <MoviePoster movie={movie} compact />
              </div>
              <div className="mm-upcoming-body">
                <span className="mm-pill-subtle">
                  <Calendar size={12} /> {movie.releaseDate || 'Coming Soon'}
                </span>
                <h3>{movie.title}</h3>
                <p>{movie.description}</p>
                <div className="mm-upcoming-meta">
                  <span>{movie.genre}</span>
                  <span>•</span>
                  <span>{movie.language}</span>
                  <span>•</span>
                  <span>{movie.duration}</span>
                </div>
                <button
                  type="button"
                  className="mm-btn mm-btn-outline mm-btn-sm"
                  onClick={() => onEnterAuditorium(movie)}
                >
                  Preview Trailer Screen in 3D Hall
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

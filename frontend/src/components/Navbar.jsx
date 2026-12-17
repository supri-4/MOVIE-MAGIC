import React from 'react';
import { Film, MapPin, ShieldCheck, Ticket, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CITIES } from '../data/mockCatalog';

export default function Navbar({ route, onNavigate }) {
  const { selectedCity, setSelectedCity, user, backendStatus } = useApp();

  return (
    <header className="mm-navbar">
      <div className="mm-navbar-inner">
        <button
          type="button"
          className="mm-brand"
          onClick={() => onNavigate('home')}
        >
          <span className="mm-brand-crest" aria-hidden="true">
            <Film size={18} />
          </span>
          <span className="mm-brand-text">
            <strong>MOVIE MAGIC</strong>
            <small>3D CINEMA EXPERIENCE</small>
          </span>
        </button>

        <nav className="mm-nav-links" aria-label="Main navigation">
          <button
            type="button"
            className={`mm-nav-link ${route === 'home' ? 'active' : ''}`}
            onClick={() => onNavigate('home')}
          >
            Home
          </button>
          <button
            type="button"
            className={`mm-nav-link ${route === 'movie' ? 'active' : ''}`}
            onClick={() => onNavigate('movie')}
          >
            Showtimes
          </button>
          <button
            type="button"
            className={`mm-nav-link ${route === 'auditorium' ? 'active' : ''}`}
            onClick={() => onNavigate('auditorium')}
          >
            3D Auditorium
          </button>
          <button
            type="button"
            className={`mm-nav-link ${route === 'bookings' ? 'active' : ''}`}
            onClick={() => onNavigate('bookings')}
          >
            <Ticket size={15} />
            <span>My Bookings</span>
          </button>
          <button
            type="button"
            className={`mm-nav-link ${route === 'admin' ? 'active' : ''}`}
            onClick={() => onNavigate('admin')}
          >
            <ShieldCheck size={15} />
            <span>Admin</span>
          </button>
        </nav>

        <div className="mm-nav-actions">
          <label className="mm-city-picker" title="Select City">
            <MapPin size={14} />
            <select
              aria-label="Select city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
            >
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>

          <span
            className={`mm-env-pill ${backendStatus.online ? 'online' : 'local'}`}
            title={
              backendStatus.online
                ? `Connected to Flask backend (${backendStatus.mode})`
                : 'Local Preview Mode (sample catalog & local storage)'
            }
          >
            <span className="dot" />
            {backendStatus.online ? backendStatus.mode.toUpperCase() : 'LOCAL MODE'}
          </span>

          {user ? (
            <button
              type="button"
              className="mm-user-btn"
              onClick={() => onNavigate('bookings')}
            >
              <User size={15} />
              <span>{user.name.split(' ')[0]}</span>
            </button>
          ) : (
            <button
              type="button"
              className="mm-btn mm-btn-burgundy mm-btn-sm"
              onClick={() => onNavigate('auth')}
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

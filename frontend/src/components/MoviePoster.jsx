import React from 'react';

export default function MoviePoster({ movie, compact = false }) {
  const [c1, c2, c3] = movie.palette || ['#242733', '#C5A46D', '#702D3B'];

  return (
    <div
      className={`mm-poster ${compact ? 'compact' : ''}`}
      style={{ background: movie.posterGradient }}
    >
      <svg
        className="mm-poster-art"
        viewBox="0 0 300 420"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${movie.id}`} cx="50%" cy="38%" r="55%">
            <stop offset="0%" stopColor={c2} stopOpacity="0.42" />
            <stop offset="55%" stopColor={c3} stopOpacity="0.22" />
            <stop offset="100%" stopColor={c1} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="300" height="420" fill="transparent" />
        <circle cx="150" cy="165" r="145" fill={`url(#glow-${movie.id})`} />
        <circle
          cx="150"
          cy="165"
          r="92"
          fill="none"
          stroke={c2}
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <circle
          cx="150"
          cy="165"
          r="62"
          fill="none"
          stroke="#F5F0E8"
          strokeOpacity="0.18"
          strokeWidth="0.8"
          strokeDasharray="4 6"
        />
        <line
          x1="36"
          y1="165"
          x2="264"
          y2="165"
          stroke={c2}
          strokeOpacity="0.24"
          strokeWidth="0.75"
        />
        <rect
          x="16"
          y="16"
          width="268"
          height="388"
          fill="none"
          stroke="#C5A46D"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
      </svg>

      <div className="mm-poster-content">
        <div className="mm-poster-top">
          <span className="mm-poster-cert">{movie.certificate || 'UA'}</span>
          {movie.status === 'upcoming' ? (
            <span className="mm-poster-badge">UPCOMING</span>
          ) : (
            <span className="mm-poster-rating">★ {movie.rating}</span>
          )}
        </div>

        <div className="mm-poster-bottom">
          <span className="mm-poster-genre">{movie.genre}</span>
          <h3>{movie.title}</h3>
          {!compact && <p>{movie.tagline}</p>}
        </div>
      </div>
    </div>
  );
}

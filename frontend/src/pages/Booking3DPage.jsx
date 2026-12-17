import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Compass,
  Eye,
  GitCompare,
  Layers,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import AuditoriumViewport, { CAMERA_PRESETS } from '../components/three/AuditoriumViewport';
import SeatPreviewViewport from '../components/three/SeatPreviewViewport';
import AuditoriumFallback from '../components/three/AuditoriumFallback';
import { WebGLErrorBoundary, isWebGLAvailable } from '../components/three/WebGLGuard';
import { AUDITORIUM_SEATS, SEAT_CATEGORIES, SEAT_MAP } from '../data/theatreLayout';
import { analyzeSeatVisibility } from '../utils/visibilityEngine';
import { fetchBookedSeats } from '../services/api';
import { SHOWTIMES, getInitialBookedSeats, getUpcomingDates } from '../data/mockCatalog';

const QUICK_VANTAGE_SEATS = [
  { id: 'A6', label: 'A6 Front' },
  { id: 'D1', label: 'D1 Left Wing' },
  { id: 'D12', label: 'D12 Right Wing' },
  { id: 'F7', label: 'F7 Sweet Spot' },
  { id: 'H5', label: 'H5 VIP Recliner' },
];

export default function Booking3DPage({ onBack, onCheckout }) {
  const { movies, theatres, bookingContext, setBookingContext } = useApp();

  const movie = useMemo(
    () => movies.find((m) => m.id === bookingContext.movieId) || movies[0],
    [movies, bookingContext.movieId]
  );
  const theatre = useMemo(
    () => theatres.find((t) => t.id === bookingContext.theatreId) || theatres[0],
    [theatres, bookingContext.theatreId]
  );

  const [bookedSeats, setBookedSeats] = useState(() =>
    getInitialBookedSeats(movie.id, theatre.id, bookingContext.date, bookingContext.time)
  );
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [inspectedSeatId, setInspectedSeatId] = useState('F7');
  const [comparedSeatIds, setComparedSeatIds] = useState(['A6', 'F7', 'H5']);
  const [viewMode, setViewMode] = useState('overview');
  const [presetKey, setPresetKey] = useState('overview');
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState('visibility');
  const [feedbackNotice, setFeedbackNotice] = useState('');
  const [webglSupported] = useState(() => isWebGLAvailable());

  const dates = useMemo(() => getUpcomingDates(), []);

  useEffect(() => {
    let active = true;
    (async () => {
      const booked = await fetchBookedSeats({
        movieId: movie.id,
        theatreId: theatre.id,
        date: bookingContext.date,
        time: bookingContext.time,
      });
      if (!active) return;
      setBookedSeats(booked);
      setSelectedSeatIds((prev) => prev.filter((id) => !booked.includes(id)));
    })();
    return () => {
      active = false;
    };
  }, [movie.id, theatre.id, bookingContext.date, bookingContext.time]);

  const bookedSet = useMemo(() => new Set(bookedSeats), [bookedSeats]);
  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);
  const comparedSet = useMemo(() => new Set(comparedSeatIds), [comparedSeatIds]);

  const inspectedSeat = SEAT_MAP[inspectedSeatId] || AUDITORIUM_SEATS[0];

  const visibility = useMemo(
    () => analyzeSeatVisibility(inspectedSeat, bookedSet),
    [inspectedSeat, bookedSet]
  );

  const comparedAnalyses = useMemo(
    () =>
      comparedSeatIds
        .map((id) => SEAT_MAP[id])
        .filter(Boolean)
        .map((seat) => analyzeSeatVisibility(seat, bookedSet)),
    [comparedSeatIds, bookedSet]
  );

  const handleSelectSeat = (seat) => {
    setFeedbackNotice('');
    setInspectedSeatId(seat.id);

    if (bookedSet.has(seat.id)) {
      setFeedbackNotice(
        `Seat ${seat.id} is already booked. Previewing its screen view for reference.`
      );
      return;
    }

    setSelectedSeatIds((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      }
      if (prev.length >= 10) {
        setFeedbackNotice('Maximum 10 seats can be booked in a single reservation.');
        return prev;
      }
      return [...prev, seat.id];
    });
  };

  const toggleCompareSeat = (seatId) => {
    setComparedSeatIds((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((id) => id !== seatId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), seatId];
      }
      return [...prev, seatId];
    });
  };

  const stepSeat = (delta) => {
    const idx = AUDITORIUM_SEATS.findIndex((s) => s.id === inspectedSeat.id);
    if (idx === -1) return;
    const nextIdx = (idx + delta + AUDITORIUM_SEATS.length) % AUDITORIUM_SEATS.length;
    setInspectedSeatId(AUDITORIUM_SEATS[nextIdx].id);
  };

  const selectedSeatsList = useMemo(
    () => selectedSeatIds.map((id) => SEAT_MAP[id]).filter(Boolean),
    [selectedSeatIds]
  );

  const ticketSubtotal = useMemo(
    () => selectedSeatsList.reduce((sum, s) => sum + s.price, 0),
    [selectedSeatsList]
  );
  const convenienceFee = selectedSeatsList.length > 0 ? selectedSeatsList.length * 25 : 0;
  const totalAmount = ticketSubtotal + convenienceFee;

  const inspectedStatus = bookedSet.has(inspectedSeat.id)
    ? 'booked'
    : selectedSet.has(inspectedSeat.id)
    ? 'selected'
    : 'available';

  return (
    <div className="mm-studio-page">
      <div className="mm-studio-topbar">
        <div className="mm-studio-title">
          <button type="button" className="mm-icon-btn" onClick={onBack} title="Back to Show Details">
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="mm-studio-kicker">
              {theatre.name} • {theatre.screenName}
            </div>
            <h2>{movie.title}</h2>
          </div>
        </div>

        <div className="mm-studio-selectors">
          <select
            aria-label="Change movie"
            value={movie.id}
            onChange={(e) =>
              setBookingContext((prev) => ({ ...prev, movieId: e.target.value }))
            }
          >
            {movies.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Change show date"
            value={bookingContext.date}
            onChange={(e) =>
              setBookingContext((prev) => ({ ...prev, date: e.target.value }))
            }
          >
            {dates.map((d) => (
              <option key={d.iso} value={d.iso}>
                {d.dayName} ({d.label})
              </option>
            ))}
          </select>

          <select
            aria-label="Change showtime"
            value={bookingContext.time}
            onChange={(e) =>
              setBookingContext((prev) => ({ ...prev, time: e.target.value }))
            }
          >
            {SHOWTIMES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="mm-legend">
          <span>
            <i className="swatch available" /> Available
          </span>
          <span>
            <i className="swatch selected" /> Selected
          </span>
          <span>
            <i className="swatch booked" /> Booked
          </span>
          <span>
            <i className="swatch gold" /> Inspecting
          </span>
        </div>
      </div>

      <div className="mm-studio-workspace">
        <div className="mm-auditorium-stage">
          <div className="mm-stage-hud-top">
            <div className="mm-preset-group">
              {Object.entries(CAMERA_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  type="button"
                  className={`mm-hud-pill ${
                    viewMode === 'overview' && presetKey === key ? 'active' : ''
                  }`}
                  onClick={() => {
                    setViewMode('overview');
                    setPresetKey(key);
                    setPresetTrigger((n) => n + 1);
                  }}
                >
                  <Compass size={13} />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>

            <div className="mm-hud-right-actions">
              {viewMode === 'seat' ? (
                <button
                  type="button"
                  className="mm-btn mm-btn-gold mm-btn-sm"
                  onClick={() => setViewMode('overview')}
                >
                  <RotateCcw size={14} />
                  <span>Return to 3D Auditorium</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="mm-btn mm-btn-burgundy mm-btn-sm"
                  onClick={() => setViewMode('seat')}
                >
                  <Eye size={14} />
                  <span>VIEW FROM MY SEAT ({inspectedSeat.id})</span>
                </button>
              )}
            </div>
          </div>

          {webglSupported ? (
            <WebGLErrorBoundary
              fallback={
                <AuditoriumFallback
                  bookedSet={bookedSet}
                  selectedSet={selectedSet}
                  inspectedSeat={inspectedSeat}
                  onSelectSeat={handleSelectSeat}
                />
              }
            >
              <AuditoriumViewport
                movie={movie}
                bookedSet={bookedSet}
                selectedSet={selectedSet}
                inspectedSeat={inspectedSeat}
                comparedSet={comparedSet}
                onSelectSeat={handleSelectSeat}
                viewMode={viewMode}
                presetKey={presetKey}
                presetTrigger={presetTrigger}
              />
            </WebGLErrorBoundary>
          ) : (
            <AuditoriumFallback
              bookedSet={bookedSet}
              selectedSet={selectedSet}
              inspectedSeat={inspectedSeat}
              onSelectSeat={handleSelectSeat}
            />
          )}

          {viewMode === 'seat' && (
            <div className="mm-pov-overlay">
              <div className="mm-pov-badge">
                <Camera size={14} />
                <span>
                  FIRST-PERSON SEAT VIEW • <strong>{inspectedSeat.id}</strong> (
                  {inspectedSeat.category})
                </span>
              </div>
              <p className="mm-pov-hint">
                Drag gently to look around from your seat • {visibility.distanceMeters}m from screen
                • {visibility.rating} ({visibility.visibilityPct}%)
              </p>
              <div className="mm-pov-nav">
                <button type="button" className="mm-hud-pill" onClick={() => stepSeat(-1)}>
                  <ArrowLeft size={13} /> Prev Seat
                </button>
                <button
                  type="button"
                  className="mm-btn mm-btn-burgundy mm-btn-sm"
                  onClick={() => handleSelectSeat(inspectedSeat)}
                  disabled={bookedSet.has(inspectedSeat.id)}
                >
                  {bookedSet.has(inspectedSeat.id)
                    ? 'Seat Booked'
                    : selectedSet.has(inspectedSeat.id)
                    ? `Deselect ${inspectedSeat.id}`
                    : `Select ${inspectedSeat.id} (₹${inspectedSeat.price})`}
                </button>
                <button type="button" className="mm-hud-pill" onClick={() => stepSeat(1)}>
                  Next Seat <ArrowRight size={13} />
                </button>
              </div>
            </div>
          )}

          <div className="mm-stage-hud-bottom">
            <span className="mm-hud-caption">
              Rotate, zoom &amp; click any 3D chair • Quick vantage points:
            </span>
            <div className="mm-vantage-pills">
              {QUICK_VANTAGE_SEATS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`mm-vantage-pill ${inspectedSeat.id === v.id ? 'active' : ''}`}
                  onClick={() => setInspectedSeatId(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside className="mm-inspector-panel">
          <div className="mm-inspected-header">
            <div>
              <span className="mm-section-kicker">INSPECTING SEAT</span>
              <div className="mm-inspected-title-row">
                <h3>Seat {inspectedSeat.id}</h3>
                <span className="mm-cat-badge">{inspectedSeat.category}</span>
                <span className="mm-price-badge">₹{inspectedSeat.price}</span>
              </div>
            </div>
            <div className="mm-inspected-actions">
              <button
                type="button"
                className={`mm-btn mm-btn-sm ${
                  inspectedStatus === 'selected' ? 'mm-btn-outline' : 'mm-btn-burgundy'
                }`}
                disabled={inspectedStatus === 'booked'}
                onClick={() => handleSelectSeat(inspectedSeat)}
              >
                {inspectedStatus === 'booked'
                  ? 'Booked'
                  : inspectedStatus === 'selected'
                  ? 'Remove Seat'
                  : 'Select Seat'}
              </button>
            </div>
          </div>

          {feedbackNotice && (
            <div className="mm-notice-bar">
              <AlertTriangle size={14} />
              <span>{feedbackNotice}</span>
            </div>
          )}

          <div className="mm-preview-card">
            <div className="mm-preview-card-head">
              <div>
                <strong>Real-Time View From Seat {inspectedSeat.id}</strong>
                <small>
                  Eye coords: ({inspectedSeat.eyePosition[0].toFixed(1)}m,{' '}
                  {inspectedSeat.eyePosition[1].toFixed(1)}m,{' '}
                  {inspectedSeat.eyePosition[2].toFixed(1)}m)
                </small>
              </div>
              <button
                type="button"
                className="mm-btn mm-btn-gold mm-btn-xs"
                onClick={() => setViewMode(viewMode === 'seat' ? 'overview' : 'seat')}
              >
                <Eye size={13} />
                <span>{viewMode === 'seat' ? 'Exit POV' : 'VIEW FROM MY SEAT'}</span>
              </button>
            </div>

            <div className="mm-preview-viewport-box">
              {webglSupported ? (
                <WebGLErrorBoundary
                  fallback={
                    <div className="mm-preview-fallback">
                      <div
                        className="mm-preview-fallback-screen"
                        style={{
                          transform: `perspective(320px) rotateY(${
                            (inspectedSeat.position[0] / 6.5) * 14
                          }deg) scale(${Math.max(
                            0.58,
                            Math.min(1.18, 13.5 / visibility.distanceMeters)
                          )})`,
                        }}
                      >
                        {movie.title}
                      </div>
                      <small>{visibility.perspectiveNote}</small>
                    </div>
                  }
                >
                  <SeatPreviewViewport
                    movie={movie}
                    seat={inspectedSeat}
                    bookedSet={bookedSet}
                    selectedSet={selectedSet}
                  />
                </WebGLErrorBoundary>
              ) : (
                <div className="mm-preview-fallback">
                  <div
                    className="mm-preview-fallback-screen"
                    style={{
                      transform: `perspective(320px) rotateY(${
                        (inspectedSeat.position[0] / 6.5) * 14
                      }deg) scale(${Math.max(
                        0.58,
                        Math.min(1.18, 13.5 / visibility.distanceMeters)
                      )})`,
                    }}
                  >
                    {movie.title}
                  </div>
                  <small>{visibility.perspectiveNote}</small>
                </div>
              )}
              <div className="mm-preview-tag">
                <span>POV • {inspectedSeat.id}</span>
                <span>{visibility.distanceMeters}m</span>
              </div>
            </div>

            <div className="mm-preview-subbar">
              <span>{visibility.perspectiveNote}</span>
              <button
                type="button"
                className={`mm-link-btn ${comparedSet.has(inspectedSeat.id) ? 'active' : ''}`}
                onClick={() => toggleCompareSeat(inspectedSeat.id)}
              >
                <GitCompare size={13} />
                <span>
                  {comparedSet.has(inspectedSeat.id) ? 'Pinned in Compare' : 'Add to Compare'}
                </span>
              </button>
            </div>
          </div>

          <div className="mm-inspector-tabs">
            <button
              type="button"
              className={activeTab === 'visibility' ? 'active' : ''}
              onClick={() => setActiveTab('visibility')}
            >
              <Sparkles size={14} /> Visibility
            </button>
            <button
              type="button"
              className={activeTab === 'compare' ? 'active' : ''}
              onClick={() => setActiveTab('compare')}
            >
              <GitCompare size={14} /> Compare ({comparedAnalyses.length})
            </button>
            <button
              type="button"
              className={activeTab === 'seats' ? 'active' : ''}
              onClick={() => setActiveTab('seats')}
            >
              <Layers size={14} /> Tiers &amp; Quick Pick
            </button>
          </div>

          {activeTab === 'visibility' && (
            <div className="mm-visibility-card">
              <div className="mm-vis-score-row">
                <div>
                  <span className={`mm-vis-badge ${visibility.tierClass}`}>
                    {visibility.rating}
                  </span>
                  <small className="mm-vis-sim-label">Estimated Visibility Simulation</small>
                </div>
                <strong className="mm-vis-pct">{visibility.visibilityPct}%</strong>
              </div>

              <div className="mm-vis-bar-track">
                <div
                  className={`mm-vis-bar-fill ${visibility.tierClass}`}
                  style={{ width: `${visibility.visibilityPct}%` }}
                />
              </div>

              <div className="mm-vis-metrics-grid">
                <div className="mm-metric-box">
                  <span>Screen Distance</span>
                  <strong>{visibility.distanceMeters} m</strong>
                </div>
                <div className="mm-metric-box">
                  <span>Horizontal Angle</span>
                  <strong>
                    {visibility.horizontalAngleDeg}° off-axis ({visibility.horizontalFovDeg}° FOV)
                  </strong>
                </div>
                <div className="mm-metric-box">
                  <span>Vertical Elevation</span>
                  <strong>
                    {visibility.verticalAngleDeg > 0 ? '+' : ''}
                    {visibility.verticalAngleDeg}° (top {visibility.verticalTopAngleDeg}°)
                  </strong>
                </div>
                <div className="mm-metric-box">
                  <span>Apparent Screen</span>
                  <strong>{visibility.apparentCoveragePct}% field coverage</strong>
                </div>
              </div>

              <div className="mm-obstruction-box">
                <strong>Sightline Check:</strong> {visibility.obstructionSummary}
              </div>

              <p className="mm-calibration-disclaimer">
                Simulated estimate computed from 3D auditorium coordinates and standard seated head
                heights — not a professionally calibrated acoustic/optical measurement.
              </p>
            </div>
          )}

          {activeTab === 'compare' && (
            <div className="mm-compare-panel">
              <p className="mm-compare-hint">
                Click any seat in 3D and press &ldquo;Add to Compare&rdquo; (up to 4 seats). Click a
                column to inspect its 3D view.
              </p>
              <div className="mm-compare-grid">
                {comparedAnalyses.map((item) => (
                  <div
                    key={item.seatId}
                    className={`mm-compare-col ${
                      inspectedSeat.id === item.seatId ? 'active' : ''
                    }`}
                    onClick={() => setInspectedSeatId(item.seatId)}
                  >
                    <div className="mm-compare-col-head">
                      <strong>{item.seatId}</strong>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCompareSeat(item.seatId);
                        }}
                        title="Remove from comparison"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <span className={`mm-vis-badge sm ${item.tierClass}`}>
                      {item.visibilityPct}% • {item.rating.replace(' View', '')}
                    </span>
                    <div className="mm-compare-stats">
                      <div>
                        <span>Category</span>
                        <b>{item.category}</b>
                      </div>
                      <div>
                        <span>Price</span>
                        <b>₹{item.price}</b>
                      </div>
                      <div>
                        <span>Distance</span>
                        <b>{item.distanceMeters} m</b>
                      </div>
                      <div>
                        <span>H-Angle</span>
                        <b>{item.horizontalAngleDeg}°</b>
                      </div>
                      <div>
                        <span>V-Tilt</span>
                        <b>{item.verticalAngleDeg}°</b>
                      </div>
                      <div>
                        <span>Sightline</span>
                        <b>{item.obstructions.length ? 'Overlap' : 'Clear'}</b>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="mm-btn mm-btn-outline mm-btn-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectedSeatId(item.seatId);
                        setViewMode('seat');
                      }}
                    >
                      View POV
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'seats' && (
            <div className="mm-tiers-panel">
              <div className="mm-tier-legend-list">
                {Object.values(SEAT_CATEGORIES).map((cat) => (
                  <div key={cat.label} className="mm-tier-item">
                    <div>
                      <strong>{cat.label}</strong>
                      <small>{cat.description}</small>
                    </div>
                    <span>₹{cat.price}</span>
                  </div>
                ))}
              </div>
              <div className="mm-quick-seat-grid">
                {AUDITORIUM_SEATS.map((seat) => {
                  const st = bookedSet.has(seat.id)
                    ? 'booked'
                    : selectedSet.has(seat.id)
                    ? 'selected'
                    : 'available';
                  return (
                    <button
                      key={seat.id}
                      type="button"
                      className={`mm-mini-seat ${st} ${
                        inspectedSeat.id === seat.id ? 'inspected' : ''
                      }`}
                      onClick={() => handleSelectSeat(seat)}
                    >
                      {seat.id}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mm-checkout-box">
            <div className="mm-checkout-seats">
              <div className="mm-checkout-head">
                <strong>Selected Seats ({selectedSeatsList.length})</strong>
                {selectedSeatsList.length > 0 && (
                  <button
                    type="button"
                    className="mm-link-btn"
                    onClick={() => setSelectedSeatIds([])}
                  >
                    Clear All
                  </button>
                )}
              </div>

              {selectedSeatsList.length === 0 ? (
                <p className="mm-checkout-empty">
                  Click any green available chair in the 3D auditorium to select seats.
                </p>
              ) : (
                <div className="mm-selected-chips">
                  {selectedSeatsList.map((s) => (
                    <span key={s.id} className="mm-seat-chip">
                      <span>
                        {s.id} ({s.category}) • ₹{s.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectSeat(s)}
                        aria-label={`Remove seat ${s.id}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mm-checkout-totals">
              <div>
                <span>Tickets ({selectedSeatsList.length})</span>
                <span>₹{ticketSubtotal}</span>
              </div>
              <div>
                <span>Convenience &amp; 3D Glasses</span>
                <span>₹{convenienceFee}</span>
              </div>
              <div className="mm-total-line">
                <strong>Total Payable</strong>
                <strong>₹{totalAmount}</strong>
              </div>
            </div>

            <button
              type="button"
              className="mm-btn mm-btn-burgundy mm-btn-block"
              disabled={selectedSeatsList.length === 0}
              onClick={() =>
                onCheckout({
                  movie,
                  theatre,
                  date: bookingContext.date,
                  time: bookingContext.time,
                  seats: selectedSeatsList,
                  subtotal: ticketSubtotal,
                  fee: convenienceFee,
                  totalAmount,
                })
              }
            >
              <CheckCircle2 size={17} />
              <span>
                {selectedSeatsList.length > 0
                  ? `Proceed to Booking • ₹${totalAmount}`
                  : 'Select Seats to Continue'}
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

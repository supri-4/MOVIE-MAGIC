import React from 'react';
import { AUDITORIUM_SEATS, ROW_DEFINITIONS } from '../../data/theatreLayout';

export default function AuditoriumFallback({
  bookedSet,
  selectedSet,
  inspectedSeat,
  onSelectSeat,
}) {
  return (
    <div className="webgl-fallback">
      <div className="webgl-fallback-banner">
        <strong>Architectural Layout Mode</strong>
        <span>
          WebGL 3D rendering is unavailable in this browser environment. You can still inspect every
          seat&apos;s geometric screen distance, viewing angles, and complete your booking below.
        </span>
      </div>

      <div className="fallback-screen-arc">
        <span>CINEMASCOPE SCREEN • 13.0m × 5.5m</span>
      </div>

      <div className="fallback-rows">
        {ROW_DEFINITIONS.map((rowDef) => {
          const rowSeats = AUDITORIUM_SEATS.filter((s) => s.row === rowDef.row);
          const half = rowSeats.length / 2;

          return (
            <div key={rowDef.row} className="fallback-row">
              <span className="fallback-row-label">
                {rowDef.row}
                <small>{rowDef.category}</small>
              </span>
              <div className="fallback-seat-bank">
                {rowSeats.slice(0, half).map((seat) => {
                  const status = bookedSet.has(seat.id)
                    ? 'booked'
                    : selectedSet.has(seat.id)
                    ? 'selected'
                    : 'available';
                  return (
                    <button
                      key={seat.id}
                      type="button"
                      className={`fallback-seat ${status} ${
                        inspectedSeat?.id === seat.id ? 'inspected' : ''
                      } ${seat.category === 'Recliner' ? 'recliner' : ''}`}
                      onClick={() => onSelectSeat(seat)}
                      title={`${seat.id} • ${seat.category} • ₹${seat.price}`}
                    >
                      {seat.number}
                    </button>
                  );
                })}
              </div>
              <div className="fallback-aisle" />
              <div className="fallback-seat-bank">
                {rowSeats.slice(half).map((seat) => {
                  const status = bookedSet.has(seat.id)
                    ? 'booked'
                    : selectedSet.has(seat.id)
                    ? 'selected'
                    : 'available';
                  return (
                    <button
                      key={seat.id}
                      type="button"
                      className={`fallback-seat ${status} ${
                        inspectedSeat?.id === seat.id ? 'inspected' : ''
                      } ${seat.category === 'Recliner' ? 'recliner' : ''}`}
                      onClick={() => onSelectSeat(seat)}
                      title={`${seat.id} • ${seat.category} • ₹${seat.price}`}
                    >
                      {seat.number}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

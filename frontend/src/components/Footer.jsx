import React from 'react';
import { Film } from 'lucide-react';

export default function Footer({ onNavigate }) {
  return (
    <footer className="mm-footer">
      <div className="mm-footer-inner">
        <div className="mm-footer-brand">
          <div className="mm-brand-inline">
            <Film size={18} />
            <strong>MOVIE MAGIC 3D</strong>
          </div>
          <p>
            Architectural 3D auditorium exploration and seat-level sightline previews crafted for
            discerning cinema patrons.
          </p>
        </div>

        <div className="mm-footer-col">
          <h4>Experience</h4>
          <button type="button" onClick={() => onNavigate('home')}>Now Showing</button>
          <button type="button" onClick={() => onNavigate('movie')}>Select Showtime</button>
          <button type="button" onClick={() => onNavigate('auditorium')}>3D Seat Studio</button>
        </div>

        <div className="mm-footer-col">
          <h4>Account &amp; Cloud</h4>
          <button type="button" onClick={() => onNavigate('bookings')}>Booking History &amp; QR</button>
          <button type="button" onClick={() => onNavigate('auth')}>Sign In / Register</button>
          <button type="button" onClick={() => onNavigate('admin')}>Admin Console</button>
        </div>

        <div className="mm-footer-col">
          <h4>Architecture</h4>
          <span>Three.js &amp; React Three Fiber</span>
          <span>Flask REST + Boto3</span>
          <span>AWS EC2 • DynamoDB • SNS • IAM</span>
        </div>
      </div>

      <div className="mm-footer-bottom">
        <span>© {new Date().getFullYear()} Movie Magic 3D. All rights reserved.</span>
        <span>
          Visibility metrics are simulated geometric estimates based on virtual theatre coordinates.
        </span>
      </div>
    </footer>
  );
}

import React, { useState } from 'react';
import { Lock, Mail, Phone, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function AuthPage({ onSuccess }) {
  const { signIn, signUp } = useApp();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await signUp({ name, email, phone, password });
      } else {
        await signIn({ email, password });
      }
      onSuccess();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mm-page mm-auth-page">
      <div className="mm-auth-card">
        <span className="mm-section-kicker">MOVIE MAGIC 3D MEMBERSHIP</span>
        <h1>{mode === 'login' ? 'Welcome Back' : 'Create Your Account'}</h1>
        <p>
          {mode === 'login'
            ? 'Access your 3D cinema passes, preferred seats, and booking history.'
            : 'Join Movie Magic 3D for instant QR passes and SNS showtime alerts.'}
        </p>

        <div className="mm-auth-tabs">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'active' : ''}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mm-auth-form">
          {mode === 'register' && (
            <>
              <label>
                <span>Full Name</span>
                <div className="mm-input-icon">
                  <User size={15} />
                  <input
                    type="text"
                    required
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </label>
              <label>
                <span>Mobile (Optional for SNS alerts)</span>
                <div className="mm-input-icon">
                  <Phone size={15} />
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </label>
            </>
          )}

          <label>
            <span>Email Address</span>
            <div className="mm-input-icon">
              <Mail size={15} />
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>

          <label>
            <span>Password</span>
            <div className="mm-input-icon">
              <Lock size={15} />
              <input
                type="password"
                required
                minLength={4}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </label>

          {error && <div className="mm-error-banner">{error}</div>}

          <button
            type="submit"
            className="mm-btn mm-btn-burgundy mm-btn-block"
            disabled={loading}
          >
            {loading
              ? 'Authenticating...'
              : mode === 'login'
              ? 'Sign In to Movie Magic'
              : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}

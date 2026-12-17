import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import MovieDetailPage from './pages/MovieDetailPage';
import Booking3DPage from './pages/Booking3DPage';
import ConfirmationPage from './pages/ConfirmationPage';
import AuthPage from './pages/AuthPage';
import ProfileBookingsPage from './pages/ProfileBookingsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

function AppShell() {
  const { setBookingContext, setLatestConfirmation } = useApp();
  const [route, setRoute] = useState('home');
  const [draftCheckout, setDraftCheckout] = useState(null);

  const navigate = (nextRoute) => {
    if (nextRoute !== 'confirmation') {
      setLatestConfirmation(null);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMovie = (movie) => {
    setBookingContext((prev) => ({ ...prev, movieId: movie.id }));
    navigate('movie');
  };

  const handleEnterAuditorium = (movie) => {
    if (movie?.id) {
      setBookingContext((prev) => ({ ...prev, movieId: movie.id }));
    }
    navigate('auditorium');
  };

  const handleProceedCheckout = (payload) => {
    setLatestConfirmation(null);
    setDraftCheckout(payload);
    navigate('confirmation');
  };

  return (
    <div className="mm-shell">
      <Navbar route={route} onNavigate={navigate} />

      <main className="mm-main">
        {route === 'home' && (
          <HomePage
            onSelectMovie={handleSelectMovie}
            onEnterAuditorium={handleEnterAuditorium}
          />
        )}
        {route === 'movie' && (
          <MovieDetailPage
            onBack={() => navigate('home')}
            onProceedTo3D={() => navigate('auditorium')}
          />
        )}
        {route === 'auditorium' && (
          <Booking3DPage
            onBack={() => navigate('movie')}
            onCheckout={handleProceedCheckout}
          />
        )}
        {route === 'confirmation' && (
          <ConfirmationPage
            draftCheckout={draftCheckout}
            onBackToSeats={() => navigate('auditorium')}
            onGoBookings={() => navigate('bookings')}
            onGoHome={() => navigate('home')}
          />
        )}
        {route === 'auth' && <AuthPage onSuccess={() => navigate('bookings')} />}
        {route === 'bookings' && <ProfileBookingsPage onNavigate={navigate} />}
        {route === 'admin' && <AdminDashboardPage />}
      </main>

      {route !== 'auditorium' && <Footer onNavigate={navigate} />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

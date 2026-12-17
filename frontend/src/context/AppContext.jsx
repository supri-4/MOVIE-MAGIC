import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  checkBackendHealth,
  fetchCatalog,
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/api';
import { CITIES, MOVIES, THEATRES, getUpcomingDates } from '../data/mockCatalog';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [movies, setMovies] = useState(MOVIES);
  const [theatres, setTheatres] = useState(THEATRES);
  const [selectedCity, setSelectedCity] = useState(CITIES[0]);
  const [user, setUser] = useState(null);
  const [backendStatus, setBackendStatus] = useState({ online: false, mode: 'checking' });

  const upcomingDates = getUpcomingDates();
  const [bookingContext, setBookingContext] = useState({
    movieId: MOVIES[0].id,
    theatreId: THEATRES[0].id,
    date: upcomingDates[0].iso,
    time: '06:00 PM',
  });

  const [latestConfirmation, setLatestConfirmation] = useState(null);

  const refreshCatalog = useCallback(async () => {
    const { movies: m, theatres: t } = await fetchCatalog();
    setMovies(m);
    setTheatres(t);
  }, []);

  useEffect(() => {
    (async () => {
      const [health, currentUser] = await Promise.all([
        checkBackendHealth(),
        fetchCurrentUser(),
      ]);
      setBackendStatus(health);
      if (currentUser) setUser(currentUser);
      await refreshCatalog();
    })();
  }, [refreshCatalog]);

  const handleCityChange = (city) => {
    setSelectedCity(city);
    const firstInCity = theatres.find((t) => t.city === city);
    if (firstInCity) {
      setBookingContext((prev) => ({ ...prev, theatreId: firstInCity.id }));
    }
  };

  const signIn = async (creds) => {
    const u = await loginUser(creds);
    setUser(u);
    return u;
  };

  const signUp = async (payload) => {
    const u = await registerUser(payload);
    setUser(u);
    return u;
  };

  const signOut = async () => {
    await logoutUser();
    setUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        movies,
        setMovies,
        theatres,
        setTheatres,
        selectedCity,
        setSelectedCity: handleCityChange,
        user,
        setUser,
        signIn,
        signUp,
        signOut,
        backendStatus,
        bookingContext,
        setBookingContext,
        latestConfirmation,
        setLatestConfirmation,
        refreshCatalog,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

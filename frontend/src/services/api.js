import { MOVIES, THEATRES, getInitialBookedSeats } from '../data/mockCatalog';

const API_BASE = '/api';

const STORAGE_KEYS = {
  user: 'mm3d_user',
  bookings: 'mm3d_bookings',
  customMovies: 'mm3d_movies',
  customTheatres: 'mm3d_theatres',
  showBookedOverrides: 'mm3d_booked_overrides',
};

async function requestJson(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data;
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export async function checkBackendHealth() {
  try {
    const data = await requestJson('/health');
    return { online: true, mode: data.storage_mode || 'sqlite', snsEnabled: !!data.sns_enabled };
  } catch {
    return { online: false, mode: 'local-preview', snsEnabled: false };
  }
}

export async function fetchCatalog() {
  try {
    const data = await requestJson('/catalog');
    return {
      movies: data.movies || MOVIES,
      theatres: data.theatres || THEATRES,
      fromBackend: true,
    };
  } catch {
    const movies = readLocal(STORAGE_KEYS.customMovies, MOVIES);
    const theatres = readLocal(STORAGE_KEYS.customTheatres, THEATRES);
    return { movies, theatres, fromBackend: false };
  }
}

export async function fetchBookedSeats({ movieId, theatreId, date, time }) {
  try {
    const params = new URLSearchParams({ movieId, theatreId, date, time });
    const data = await requestJson(`/shows/seats?${params.toString()}`);
    return data.bookedSeats || [];
  } catch {
    const key = `${movieId}__${theatreId}__${date}__${time}`;
    const overrides = readLocal(STORAGE_KEYS.showBookedOverrides, {});
    if (overrides[key]) return overrides[key];
    return getInitialBookedSeats(movieId, theatreId, date, time);
  }
}

export async function createBooking(payload) {
  try {
    const data = await requestJson('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { ...data.booking, fromBackend: true };
  } catch (err) {
    if (err.message && /already booked|duplicate|select/i.test(err.message)) {
      throw err;
    }

    const key = `${payload.movieId}__${payload.theatreId}__${payload.date}__${payload.time}`;
    const overrides = readLocal(STORAGE_KEYS.showBookedOverrides, {});
    const existing = new Set(
      overrides[key] || getInitialBookedSeats(payload.movieId, payload.theatreId, payload.date, payload.time)
    );

    const conflict = payload.seats.filter((s) => existing.has(s));
    if (conflict.length > 0) {
      throw new Error(`Seats already booked: ${conflict.join(', ')}`);
    }

    payload.seats.forEach((s) => existing.add(s));
    overrides[key] = Array.from(existing);
    writeLocal(STORAGE_KEYS.showBookedOverrides, overrides);

    const booking = {
      bookingId: `MM3D-${Math.floor(100000 + Math.random() * 900000)}`,
      ...payload,
      status: 'CONFIRMED',
      paymentStatus: 'PAID (DEV MOCK)',
      createdAt: new Date().toISOString(),
      snsNotification: 'Simulated local notification (configure AWS SNS for live SMS/email)',
    };

    const allBookings = readLocal(STORAGE_KEYS.bookings, []);
    allBookings.unshift(booking);
    writeLocal(STORAGE_KEYS.bookings, allBookings);
    return { ...booking, fromBackend: false };
  }
}

export async function fetchMyBookings(userEmail) {
  try {
    const data = await requestJson('/bookings/mine');
    return data.bookings || [];
  } catch {
    const all = readLocal(STORAGE_KEYS.bookings, []);
    if (!userEmail) return all;
    return all.filter((b) => b.userEmail === userEmail || !b.userEmail);
  }
}

export async function fetchCurrentUser() {
  try {
    const data = await requestJson('/auth/me');
    return data.user || null;
  } catch {
    return readLocal(STORAGE_KEYS.user, null);
  }
}

export async function registerUser({ name, email, password, phone }) {
  try {
    const data = await requestJson('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, phone }),
    });
    return data.user;
  } catch (err) {
    if (err.message && /already|exists|required/i.test(err.message)) {
      throw err;
    }
    const user = {
      id: `usr-${Date.now()}`,
      name,
      email: email.toLowerCase(),
      phone: phone || '',
      role: email.toLowerCase().includes('admin') ? 'admin' : 'customer',
      createdAt: new Date().toISOString(),
    };
    writeLocal(STORAGE_KEYS.user, user);
    return user;
  }
}

export async function loginUser({ email, password }) {
  try {
    const data = await requestJson('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return data.user;
  } catch (err) {
    if (err.message && /invalid|password|not found/i.test(err.message)) {
      throw err;
    }
    const user = {
      id: `usr-${Date.now()}`,
      name: email.split('@')[0].replace(/[^a-zA-Z]/g, ' ').trim() || 'Cinema Guest',
      email: email.toLowerCase(),
      role: email.toLowerCase().includes('admin') ? 'admin' : 'customer',
      createdAt: new Date().toISOString(),
    };
    writeLocal(STORAGE_KEYS.user, user);
    return user;
  }
}

export async function logoutUser() {
  try {
    await requestJson('/auth/logout', { method: 'POST' });
  } catch {
    // Ignore when offline
  }
  localStorage.removeItem(STORAGE_KEYS.user);
}

export async function fetchAdminOverview() {
  try {
    return await requestJson('/admin/overview');
  } catch {
    const bookings = readLocal(STORAGE_KEYS.bookings, []);
    const movies = readLocal(STORAGE_KEYS.customMovies, MOVIES);
    const theatres = readLocal(STORAGE_KEYS.customTheatres, THEATRES);
    const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalTickets = bookings.reduce((sum, b) => sum + (b.seats?.length || 0), 0);
    return {
      stats: {
        totalBookings: bookings.length,
        totalTickets,
        totalRevenue,
        activeMovies: movies.filter((m) => m.status === 'now_showing').length,
        totalTheatres: theatres.length,
      },
      bookings,
      movies,
      theatres,
    };
  }
}

export async function adminAddMovie(movie) {
  try {
    const data = await requestJson('/admin/movies', {
      method: 'POST',
      body: JSON.stringify(movie),
    });
    return data.movie;
  } catch {
    const current = readLocal(STORAGE_KEYS.customMovies, MOVIES);
    const created = {
      ...movie,
      id: movie.id || movie.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      posterGradient: 'linear-gradient(155deg, #3c1f29 0%, #21232b 60%, #141519 100%)',
      screenVisualTheme: {
        primary: '#C5A46D',
        secondary: '#702D3B',
        accent: '#F5F0E8',
        sceneLabel: 'FEATURE PRESENTATION',
      },
    };
    const next = [created, ...current];
    writeLocal(STORAGE_KEYS.customMovies, next);
    return created;
  }
}

export async function adminUpdateShowSeats({ movieId, theatreId, date, time, bookedSeats }) {
  try {
    return await requestJson('/admin/shows/seats', {
      method: 'PUT',
      body: JSON.stringify({ movieId, theatreId, date, time, bookedSeats }),
    });
  } catch {
    const key = `${movieId}__${theatreId}__${date}__${time}`;
    const overrides = readLocal(STORAGE_KEYS.showBookedOverrides, {});
    overrides[key] = bookedSeats;
    writeLocal(STORAGE_KEYS.showBookedOverrides, overrides);
    return { ok: true, bookedSeats };
  }
}

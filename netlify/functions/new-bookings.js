import { getStore } from '@netlify/blobs';

const STORE_NAME = 'new-bookings';
const BOOKINGS_KEY = 'bookings.json';
const MAX_BOOKINGS = 500;

// The customer cannot see this from the website source.
// You can also set BOOKING_ADMIN_CODE in Netlify environment variables.
// If no environment variable exists, the default code is 511.
const ADMIN_CODE = process.env.BOOKING_ADMIN_CODE || '511';

const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept'
};

function jsonResponse(status, data) {
  return new Response(JSON.stringify(data), { status, headers });
}

function textValue(value, maxLength = 1000) {
  return String(value ?? '').trim().slice(0, maxLength);
}

function formatAthensDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Athens',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(date).reduce((acc, part) => {
    acc[part.type] = part.value;
    return acc;
  }, {});

  return `${parts.day}-${parts.month}-${parts.year} ${parts.hour}:${parts.minute}`;
}

async function readBookings(store) {
  const bookings = await store.get(BOOKINGS_KEY, {
    type: 'json',
    consistency: 'strong'
  });

  if (!Array.isArray(bookings)) return [];

  return bookings.map((booking, index) => ({
    id: booking.id || `old-booking-${index}-${Date.now()}`,
    status: booking.status || 'Pending',
    statusAt: booking.statusAt || '',
    ...booking
  }));
}

async function writeBookings(store, bookings) {
  await store.setJSON(BOOKINGS_KEY, bookings.slice(0, MAX_BOOKINGS), {
    consistency: 'strong'
  });
}

function normalizeBooking(input) {
  const now = new Date();

  return {
    id: globalThis.crypto?.randomUUID?.() || `booking-${now.getTime()}-${Math.random().toString(16).slice(2)}`,
    createdAt: formatAthensDate(now),
    createdAtISO: now.toISOString(),
    customer: textValue(input.customer, 120) || 'Customer not provided',
    pickup: textValue(input.pickup, 250),
    returnPlace: textValue(input.returnPlace, 250),
    category: textValue(input.category, 250),
    total: textValue(input.total, 50) || '€0',
    status: 'Pending',
    statusAt: '',
    statusAtISO: '',
    message: textValue(input.message, 6000)
  };
}

function checkAdminCode(body) {
  return textValue(body.code, 100) === ADMIN_CODE;
}

async function getBody(request) {
  try {
    return await request.json();
  } catch (error) {
    return {};
  }
}

export default async function handler(request, context) {
  try {
    if (request.method === 'OPTIONS') {
      return new Response('', { status: 204, headers });
    }

    const store = getStore({
      name: STORE_NAME,
      consistency: 'strong'
    });

    if (request.method === 'GET') {
      const bookings = await readBookings(store);
      return jsonResponse(200, { ok: true, bookings });
    }

    if (request.method === 'POST') {
      const body = await getBody(request);
      const booking = normalizeBooking(body);

      if (!booking.pickup || !booking.returnPlace || !booking.category || !booking.message) {
        return jsonResponse(400, { ok: false, error: 'Missing required booking information.' });
      }

      const existingBookings = await readBookings(store);
      const bookings = [booking, ...existingBookings].slice(0, MAX_BOOKINGS);
      await writeBookings(store, bookings);

      return jsonResponse(201, { ok: true, booking, bookings });
    }

    if (request.method === 'PATCH') {
      const body = await getBody(request);

      if (!checkAdminCode(body)) {
        return jsonResponse(403, { ok: false, error: 'Wrong code. The booking status was not changed.' });
      }

      const bookingId = textValue(body.bookingId, 200);
      const requestedStatus = textValue(body.status, 30);
      const allowedStatuses = new Set(['Confirmed', 'Denied', 'Pending']);

      if (!bookingId || !allowedStatuses.has(requestedStatus)) {
        return jsonResponse(400, { ok: false, error: 'Invalid booking status request.' });
      }

      const bookings = await readBookings(store);
      const index = bookings.findIndex(booking => booking.id === bookingId);

      if (index === -1) {
        return jsonResponse(404, { ok: false, error: 'Booking not found.' });
      }

      const now = new Date();
      bookings[index] = {
        ...bookings[index],
        status: requestedStatus,
        statusAt: formatAthensDate(now),
        statusAtISO: now.toISOString()
      };

      await writeBookings(store, bookings);

      return jsonResponse(200, { ok: true, booking: bookings[index], bookings });
    }

    if (request.method === 'DELETE') {
      const body = await getBody(request);

      if (!checkAdminCode(body)) {
        return jsonResponse(403, { ok: false, error: 'Wrong code. The booking was not deleted.' });
      }

      const bookingId = textValue(body.bookingId, 200);
      const bookings = await readBookings(store);
      const filteredBookings = bookings.filter(booking => booking.id !== bookingId);

      if (filteredBookings.length === bookings.length) {
        return jsonResponse(404, { ok: false, error: 'Booking not found.' });
      }

      await writeBookings(store, filteredBookings);

      return jsonResponse(200, { ok: true, bookings: filteredBookings });
    }

    return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
  } catch (error) {
    console.error('new-bookings function error:', error);

    return jsonResponse(500, {
      ok: false,
      error: 'Server storage error. The function is deployed, but Netlify Blobs storage failed.',
      details: error?.message || String(error)
    });
  }
}

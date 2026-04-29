const form = document.getElementById('bookingForm');
const errorBox = document.getElementById('errorBox');
const successBox = document.getElementById('successBox');
const newBookingsList = document.getElementById('newBookingsList');
const bookingsApiUrl = '/.netlify/functions/new-bookings';
let currentBookings = [];

const els = {
  pickupLocationSelect: document.getElementById('pickupLocationSelect'),
  pickupLocationCustom: document.getElementById('pickupLocationCustom'),
  pickupLocation: document.getElementById('pickupLocation'),
  returnLocationSelect: document.getElementById('returnLocationSelect'),
  returnLocationCustom: document.getElementById('returnLocationCustom'),
  returnLocation: document.getElementById('returnLocation'),
  pickupDate: document.getElementById('pickupDate'),
  pickupTime: document.getElementById('pickupTime'),
  returnDate: document.getElementById('returnDate'),
  returnTime: document.getElementById('returnTime'),
  rentalDurationDetails: document.getElementById('rentalDurationDetails'),
  flightBoat: document.getElementById('flightBoat'),
  carCategory: document.getElementById('carCategory'),
  transmission: document.getElementById('transmission'),
  seats: document.getElementById('seats'),
  fuel: document.getElementById('fuel'),
  preferredCar: document.getElementById('preferredCar'),
  preferredPrice: document.getElementById('preferredPrice'),
  firstName: document.getElementById('firstName'),
  lastName: document.getElementById('lastName'),
  email: document.getElementById('email'),
  phone: document.getElementById('phone'),
  country: document.getElementById('country'),
  driverAge: document.getElementById('driverAge'),
  licenseYears: document.getElementById('licenseYears'),
  licenseCountry: document.getElementById('licenseCountry'),
  notes: document.getElementById('notes'),
  terms: document.getElementById('terms'),
  termsError: document.getElementById('termsError'),
  termsField: document.getElementById('termsField'),
  plusInsurance: document.getElementById('plusInsurance'),
  plusInsurancePrice: document.getElementById('plusInsurancePrice'),
  plusInsuranceNote: document.getElementById('plusInsuranceNote'),
  copyBtn: document.getElementById('copyBtn')
};

const summary = {
  pickup: document.getElementById('summaryPickup'),
  returnPlace: document.getElementById('summaryReturn'),
  duration: document.getElementById('summaryDuration'),
  category: document.getElementById('summaryCategory'),
  plusInsurance: document.getElementById('summaryPlusInsurance'),
  total: document.getElementById('summaryTotal')
};

let returnLocationEdited = false;
let returnDateEdited = false;

function money(value) {
  return `€${Math.round(Number(value) || 0)}`;
}

function getTodayISO() {
  const now = new Date();
  const localDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60000));
  return localDate.toISOString().slice(0, 10);
}

function updatePickupLocationValue() {
  if (els.pickupLocationSelect.value === 'custom') {
    els.pickupLocationCustom.style.display = 'block';
    els.pickupLocation.value = els.pickupLocationCustom.value.trim();
  } else {
    els.pickupLocationCustom.style.display = 'none';
    els.pickupLocationCustom.value = '';
    els.pickupLocation.value = els.pickupLocationSelect.value;
  }
}

function updateReturnLocationValue() {
  if (els.returnLocationSelect.value === 'custom') {
    els.returnLocationCustom.style.display = 'block';
    els.returnLocation.value = els.returnLocationCustom.value.trim();
  } else {
    els.returnLocationCustom.style.display = 'none';
    els.returnLocationCustom.value = '';
    els.returnLocation.value = els.returnLocationSelect.value;
  }
}

function setReturnLocationSameAsPickup() {
  const pickupValue = els.pickupLocation.value || 'Airport Preveza (PVK)';

  if (pickupValue === 'Airport Preveza (PVK)') {
    els.returnLocationSelect.value = 'Airport Preveza (PVK)';
    els.returnLocationCustom.style.display = 'none';
    els.returnLocationCustom.value = '';
    els.returnLocation.value = 'Airport Preveza (PVK)';
  } else {
    els.returnLocationSelect.value = 'custom';
    els.returnLocationCustom.style.display = 'block';
    els.returnLocationCustom.value = pickupValue;
    els.returnLocation.value = pickupValue;
  }
}

function setDefaultRentalDetails() {
  const today = getTodayISO();

  if (!els.pickupLocation.value) {
    els.pickupLocationSelect.value = 'Airport Preveza (PVK)';
    els.pickupLocationCustom.value = '';
    updatePickupLocationValue();
  }

  if (!returnLocationEdited) {
    setReturnLocationSameAsPickup();
  }

  if (!els.pickupDate.value) els.pickupDate.value = today;
  if (!els.returnDate.value) els.returnDate.value = els.pickupDate.value;
  if (!els.pickupTime.value) els.pickupTime.value = '10:00';
  if (!els.returnTime.value) els.returnTime.value = '10:00';
}

function syncReturnLocationWithPickup() {
  if (!returnLocationEdited) setReturnLocationSameAsPickup();
}

function syncReturnDateWithPickup() {
  if (!returnDateEdited) els.returnDate.value = els.pickupDate.value;
}

function getDateTime(dateValue, timeValue) {
  if (!dateValue || !timeValue) return null;
  return new Date(`${dateValue}T${timeValue}`);
}

function getRentalDurationParts() {
  const start = getDateTime(els.pickupDate.value, els.pickupTime.value || '00:00');
  const end = getDateTime(els.returnDate.value, els.returnTime.value || '00:00');

  if (!start || !end || end <= start) {
    return { days: 0, hours: 0, minutes: 0, valid: false };
  }

  let remaining = end - start;
  const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
  remaining -= days * 1000 * 60 * 60 * 24;
  const hours = Math.floor(remaining / (1000 * 60 * 60));
  remaining -= hours * 1000 * 60 * 60;
  const minutes = Math.floor(remaining / (1000 * 60));

  return { days, hours, minutes, valid: true };
}

function getRentalDurationText() {
  const duration = getRentalDurationParts();
  return `${duration.days} day${duration.days === 1 ? '' : 's'}, ${duration.hours} hour${duration.hours === 1 ? '' : 's'}, ${duration.minutes} minute${duration.minutes === 1 ? '' : 's'}`;
}

function updateRentalDurationDisplay() {
  const text = getRentalDurationText();
  if (els.rentalDurationDetails) els.rentalDurationDetails.value = text;
  if (summary.duration) summary.duration.textContent = text;
}

function getRentalDays() {
  const start = getDateTime(els.pickupDate.value, els.pickupTime.value || '00:00');
  const end = getDateTime(els.returnDate.value, els.returnTime.value || '00:00');
  if (!start || !end || end <= start) return 0;

  const milliseconds = end - start;
  const days = Math.ceil(milliseconds / (1000 * 60 * 60 * 24));
  return Math.max(days, 1);
}

function getPlusInsuranceInfo(category = els.carCategory.value, days = getRentalDays()) {
  const safeDays = Math.max(Number(days) || 0, 0);

  if (['B', 'C', 'C1', 'C2'].includes(category)) {
    return {
      rate: 10,
      originalExcess: 600,
      reducedExcess: 60,
      total: safeDays * 10,
      message: 'The Excess (CDW) is reduced from €600 to only €60.'
    };
  }

  if (category === 'D') {
    return {
      rate: 12,
      originalExcess: 800,
      reducedExcess: 80,
      total: safeDays * 12,
      message: 'The Excess (CDW) is reduced from €800 to only €80.'
    };
  }

  if (['D2', 'L'].includes(category)) {
    return {
      rate: 15,
      originalExcess: 1000,
      reducedExcess: 100,
      total: safeDays * 15,
      message: 'The Excess (CDW) is reduced from €1000 to only €100.'
    };
  }

  return {
    rate: 0,
    originalExcess: 0,
    reducedExcess: 0,
    total: 0,
    message: 'Select a car category to see the Excess (CDW) reduction.'
  };
}

function updatePlusInsuranceDisplay() {
  if (!els.plusInsurancePrice || !els.plusInsuranceNote) return;

  const days = getRentalDays();
  const info = getPlusInsuranceInfo(els.carCategory.value, days);

  if (!els.carCategory.value) {
    els.plusInsurancePrice.textContent = 'Select category';
    els.plusInsuranceNote.textContent = info.message;
    return;
  }

  els.plusInsurancePrice.textContent = `${days} day${days === 1 ? '' : 's'} × €${info.rate} = ${money(info.total)}`;
  els.plusInsuranceNote.textContent = info.message;
}

function getSelectedExtras() {
  const days = getRentalDays();

  return [...document.querySelectorAll('.extra:checked')].map(extra => {
    const price = Number(extra.dataset.price || 0);
    const type = extra.dataset.type;

    if (type === 'plus-insurance') {
      const info = getPlusInsuranceInfo(els.carCategory.value, days);
      return `Plus insurance: ${days} rental day${days === 1 ? '' : 's'} × €${info.rate} = ${money(info.total)}. ${info.message}`;
    }

    return type === 'day'
      ? `${extra.value} (${money(price)}/day)`
      : `${extra.value} (${money(price)} one-time)`;
  });
}

function getSelectedCarCategoryText() {
  const selectedOption = els.carCategory.options[els.carCategory.selectedIndex];
  return selectedOption && selectedOption.value ? selectedOption.textContent : '-';
}

function calculate() {
  const days = getRentalDays();
  const durationText = getRentalDurationText();
  updateRentalDurationDisplay();
  updatePlusInsuranceDisplay();

  const plusInfo = getPlusInsuranceInfo(els.carCategory.value, days);
  const plusInsuranceSelected = Boolean(els.plusInsurance && els.plusInsurance.checked);
  const plusInsuranceTotal = plusInsuranceSelected ? plusInfo.total : 0;
  const total = plusInsuranceTotal;

  summary.pickup.textContent = els.pickupLocation.value
    ? `${els.pickupLocation.value} — ${els.pickupDate.value || '-'} ${els.pickupTime.value || '-'}`
    : '-';

  summary.returnPlace.textContent = els.returnLocation.value
    ? `${els.returnLocation.value} — ${els.returnDate.value || '-'} ${els.returnTime.value || '-'}`
    : '-';

  summary.duration.textContent = durationText;
  summary.category.textContent = els.carCategory.value || '-';
  summary.plusInsurance.textContent = plusInsuranceSelected
    ? `${days} day${days === 1 ? '' : 's'} × €${plusInfo.rate} = ${money(plusInsuranceTotal)}`
    : 'Not selected';
  summary.total.textContent = money(total);

  return { days, durationText, plusInsuranceSelected, plusInsuranceTotal, total };
}

function validateBooking() {
  const errors = [];
  const requiredFields = [
    ['Pickup location', els.pickupLocation],
    ['Return location', els.returnLocation],
    ['Pickup date', els.pickupDate],
    ['Pickup time', els.pickupTime],
    ['Return date', els.returnDate],
    ['Return time', els.returnTime],
    ['Car category', els.carCategory]
  ];

  requiredFields.forEach(([name, field]) => {
    if (!field.value.trim()) errors.push(`${name} is required.`);
  });

  const start = getDateTime(els.pickupDate.value, els.pickupTime.value);
  const end = getDateTime(els.returnDate.value, els.returnTime.value);
  if (start && end && end <= start) {
    errors.push('Return date and time must be after pickup date and time.');
  }

  const age = Number(els.driverAge.value);
  if (els.driverAge.value && (age < 25 || age > 78)) {
    errors.push('Driver age must be between 25 and 78 years old.');
  }

  const licenseYears = Number(els.licenseYears.value);
  if (els.licenseYears.value && licenseYears < 2) {
    errors.push('Driving licence must be held for at least 2 years.');
  }

  if (els.email.value && !/^\S+@\S+\.\S+$/.test(els.email.value)) {
    errors.push('Please enter a valid email address.');
  }

  if (!els.terms.checked) {
    errors.push('Please accept the rental terms.');
  }

  return errors;
}

function buildBookingMessage() {
  const totals = calculate();
  const extras = getSelectedExtras();

  return [
    'NEW CAR BOOKING REQUEST',
    '',
    'RENTAL DETAILS',
    `Pickup: ${els.pickupLocation.value} - ${els.pickupDate.value} ${els.pickupTime.value}`,
    `Return: ${els.returnLocation.value} - ${els.returnDate.value} ${els.returnTime.value}`,
    `Rental charge days: ${totals.days}`,
    `Rental duration: ${totals.durationText}`,
    `Flight / Boat: ${els.flightBoat.value || '-'}`,
    '',
    'CAR DETAILS',
    `Category: ${getSelectedCarCategoryText()}`,
    `Preferred car: ${els.preferredCar.value || '-'}`,
    `Preferred price: ${els.preferredPrice.value ? money(Number(els.preferredPrice.value)) : '-'}`,
    `Transmission: ${els.transmission.value || '-'}`,
    `Seats: ${els.seats.value || '-'}`,
    `Fuel: ${els.fuel.value || '-'}`,
    '',
    'CUSTOMER DETAILS',
    `Name: ${`${els.firstName.value} ${els.lastName.value}`.trim() || '-'}`,
    `Email: ${els.email.value || '-'}`,
    `Phone: ${els.phone.value || '-'}`,
    `Country: ${els.country.value || '-'}`,
    `Driver age: ${els.driverAge.value || '-'}`,
    `Driving license years: ${els.licenseYears.value || '-'}`,
    `License country: ${els.licenseCountry.value || '-'}`,
    '',
    'EXTRAS',
    extras.length ? extras.join('\n') : 'No extras selected',
    '',
    'PRICE SUMMARY',
    'Car rental price: Not calculated in this form',
    `Plus insurance amount: ${money(totals.plusInsuranceTotal)}`,
    `Total shown: ${money(totals.total)}`,
    '',
    'NOTES',
    els.notes.value || '-',
    '',
    'Status: Waiting for availability confirmation.'
  ].join('\n');
}

function showTermsError(show) {
  if (!els.termsError) return;
  els.termsError.style.display = show ? 'block' : 'none';
}

function showErrors(errors) {
  const termsMessage = 'Please accept the rental terms.';
  const hasTermsError = errors.includes(termsMessage);
  const topErrors = errors.filter(error => error !== termsMessage);

  showTermsError(hasTermsError);

  if (!topErrors.length) {
    errorBox.style.display = 'none';
    errorBox.innerHTML = '';

    if (hasTermsError && els.termsField) {
      els.termsField.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return;
  }

  errorBox.style.display = 'block';
  errorBox.innerHTML = `<strong>Please fix:</strong><br>${topErrors.map(e => `• ${e}`).join('<br>')}`;
  window.scrollTo({ top: errorBox.offsetTop - 20, behavior: 'smooth' });
}

function showBookingMessage(message) {
  successBox.style.display = 'block';
  successBox.textContent = message;
}

function showTemporaryMessage(message) {
  showBookingMessage(message);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getStatusClass(status) {
  const normalized = String(status || 'Pending').toLowerCase();
  if (normalized === 'confirmed') return 'confirmed';
  if (normalized === 'denied') return 'denied';
  return 'pending';
}

function renderNewBookings(bookings = currentBookings) {
  currentBookings = Array.isArray(bookings) ? bookings : [];

  if (!currentBookings.length) {
    newBookingsList.innerHTML = '<div class="empty-bookings">No new bookings yet.</div>';
    return;
  }

  newBookingsList.innerHTML = currentBookings.map((booking, index) => {
    const status = booking.status || 'Pending';
    const statusClass = getStatusClass(status);
    const statusAt = booking.statusAt ? '<br>Status time: ' + escapeHtml(booking.statusAt) : '';
    const bookingId = booking.id || '';
    const displayNumber = currentBookings.length - index;

    return [
      '<article class="booking-item">',
      '  <div class="booking-head">',
      '    <div>',
      '      <div class="booking-title">Booking #' + displayNumber + ' — ' + escapeHtml(booking.customer || 'Customer not provided') + '</div>',
      '      <div class="booking-meta">',
      '        Input date/time: ' + escapeHtml(booking.createdAt || '-') + '<br>',
      '        Pickup: ' + escapeHtml(booking.pickup || '-') + '<br>',
      '        Return: ' + escapeHtml(booking.returnPlace || '-') + '<br>',
      '        Car: ' + escapeHtml(booking.category || '-') + '<br>',
      '        <span class="booking-status ' + statusClass + '">Status: ' + escapeHtml(status) + '</span>' + statusAt,
      '      </div>',
      '    </div>',
      '    <div class="booking-side">',
      '      <button type="button" class="delete-booking-btn" data-booking-delete="true" data-booking-id="' + escapeHtml(bookingId) + '">Delete booking</button>',
      '      <div class="booking-total">' + escapeHtml(booking.total || '€0') + '</div>',
      '    </div>',
      '  </div>',
      '  <div class="booking-actions">',
      '    <button type="button" class="deny-btn" data-booking-action="Denied" data-booking-id="' + escapeHtml(bookingId) + '">Deny</button>',
      '    <button type="button" class="confirm-btn" data-booking-action="Confirmed" data-booking-id="' + escapeHtml(bookingId) + '">Confirm</button>',
      '  </div>',
      '  <pre class="booking-message">' + escapeHtml(booking.message || '') + '</pre>',
      '</article>'
    ].join('');
  }).join('');
}

async function apiRequest(method = 'GET', body = null) {
  const options = {
    method,
    headers: { 'Accept': 'application/json' }
  };

  if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(bookingsApiUrl, options);
  let data = {};

  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }

  if (!response.ok || data.ok === false) {
    throw new Error(data.error || 'Booking request failed.');
  }

  return data;
}

async function refreshBookings() {
  try {
    const data = await apiRequest('GET');
    renderNewBookings(data.bookings || []);
  } catch (error) {
    newBookingsList.innerHTML = '<div class="empty-bookings">Could not load online bookings. Check Netlify Function deployment.</div>';
    console.error(error);
  }
}

async function addBookingToPanel(message) {
  const totals = calculate();
  const booking = {
    customer: `${els.firstName.value} ${els.lastName.value}`.trim() || 'Customer not provided',
    pickup: `${els.pickupLocation.value} - ${els.pickupDate.value} ${els.pickupTime.value}`,
    returnPlace: `${els.returnLocation.value} - ${els.returnDate.value} ${els.returnTime.value}`,
    category: getSelectedCarCategoryText(),
    total: money(totals.plusInsuranceTotal),
    message
  };

  const data = await apiRequest('POST', booking);
  renderNewBookings(data.bookings || []);
  return data;
}

async function handleSubmit(event) {
  event.preventDefault();
  const errors = validateBooking();
  showErrors(errors);
  if (errors.length) return;

  const message = buildBookingMessage();

  try {
    await addBookingToPanel(message);
    showBookingMessage(message);
  } catch (error) {
    showErrors([`Could not save booking request: ${error.message}`]);
  }
}

async function copyBookingDetails() {
  const errors = validateBooking();
  showErrors(errors);
  if (errors.length) return;

  const message = buildBookingMessage();
  await navigator.clipboard.writeText(message);
  showBookingMessage('Booking copied to clipboard (πρόχειρο). You can paste it wherever you like.\n\n' + message);
}

els.pickupLocationSelect.addEventListener('change', () => {
  updatePickupLocationValue();
  syncReturnLocationWithPickup();
  calculate();
});

els.pickupLocationCustom.addEventListener('input', () => {
  updatePickupLocationValue();
  syncReturnLocationWithPickup();
  calculate();
});

els.returnLocationSelect.addEventListener('change', () => {
  returnLocationEdited = true;
  updateReturnLocationValue();
  calculate();
});

els.returnLocationCustom.addEventListener('input', () => {
  returnLocationEdited = true;
  updateReturnLocationValue();
  calculate();
});

els.pickupDate.addEventListener('input', () => {
  syncReturnDateWithPickup();
  calculate();
});

els.pickupTime.addEventListener('input', calculate);

els.returnDate.addEventListener('input', () => {
  returnDateEdited = true;
  calculate();
});

els.returnTime.addEventListener('input', calculate);

if (els.terms) {
  els.terms.addEventListener('change', () => {
    if (els.terms.checked) showTermsError(false);
  });
}

form.addEventListener('input', calculate);
form.addEventListener('change', calculate);
form.addEventListener('submit', handleSubmit);
els.copyBtn.addEventListener('click', copyBookingDetails);

setDefaultRentalDetails();
calculate();
refreshBookings();

window.BookingApp = {
  apiRequest,
  refreshBookings,
  renderNewBookings,
  showTemporaryMessage,
  getCurrentBookings: () => currentBookings
};

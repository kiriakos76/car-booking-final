(function () {
  const list = document.getElementById('newBookingsList');

  if (!list) return;

  async function updateBookingStatus(bookingId, status, code) {
    const data = await window.BookingApp.apiRequest('PATCH', {
      bookingId,
      status,
      code
    });

    window.BookingApp.renderNewBookings(data.bookings || []);
  }

  async function deleteBooking(bookingId, code) {
    const data = await window.BookingApp.apiRequest('DELETE', {
      bookingId,
      code
    });

    window.BookingApp.renderNewBookings(data.bookings || []);
  }

  list.addEventListener('click', async (event) => {
    const deleteButton = event.target.closest('[data-booking-delete]');
    const actionButton = event.target.closest('[data-booking-action]');

    if (!deleteButton && !actionButton) return;

    const bookingId = (deleteButton || actionButton).dataset.bookingId;

    if (!bookingId) {
      window.alert('This booking has no online ID. Refresh the page and try again.');
      return;
    }

    const isDelete = Boolean(deleteButton);
    const code = window.prompt(isDelete ? 'Enter code to delete this booking:' : 'Enter code to Deny or Confirm this booking:');

    if (code === null) return;

    try {
      if (isDelete) {
        await deleteBooking(bookingId, code.trim());
        window.BookingApp.showTemporaryMessage('Booking deleted successfully.');
      } else {
        await updateBookingStatus(bookingId, actionButton.dataset.bookingAction, code.trim());
        window.BookingApp.showTemporaryMessage('Booking status updated successfully.');
      }
    } catch (error) {
      window.alert(error.message || 'Wrong code or server error.');
    }
  });
})();

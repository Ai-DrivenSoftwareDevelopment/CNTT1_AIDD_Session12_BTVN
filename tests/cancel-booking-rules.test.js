import assert from 'node:assert/strict';
import {test} from 'node:test';
import {startTestServer} from './support/app-server.js';

const expectedConflict = {
  status: 409,
  body: {error: 'Lịch đặt này đã được hủy trước đó'},
};

function cancelBooking(app, bookingId, scope) {
  return app.api(`/api/bookings/${bookingId}/cancel`, 'PATCH', {scope});
}

async function loadBookingStates(app, title) {
  return (await app.listBookings())
    .filter((booking) => booking.title === title)
    .sort((first, second) => first.date.localeCompare(second.date))
    .map(({id, status}) => ({id, status}));
}

test('từ chối hủy lần thứ hai trên cùng lịch đơn', async (context) => {
  const app = await startTestServer();
  context.after(app.stop);
  const title = 'Họp rà soát thiết kế';
  const created = await app.book({title, date: '2099-02-12'});
  assert.equal(created.status, 201);
  const [booking] = await loadBookingStates(app, title);

  const firstCancel = await cancelBooking(app, booking.id, 'single');
  assert.equal(firstCancel.status, 200);
  const response = await cancelBooking(app, booking.id, 'single');
  const bookings = await loadBookingStates(app, title);
  assert.deepEqual({response, bookings}, {
    response: expectedConflict,
    bookings: [{id: booking.id, status: 'cancelled'}],
  });
});

test('từ chối hủy chuỗi từ buổi đầu đã hủy và giữ nguyên hai buổi sau', async (context) => {
  const app = await startTestServer();
  context.after(app.stop);
  const title = 'Họp nhóm hằng tuần';
  const created = await app.book({title, date: '2099-02-12', repeatWeekly: true, weeks: 3});
  assert.equal(created.status, 201);
  const series = await loadBookingStates(app, title);
  assert.equal(series.length, 3);
  const [first, second, third] = series;

  const firstCancel = await cancelBooking(app, first.id, 'single');
  assert.equal(firstCancel.status, 200);
  const response = await cancelBooking(app, first.id, 'following');
  const bookings = await loadBookingStates(app, title);
  assert.deepEqual({response, bookings}, {
    response: expectedConflict,
    bookings: [
      {id: first.id, status: 'cancelled'},
      {id: second.id, status: 'booked'},
      {id: third.id, status: 'booked'},
    ],
  });
});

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

function twoDigits(value) {
  return String(value).padStart(2, '0');
}

function formatLocalDate(date, dayOffset = 0) {
  const localDate = new Date(date);
  localDate.setDate(localDate.getDate() + dayOffset);
  return `${localDate.getFullYear()}-${twoDigits(localDate.getMonth() + 1)}-${twoDigits(localDate.getDate())}`;
}

function getLocalClockSnapshot() {
  const now = new Date();
  return {
    yesterday: formatLocalDate(now, -1),
    today: formatLocalDate(now),
    tomorrow: formatLocalDate(now, 1),
    currentTime: `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}`,
  };
}

async function createSingleBooking(app, details) {
  const created = await app.book(details);
  assert.equal(created.status, 201);
  const booking = (await app.listBookings()).find((entry) => entry.title === details.title);
  assert.equal(booking.seriesId, null);
  assert.equal(booking.status, 'booked');
  return booking;
}

async function cancelAndReadBack(app, booking, scope) {
  const response = await cancelBooking(app, booking.id, scope);
  const bookings = await loadBookingStates(app, booking.title);
  return {response, bookings};
}

function expectedStartedConflict(booking) {
  return {
    response: {status: 409, body: {error: 'Không thể hủy lịch đã bắt đầu'}},
    bookings: [{id: booking.id, status: 'booked'}],
  };
}

test('từ chối hủy lịch đơn lúc 23:00 hôm qua với scope single', async (context) => {
  const app = await startTestServer();
  context.after(app.stop);
  const {yesterday} = getLocalClockSnapshot();
  const booking = await createSingleBooking(app, {
    title: 'Họp cuối ngày', date: yesterday, startTime: '23:00', endTime: '23:30',
  });
  assert.deepEqual(await cancelAndReadBack(app, booking, 'single'), expectedStartedConflict(booking));
});

test('từ chối hủy từ đúng phút bắt đầu hôm nay nhưng vẫn cho hủy và đặt lại lịch chưa bắt đầu', async (context) => {
  const app = await startTestServer();
  context.after(app.stop);
  const {today, tomorrow, currentTime} = getLocalClockSnapshot();
  const futureSlot = {
    title: 'Họp cuối ca', date: currentTime < '23:58' ? today : tomorrow,
    startTime: '23:58', endTime: '23:59',
  };
  const futureBooking = await createSingleBooking(app, futureSlot);
  const {response, bookings} = await cancelAndReadBack(app, futureBooking, 'single');
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'cancelled');
  assert.deepEqual(response.body.cancelledIds, [futureBooking.id]);
  assert.deepEqual(bookings, [{id: futureBooking.id, status: 'cancelled'}]);
  const replacement = await app.book({...futureSlot, title: 'Đặt lại cuối ca'});
  assert.equal(replacement.status, 201);

  const startedBookings = [await createSingleBooking(app, {
    title: 'Họp đầu ngày', date: today, startTime: '00:00', endTime: '00:30',
  })];
  if (currentTime <= '23:00') {
    // Dùng phòng khác để hai lịch không trùng nhau khi chạy trước 00:30.
    startedBookings.push(await createSingleBooking(app, {
      roomId: 2, title: 'Họp đúng phút hiện tại', date: today, startTime: currentTime, endTime: '23:30',
    }));
  }
  const results = await Promise.all(startedBookings.map((booking) => cancelAndReadBack(app, booking, 'single')));
  assert.deepEqual(results, startedBookings.map(expectedStartedConflict));
});

test('từ chối hủy lịch đã qua không thuộc chuỗi khi gửi scope following', async (context) => {
  const app = await startTestServer();
  context.after(app.stop);
  const {yesterday} = getLocalClockSnapshot();
  const booking = await createSingleBooking(app, {
    title: 'Họp riêng hôm qua', date: yesterday, startTime: '23:00', endTime: '23:30',
  });
  assert.deepEqual(await cancelAndReadBack(app, booking, 'following'), expectedStartedConflict(booking));
});

test('hủy following chỉ hủy hai buổi chưa bắt đầu trong chuỗi bốn tuần', async (context) => {
  const app = await startTestServer();
  context.after(app.stop);
  const now = new Date();
  const title = 'Giao ban đầu ngày';
  const created = await app.book({
    title, date: formatLocalDate(now, -7), startTime: '00:00', endTime: '00:30',
    repeatWeekly: true, weeks: 4,
  });
  assert.equal(created.status, 201);
  const [first, second, third, fourth] = await loadBookingStates(app, title);
  const response = await cancelBooking(app, first.id, 'following');
  const bookings = await loadBookingStates(app, title);
  assert.deepEqual({status: response.status, cancelledIds: response.body.cancelledIds, bookings}, {
    status: 200,
    cancelledIds: [third.id, fourth.id],
    bookings: [
      {id: first.id, status: 'booked'},
      {id: second.id, status: 'booked'},
      {id: third.id, status: 'cancelled'},
      {id: fourth.id, status: 'cancelled'},
    ],
  });
});

test('từ chối hủy following khi không còn buổi nào đang đặt và chưa bắt đầu', async (context) => {
  const app = await startTestServer();
  context.after(app.stop);
  const now = new Date();
  const lastWeek = formatLocalDate(now, -7);
  const nextWeek = formatLocalDate(now, 7);
  const pastTitle = 'Giao ban đã kết thúc';
  const pastSeries = await app.book({
    title: pastTitle, date: formatLocalDate(now, -14), repeatWeekly: true, weeks: 2,
    startTime: '00:00', endTime: '00:30',
  });
  assert.equal(pastSeries.status, 201);
  const [first, second] = await loadBookingStates(app, pastTitle);
  const allPast = await cancelAndReadBack(app, {id: first.id, title: pastTitle}, 'following');

  // Giữ chỗ hôm nay để chuỗi chỉ có hai buổi cách nhau 14 ngày.
  const slot = {roomId: 2, startTime: '00:00', endTime: '00:30'};
  await createSingleBooking(app, {...slot, title: 'Giữ chỗ hôm nay', date: formatLocalDate(now)});
  const mixedTitle = 'Giao ban cách tuần';
  const mixedSeries = await app.book({
    ...slot, title: mixedTitle, date: lastWeek, repeatWeekly: true, weeks: 3, skipConflicts: true,
  });
  assert.equal(mixedSeries.status, 201);
  assert.deepEqual(mixedSeries.body.dates, [lastWeek, nextWeek]);
  const [past, future] = await loadBookingStates(app, mixedTitle);
  const singleCancel = await cancelBooking(app, future.id, 'single');
  assert.equal(singleCancel.status, 200);
  const futureCancelled = await cancelAndReadBack(app, {id: past.id, title: mixedTitle}, 'following');

  const conflict = {status: 409, body: {error: 'Không thể hủy lịch đã bắt đầu'}};
  assert.deepEqual({allPast, futureCancelled}, {
    allPast: {
      response: conflict,
      bookings: [{id: first.id, status: 'booked'}, {id: second.id, status: 'booked'}],
    },
    futureCancelled: {
      response: conflict,
      bookings: [{id: past.id, status: 'booked'}, {id: future.id, status: 'cancelled'}],
    },
  });
});

import { CreateBookingSchema } from './booking.schema.js';

describe('CreateBookingSchema', () => {
  const booking = {
    room: 'R301',
    bookingCode: 'BK-00011',
    bookedBy: 'ผู้จอง',
    date: '2026-12-13',
    startHour: 19,
    hours: 1,
  };

  it('requires a booking code and rejects bookings ending after 20:00', () => {
    expect(CreateBookingSchema.safeParse(booking).success).toBe(true);
    expect(
      CreateBookingSchema.safeParse({
        ...booking,
        bookingCode: undefined,
      }).success,
    ).toBe(false);
    expect(
      CreateBookingSchema.safeParse({
        ...booking,
        startHour: 20,
      }).success,
    ).toBe(false);
  });
});

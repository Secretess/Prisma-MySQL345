export class UpdateBookingDto {
  room?: 'R301' | 'R302' | 'R401' | 'R402';
  bookingCode?: string;
  bookedBy?: string;
  date?: string;
  startHour?: number;
  hours?: number;
}

// Booking module types will be defined here
export interface BookingData {
  id: string;
  userId: string;
  showtimeId: string;
  seatIds: string[];
  totalAmount: number;
  status: string;
}

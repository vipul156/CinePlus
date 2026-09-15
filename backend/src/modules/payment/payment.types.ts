// Payment module types will be defined here
export interface PaymentData {
  id: string;
  bookingId: string;
  amount: number;
  status: string;
  provider: string;
}

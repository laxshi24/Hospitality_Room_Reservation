export type Role = "RECEPTION" | "MANAGER";

export interface User {
  id: number;
  username: string;
  role: Role;
}

export interface RoomType {
  id: number;
  name: string;
}

// Money arrives as text such as "100.00", so no digits are lost.
export interface Room {
  id: number;
  roomNumber: string;
  roomTypeId: number;
  roomType: string;
  capacity: number;
  nightlyRate: string;
  isActive: boolean;
}

export interface AvailableRoom extends Room {
  nights: number;
  total: string;
}

export interface Guest {
  id: number;
  name: string;
  email: string;
  phone: string;
}

export type Status = "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED";

export interface Reservation {
  id: number;
  reference: string;
  status: Status;
  arrival: string;
  departure: string;
  nights: number;
  nightlyRate: string;
  total: string;
  roomNumber: string;
  guestName: string;
}

export interface ReservationDetail extends Reservation {
  events: { from: Status | null; to: Status; actor: string; at: string }[];
}

export interface Occupancy {
  date: string;
  occupied: number;
  booked: number;
  free: number;
  rooms: {
    roomNumber: string;
    status: Status;
    reference: string;
    guestName: string;
    arrival: string;
    departure: string;
  }[];
}

export interface GuestHistory {
  guest: Guest;
  reservations: Reservation[];
}

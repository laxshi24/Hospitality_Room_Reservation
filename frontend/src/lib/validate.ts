// Checks a form before it is sent, so the message shows next to the field.
// The backend has the same rules and always checks again.

export type Errors<T> = Partial<Record<keyof T, string>>;

const NAME = /^(?=.{2,100}$)[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?(?=(?:\D*\d){7,15}\D*$)[\d ()-]+$/;
const ROOM_NUMBER = /^[0-9]{1,5}$/;
const ROOM_TYPE = /^(?=.{2,50}$)[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} '&-]*$/u;
const MONEY = /^\d+(\.\d{1,2})?$/;

export function checkGuest(form: { name: string; email: string; phone: string }) {
  const errors: Errors<typeof form> = {};
  if (!NAME.test(form.name.trim()))
    errors.name = "Enter 2 to 100 letters, without numbers or symbols";
  if (!EMAIL.test(form.email.trim()))
    errors.email = "Enter an email like name@example.com";
  if (!PHONE.test(form.phone.trim()))
    errors.phone = "Enter 7 to 15 digits, such as +94 77 123 4567";
  return errors;
}

export function checkRoom(form: {
  roomNumber: string;
  roomTypeId: string;
  capacity: string;
  nightlyRate: string;
}) {
  const errors: Errors<typeof form> = {};
  const capacity = Number(form.capacity);
  const rate = Number(form.nightlyRate);
  if (!ROOM_NUMBER.test(form.roomNumber.trim()))
    errors.roomNumber = "Enter 1 to 5 digits, without letters";
  if (!form.roomTypeId) errors.roomTypeId = "Choose a room type";
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20)
    errors.capacity = "Enter a whole number from 1 to 20";
  if (!MONEY.test(form.nightlyRate) || rate < 0.01 || rate > 1_000_000)
    errors.nightlyRate = "Enter an amount from 0.01 to 1000000";
  return errors;
}

export function checkRoomType(form: { name: string }) {
  const errors: Errors<typeof form> = {};
  if (!ROOM_TYPE.test(form.name.trim()))
    errors.name = "Enter 2 to 50 letters or numbers";
  return errors;
}

export function checkDates(form: { arrival: string; departure: string }) {
  const errors: Errors<typeof form> = {};
  if (!form.arrival) errors.arrival = "Choose the arrival date";
  if (!form.departure) errors.departure = "Choose the departure date";
  else if (form.arrival && form.departure <= form.arrival)
    errors.departure = "Departure must be after arrival";
  return errors;
}

export function checkLogin(form: { username: string; password: string }) {
  const errors: Errors<typeof form> = {};
  if (!form.username.trim()) errors.username = "Enter your username";
  if (!form.password) errors.password = "Enter your password";
  return errors;
}

export function hasErrors(errors: object) {
  return Object.keys(errors).length > 0;
}

# Testing

Run all automated tests from the `backend` folder, with the database running:

```bat
npm test
```

There are 50 tests. They call the real API and a real PostgreSQL database. Tests for rejected bookings and status changes also compare all saved bookings and events before and after.

## Acceptance results

Automated tests last run on: 27 December 2026. Result: 50 of 50 passed.

Each test starts from the seed data.

| ID | Precondition | Action | Expected | Actual | Result |
|---|---|---|---|---|---|
| AC1 | Room 302 is free | Two sessions book it for the same dates at the same moment, five times | One 201 and one 409 each time. One new booking and one new event | One 201 and one 409 in all five rounds. One new booking and one new event each time | Pass |
| AC2a | Room 101 is booked 10 to 12 January | Book 12 to 14 January | 201, 2 nights, total 200.00 | 201, 2 nights, total 200.00 | Pass |
| AC2b | Same | Book 11 to 13 January | 409, nothing saved | 409, nothing saved | Pass |
| AC2c | Same | Book 12 to 12 January | 400, nothing saved | 400, nothing saved | Pass |
| AC3a | Room 101 is booked 10 to 12 January | Manager cancels, then reception books the same dates | 200, then 201 | 200, then 201 | Pass |
| AC3b | A booking is checked in | Manager sends CANCELLED to the API | 409, status and history unchanged | 409, status and history unchanged | Pass |
| AC4a | Seed data | Manager reads occupancy for four dates | Same numbers as the manual count below | Same numbers on all four dates | Pass |
| AC4b | Room 101 rate is changed to 500 | Read the old booking | Rate 100.00 and total 200.00 | Rate 100.00 and total 200.00 | Pass |
| SEC1 | Logged in as the wrong role | Call the API to cancel, check in and book | 403, nothing saved | 403, nothing saved | Pass |

## Manual checks

The screens have no automated tests. Run `npm run db:seed` first, then use three browser tabs: two as reception and one as manager.

| ID | Action | Expected | Actual | Result |
|---|---|---|---|---|
| M1 | Both reception tabs choose room 101 for 12 to 14 January. Confirm in the first, then in the second | First is confirmed. Second shows "already booked" | First was confirmed. Second showed "This room is already booked for these dates" | Pass |
| M2 | Open Bookings as manager. Check in BK-100008 as reception. Then cancel it in the manager tab without refreshing | "Cannot change a CHECKED_IN booking to CANCELLED" | "Cannot change a CHECKED_IN booking to CANCELLED. It must be CONFIRMED." | Pass |
| M3 | Search for free rooms from 12 to 12 January | "Departure must be after arrival" | "Departure must be after arrival" | Pass |
| M4 | Open `/reports` as reception | "Your role cannot open this page." | "Your role cannot open this page." | Pass |

## Requirement-to-test mapping

| Requirement | Test file in `backend/test` | Tests |
|---|---|---|
| 2.1 Room, room type and guest setup | `rooms-guests.e2e-spec.ts` | room setup, guests |
| 2.1 Free rooms by date and type, wrong dates | `rooms-guests.e2e-spec.ts` | availability |
| 2.2 Booking, price copy, one winner | `reservations.e2e-spec.ts` | booking |
| 2.3 Status order, history, cancel | `reservations.e2e-spec.ts` | status changes |
| 2.4 Booking list, occupancy, guest history | `reports.e2e-spec.ts` | all |
| Login and roles | `auth.e2e-spec.ts`, and the role tests in the other files | all |
| Screens | None | Manual checks above |

## Occupancy reconciliation

The date is 10 January 2027. The seed data in `backend/db/seed.js` was counted by hand. A booking counts when arrival is on or before the 10th, departure is after the 10th, and it is not cancelled.

| Room | Stay | Status | Counts? |
|---|---|---|---|
| 101 | 10 to 12 January | Confirmed | Booked |
| 102 | 8 to 10 January | Confirmed | No, departs on the 10th |
| 102 | 10 to 13 January | Confirmed | Booked |
| 103 | 11 to 14 January | Confirmed | No, arrives on the 11th |
| 201 | 26 December to 15 January | Checked in | Occupied |
| 202 | 25 December to 11 January | Checked in | Occupied |
| 203 | 9 to 12 January | Cancelled | No |
| 203 | 9 to 11 January | Confirmed | Booked |
| 301 | 10 to 11 January | Cancelled | No |

| | Occupied | Booked | Free | Active rooms |
|---|---|---|---|---|
| Manual count | 2 | 3 | 3 | 8 |
| `GET /occupancy?date=2027-01-10` | 2 | 3 | 3 | 8 |

Room 303 is inactive, so it is not counted. The tests also check 2 December, 11 January and 16 January.

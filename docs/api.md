# API

The API runs on `http://localhost:4000`. The frontend calls the same paths through `/api`.

Every request except login needs this header:

```
Authorization: Bearer <token>
```

Dates are `YYYY-MM-DD`. Money is text with two decimals, such as `"100.00"`.

## Errors

Every error has the same shape:

```json
{ "message": "This room is already booked for these dates", "error": "Conflict", "statusCode": 409 }
```

| Code | Meaning |
|---|---|
| 400 | The input is wrong. `message` is often a list, with one message for each wrong field |
| 401 | Not logged in |
| 403 | The role is not allowed to do this |
| 404 | The record does not exist |
| 409 | The request is valid, but the current data does not allow it |

## Login

### POST /auth/login

```json
{ "username": "reception", "password": "reception123" }
```

Response 200. The token works for 8 hours:

```json
{ "token": "eyJhbGciOi...", "user": { "id": 1, "username": "reception", "role": "RECEPTION" } }
```

### GET /auth/me

Returns the logged-in user.

## Rooms

### GET /rooms/availability?arrival=&departure=&roomTypeId=

Both roles. `roomTypeId` is optional.

`GET /rooms/availability?arrival=2027-01-12&departure=2027-01-14&roomTypeId=1`

```json
[
  {
    "id": 1, "roomNumber": "101", "roomTypeId": 1, "roomType": "Single",
    "capacity": 1, "nightlyRate": "100.00", "isActive": true,
    "nights": 2, "total": "200.00"
  }
]
```

Zero nights, reversed dates and dates that do not exist return 400.

### GET /rooms, POST /rooms, PUT /rooms/{id}

Both roles can read. Only the manager can add or change. Body for POST and PUT:

```json
{ "roomNumber": "304", "roomTypeId": 3, "capacity": 4, "nightlyRate": 320, "isActive": true }
```

`roomNumber` is 1 to 5 digits. `capacity` is 1 to 20. `nightlyRate` is 0.01 to 1000000, with at most two decimals. A room number that already exists returns 409.

### DELETE /rooms/{id}

Manager only. Response 200: `{ "id": 10 }`

A room with bookings, including old or cancelled ones, is not deleted. The response is 409:

```json
{
  "message": "This room has bookings, so it cannot be deleted. Make it inactive instead.",
  "error": "Conflict", "statusCode": 409
}
```

### GET /room-types, POST /room-types, PUT /room-types/{id}

Both roles can read. Only the manager can add or change. Body: `{ "name": "Family" }`

`name` is 2 to 50 letters or numbers. A name that already exists returns 409.

### DELETE /room-types/{id}

Manager only. Response 200: `{ "id": 4 }`

A type that rooms use is not deleted. The response is 409 "Some rooms use this type, so it cannot be deleted."

## Guests

### GET /guests, POST /guests, PUT /guests/{id}

Both roles can read. Only reception can add or change. Body for POST and PUT:

```json
{ "name": "Gita Demo", "email": "gita@example.com", "phone": "555-0107" }
```

`name` is 2 to 100 letters, without numbers. `phone` is 7 to 15 digits, and can contain `+`, spaces, hyphens and brackets. Wrong input returns 400:

```json
{
  "message": ["Name must be 2 to 100 letters, without numbers or symbols"],
  "error": "Bad Request", "statusCode": 400
}
```

## Reservations

### POST /reservations

Reception only. The price comes from the database. A price in the request is rejected with 400.

```json
{ "roomId": 1, "guestId": 2, "arrival": "2027-01-12", "departure": "2027-01-14" }
```

Response 201:

```json
{
  "id": 17, "reference": "BK-100017", "status": "CONFIRMED",
  "arrival": "2027-01-12", "departure": "2027-01-14",
  "nights": 2, "nightlyRate": "100.00", "total": "200.00",
  "roomId": 1, "roomNumber": "101", "guestId": 2, "guestName": "Bala Demo",
  "events": [
    { "from": null, "to": "CONFIRMED", "actor": "reception", "at": "2026-12-27T16:11:02.057Z" }
  ]
}
```

If the dates overlap another booking, the response is 409 "This room is already booked for these dates".

### POST /reservations/{id}/transition

| `status` | Allowed from | Role |
|---|---|---|
| `CHECKED_IN` | `CONFIRMED` | Reception |
| `CHECKED_OUT` | `CHECKED_IN` | Reception |
| `CANCELLED` | `CONFIRMED` | Manager |

```json
{ "status": "CANCELLED" }
```

Response 200 is the reservation with its history. A change that is not allowed returns 409:

```json
{
  "message": "Cannot change a CHECKED_IN booking to CANCELLED. It must be CONFIRMED.",
  "error": "Conflict", "statusCode": 409
}
```

### GET /reservations?from=&to=&status=

Both roles. All filters are optional. Returns bookings with at least one night from `from` to `to`, both included.

`GET /reservations?from=2027-01-14&to=2027-01-14&status=CONFIRMED`

```json
[
  {
    "id": 9, "reference": "BK-100009", "status": "CONFIRMED",
    "arrival": "2027-01-14", "departure": "2027-01-16",
    "nights": 2, "nightlyRate": "100.00", "total": "200.00",
    "roomId": 1, "roomNumber": "101", "guestId": 2, "guestName": "Bala Demo"
  }
]
```

### GET /reservations/{id}

Both roles. Returns one reservation with its history, in the same shape as the POST response.

## Reports

### GET /occupancy?date=

Manager only. `GET /occupancy?date=2026-12-02`

```json
{
  "date": "2026-12-02", "occupied": 1, "booked": 0, "free": 7,
  "rooms": [
    {
      "roomNumber": "101", "isActive": true, "status": "CHECKED_OUT",
      "reference": "BK-100001", "arrival": "2026-12-01", "departure": "2026-12-04",
      "guestName": "Esther Demo"
    }
  ]
}
```

### GET /guests/{id}/reservations

Manager only. Returns `{ "guest": { ... }, "reservations": [ ... ] }`, with the reservations in the same shape as the booking list.

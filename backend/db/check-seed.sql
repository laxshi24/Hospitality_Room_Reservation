\echo '1. Rooms and bookings'
SELECT (SELECT count(*) FROM rooms) AS rooms,
       (SELECT count(*) FROM reservations) AS bookings;

\echo '2. Bookings by status'
SELECT status, count(*) FROM reservations GROUP BY status ORDER BY status;

\echo '3. Rooms in use on 10 January 2027'
SELECT r.room_number, res.reference, res.arrival, res.departure, res.status
FROM reservations res
JOIN rooms r ON r.id = res.room_id
WHERE res.arrival <= '2027-01-10'
  AND res.departure > '2027-01-10'
  AND res.status IN ('CONFIRMED', 'CHECKED_IN')
ORDER BY r.room_number;

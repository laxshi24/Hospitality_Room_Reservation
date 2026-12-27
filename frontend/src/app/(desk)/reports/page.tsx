"use client";

import { useState } from "react";
import { Field, Input, Message, Panel, Select, StatusLabel, Table } from "@/components/ui";
import type { Guest, GuestHistory, Occupancy } from "@/lib/types";
import { useData } from "@/lib/use-data";

// Today on this computer's calendar, as YYYY-MM-DD.
function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function ReportsPage() {
  const [date, setDate] = useState(today);
  const [guestId, setGuestId] = useState("");
  const guests = useData<Guest[]>("/guests");

  return (
    <>
      <h1 className="text-2xl font-semibold">Reports</h1>

      <Panel title="Occupancy">
        <div className="mb-5 max-w-52">
          <Field label="Night of">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>
        {date ? (
          <OccupancyReport date={date} />
        ) : (
          <p className="text-sm text-muted">Choose a date to see the rooms in use.</p>
        )}
      </Panel>

      <Panel title="Guest history">
        <div className="mb-5 max-w-sm">
          <Field label="Guest">
            <Select value={guestId} onChange={(e) => setGuestId(e.target.value)}>
              <option value="">Choose a guest</option>
              {guests.data?.map((guest) => (
                <option key={guest.id} value={guest.id}>
                  {guest.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Message error={guests.error} />
        {guestId && <GuestReport guestId={guestId} />}
      </Panel>
    </>
  );
}

function OccupancyReport({ date }: { date: string }) {
  const { data, error } = useData<Occupancy>(`/occupancy?date=${date}`);
  if (error) return <Message error={error} />;
  if (!data) return null;

  const counts = [
    ["Occupied", data.occupied],
    ["Booked, not arrived", data.booked],
    ["Free", data.free],
  ] as const;

  return (
    <>
      <dl className="mb-5 flex flex-wrap gap-x-12 gap-y-4">
        {counts.map(([label, count]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-3xl font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      {data.rooms.length > 0 && (
        <Table head={["Room", "Guest", "Reference", "Arrival", "Departure", "Status"]}>
          {data.rooms.map((room) => (
            <tr key={room.reference}>
              <td className="font-semibold">{room.roomNumber}</td>
              <td>{room.guestName}</td>
              <td className="font-mono">{room.reference}</td>
              <td>{room.arrival}</td>
              <td>{room.departure}</td>
              <td>
                <StatusLabel status={room.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <p className="mt-4 text-sm text-muted">
        The departure day is not counted. Cancelled bookings are not counted.
      </p>
    </>
  );
}

function GuestReport({ guestId }: { guestId: string }) {
  const { data, error } = useData<GuestHistory>(`/guests/${guestId}/reservations`);
  if (error) return <Message error={error} />;
  if (!data) return null;
  if (data.reservations.length === 0) {
    return <p className="text-sm text-muted">{data.guest.name} has no bookings yet.</p>;
  }

  return (
    <Table head={["Reference", "Room", "Arrival", "Departure", "Nights", "Total", "Status"]}>
      {data.reservations.map((row) => (
        <tr key={row.id}>
          <td className="font-mono">{row.reference}</td>
          <td className="font-semibold">{row.roomNumber}</td>
          <td>{row.arrival}</td>
          <td>{row.departure}</td>
          <td>{row.nights}</td>
          <td>{row.total}</td>
          <td>
            <StatusLabel status={row.status} />
          </td>
        </tr>
      ))}
    </Table>
  );
}

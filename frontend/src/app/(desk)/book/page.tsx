"use client";

import { useState } from "react";
import { Button, Field, Input, Message, Panel, Select, Table } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import type { AvailableRoom, Guest, ReservationDetail, RoomType } from "@/lib/types";
import { useData } from "@/lib/use-data";
import { checkDates, hasErrors } from "@/lib/validate";

interface Search {
  arrival: string;
  departure: string;
  roomTypeId: string;
}

export default function BookPage() {
  const types = useData<RoomType[]>("/room-types");
  const guests = useData<Guest[]>("/guests");

  const [form, setForm] = useState<Search>({
    arrival: "",
    departure: "",
    roomTypeId: "",
  });
  // The dates the room list was made for. Booking uses these, not the form.
  const [searched, setSearched] = useState<Search>();
  const [rooms, setRooms] = useState<AvailableRoom[]>([]);
  const [room, setRoom] = useState<AvailableRoom>();
  const [guestId, setGuestId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? checkDates(form) : {};

  async function loadRooms(search: Search) {
    setRoom(undefined);
    setSearched(undefined);
    const query = new URLSearchParams({
      arrival: search.arrival,
      departure: search.departure,
    });
    if (search.roomTypeId) query.set("roomTypeId", search.roomTypeId);
    setRooms(await api<AvailableRoom[]>(`/rooms/availability?${query}`));
    setSearched(search);
  }

  async function findRooms(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitted(true);
    if (hasErrors(checkDates(form))) {
      setRoom(undefined);
      setSearched(undefined);
      return;
    }
    try {
      await loadRooms(form);
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function confirm() {
    if (!room || !searched) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const made = await api<ReservationDetail>("/reservations", "POST", {
        roomId: room.id,
        guestId: Number(guestId),
        arrival: searched.arrival,
        departure: searched.departure,
      });
      setSuccess(
        `Booking ${made.reference} confirmed: room ${made.roomNumber}, nights ${made.nights}, total ${made.total}.`,
      );
    } catch (e) {
      setError(errorText(e));
    }
    // The free rooms may have changed, so load them again in both cases.
    await loadRooms(searched).catch(() => undefined);
    setBusy(false);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">New booking</h1>

      <Panel title="Dates">
        <form
          noValidate
          onSubmit={findRooms}
          className="grid items-start gap-4 sm:grid-cols-4">
          <Field label="Arrival" error={errors.arrival}>
            <Input
              type="date"
              aria-invalid={!!errors.arrival}
              value={form.arrival}
              onChange={(e) => setForm({ ...form, arrival: e.target.value })}
            />
          </Field>
          <Field label="Departure" error={errors.departure}>
            <Input
              type="date"
              aria-invalid={!!errors.departure}
              value={form.departure}
              onChange={(e) => setForm({ ...form, departure: e.target.value })}
            />
          </Field>
          <Field label="Room type">
            <Select
              value={form.roomTypeId}
              onChange={(e) => setForm({ ...form, roomTypeId: e.target.value })}
            >
              <option value="">All types</option>
              {types.data?.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid sm:pt-[26px]">
            <Button type="submit">Find free rooms</Button>
          </div>
        </form>
      </Panel>

      <Message error={error || types.error || guests.error} success={success} />

      {searched && (
        <Panel title={`Free rooms, ${searched.arrival} to ${searched.departure}`}>
          {rooms.length === 0 ? (
            <p className="text-sm text-muted">
              No rooms are free for these dates. Try other dates or another room type.
            </p>
          ) : (
            <Table head={["Room", "Type", "Sleeps", "Nights", "Rate", "Total", ""]}>
              {rooms.map((r) => (
                <tr key={r.id} className={r.id === room?.id ? "bg-emerald-50" : ""}>
                  <td className="font-semibold">{r.roomNumber}</td>
                  <td>{r.roomType}</td>
                  <td>{r.capacity}</td>
                  <td>{r.nights}</td>
                  <td>{r.nightlyRate}</td>
                  <td>{r.total}</td>
                  <td className="text-right">
                    <Button
                      look="secondary"
                      aria-label={`Choose room ${r.roomNumber}`}
                      onClick={() => setRoom(r)}
                    >
                      Choose
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
      )}

      {room && (
        <Panel title={`Confirm room ${room.roomNumber}`}>
          <p className="mb-4 text-sm">
            Nights {room.nights} × rate {room.nightlyRate} ={" "}
            <strong className="text-base">{room.total}</strong>
          </p>
          <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto]">
            <Field label="Guest">
              <Select value={guestId} onChange={(e) => setGuestId(e.target.value)}>
                <option value="">Choose a guest</option>
                {guests.data?.map((guest) => (
                  <option key={guest.id} value={guest.id}>
                    {guest.name} ({guest.email})
                  </option>
                ))}
              </Select>
            </Field>
            <Button disabled={!guestId || busy} onClick={confirm}>
              Confirm booking
            </Button>
          </div>
          <p className="mt-3 text-sm text-muted">New guest? Add them in Setup first.</p>
        </Panel>
      )}
    </>
  );
}

"use client";

import { useState } from "react";
import { Button, Field, Input, Message, Panel, Select, Table } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useUser } from "@/lib/session";
import type { Guest, Room, RoomType } from "@/lib/types";
import { useData } from "@/lib/use-data";
import { checkGuest, checkRoom, checkRoomType, hasErrors } from "@/lib/validate";

// Manager looks after rooms, reception looks after guests.
export default function SetupPage() {
  const user = useUser();
  return (
    <>
      <h1 className="text-2xl font-semibold">Setup</h1>
      {user?.role === "MANAGER" ? <RoomSetup /> : <GuestSetup />}
    </>
  );
}

// Saves or deletes a record and keeps the message to show. id 0 means "add a new one".
function useSave(onSaved: () => void) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function save(path: string, id: number, body: object) {
    setError("");
    setSuccess("");
    try {
      if (id) await api(`${path}/${id}`, "PUT", body);
      else await api(path, "POST", body);
      setSuccess("Saved.");
      onSaved();
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function remove(path: string, id: number) {
    setError("");
    setSuccess("");
    try {
      await api(`${path}/${id}`, "DELETE");
      setSuccess("Deleted.");
      onSaved();
    } catch (e) {
      setError(errorText(e));
    }
  }
  return { save, remove, error, success };
}

const emptyGuest = { id: 0, name: "", email: "", phone: "" };

function GuestSetup() {
  const guests = useData<Guest[]>("/guests");
  const [form, setForm] = useState(emptyGuest);
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? checkGuest(form) : {};

  // Fills the form with this guest, and hides old messages.
  function start(guest: Guest) {
    setForm(guest);
    setSubmitted(false);
  }

  const { save, error, success } = useSave(() => {
    start(emptyGuest);
    guests.reload();
  });

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(checkGuest(form))) return;
    const { id, name, email, phone } = form;
    save("/guests", id, { name, email, phone });
  }

  return (
    <>
      <Message error={error || guests.error} success={success} />
      <Panel title={form.id ? "Change guest" : "Add guest"}>
        <form
          noValidate
          onSubmit={submit}
          className="grid items-start gap-4 sm:grid-cols-4"
        >
          <Field label="Name" error={errors.name}>
            <Input
              aria-invalid={!!errors.name}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Email" error={errors.email}>
            <Input
              type="email"
              aria-invalid={!!errors.email}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field label="Phone" error={errors.phone}>
            <Input
              aria-invalid={!!errors.phone}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>
          <FormButtons editing={form.id > 0} onStop={() => start(emptyGuest)} />
        </form>
      </Panel>
      <Panel title="Guests">
        <Table head={["Name", "Email", "Phone", ""]}>
          {guests.data?.map((guest) => (
            <tr key={guest.id}>
              <td className="font-semibold">{guest.name}</td>
              <td>{guest.email}</td>
              <td>{guest.phone}</td>
              <td className="text-right">
                <Button
                  look="secondary"
                  aria-label={`Change ${guest.name}`}
                  onClick={() => start(guest)}
                >
                  Change
                </Button>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

const emptyRoom = {
  id: 0,
  roomNumber: "",
  roomTypeId: "",
  capacity: "",
  nightlyRate: "",
  isActive: true,
};
const emptyType = { id: 0, name: "" };

// Asks once more before deleting, because it cannot be undone.
function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button
        look="secondary"
        aria-label={`Delete ${name}`}
        onClick={() => setAsking(true)}
      >
        Delete
      </Button>
    );
  }
  return (
    <>
      <Button
        look="danger"
        onClick={() => {
          setAsking(false);
          onDelete();
        }}
      >
        Yes, delete {name}
      </Button>
      <Button look="secondary" onClick={() => setAsking(false)}>
        Keep
      </Button>
    </>
  );
}

function RoomSetup() {
  const rooms = useData<Room[]>("/rooms");
  const types = useData<RoomType[]>("/room-types");
  const [form, setForm] = useState(emptyRoom);
  const [typeForm, setTypeForm] = useState(emptyType);
  const [submitted, setSubmitted] = useState(false);
  const [typeSubmitted, setTypeSubmitted] = useState(false);
  const errors = submitted ? checkRoom(form) : {};
  const typeErrors = typeSubmitted ? checkRoomType(typeForm) : {};

  // These fill a form with one record, and hide old messages.
  function startRoom(room: typeof emptyRoom) {
    setForm(room);
    setSubmitted(false);
  }
  function startType(type: RoomType) {
    setTypeForm(type);
    setTypeSubmitted(false);
  }

  const { save, remove, error, success } = useSave(() => {
    startRoom(emptyRoom);
    startType(emptyType);
    rooms.reload();
    types.reload();
  });

  function submitRoom(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(checkRoom(form))) return;
    save("/rooms", form.id, {
      roomNumber: form.roomNumber,
      roomTypeId: Number(form.roomTypeId),
      capacity: Number(form.capacity),
      nightlyRate: Number(form.nightlyRate),
      isActive: form.isActive,
    });
  }

  function submitType(event: React.FormEvent) {
    event.preventDefault();
    setTypeSubmitted(true);
    if (hasErrors(checkRoomType(typeForm))) return;
    save("/room-types", typeForm.id, { name: typeForm.name });
  }

  return (
    <>
      <Message error={error || rooms.error || types.error} success={success} />
      <Panel title={form.id ? "Change room" : "Add room"}>
        <form
          noValidate
          onSubmit={submitRoom}
          className="grid items-start gap-4 sm:grid-cols-3"
        >
          <Field label="Room number" error={errors.roomNumber}>
            <Input
              aria-invalid={!!errors.roomNumber}
              value={form.roomNumber}
              onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
            />
          </Field>
          <Field label="Type" error={errors.roomTypeId}>
            <Select
              aria-invalid={!!errors.roomTypeId}
              value={form.roomTypeId}
              onChange={(e) => setForm({ ...form, roomTypeId: e.target.value })}
            >
              <option value="">Choose a type</option>
              {types.data?.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Sleeps" error={errors.capacity}>
            <Input
              type="number"
              min={1}
              aria-invalid={!!errors.capacity}
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            />
          </Field>
          <Field label="Nightly rate" error={errors.nightlyRate}>
            <Input
              type="number"
              min={0.01}
              step={0.01}
              aria-invalid={!!errors.nightlyRate}
              value={form.nightlyRate}
              onChange={(e) => setForm({ ...form, nightlyRate: e.target.value })}
            />
          </Field>
          <Field label="Can be booked">
            <Select
              value={form.isActive ? "yes" : "no"}
              onChange={(e) => setForm({ ...form, isActive: e.target.value === "yes" })}
            >
              <option value="yes">Yes, active</option>
              <option value="no">No, inactive</option>
            </Select>
          </Field>
          <FormButtons editing={form.id > 0} onStop={() => startRoom(emptyRoom)} />
        </form>
      </Panel>

      <Panel title="Rooms">
        <Table head={["Room", "Type", "Sleeps", "Rate", "Active", ""]}>
          {rooms.data?.map((room) => (
            <tr key={room.id}>
              <td className="font-semibold">{room.roomNumber}</td>
              <td>{room.roomType}</td>
              <td>{room.capacity}</td>
              <td>{room.nightlyRate}</td>
              <td>{room.isActive ? "Yes" : "No"}</td>
              <td>
                <div className="flex justify-end gap-2">
                  <Button
                    look="secondary"
                    aria-label={`Change room ${room.roomNumber}`}
                    onClick={() =>
                      startRoom({
                        id: room.id,
                        roomNumber: room.roomNumber,
                        roomTypeId: String(room.roomTypeId),
                        capacity: String(room.capacity),
                        nightlyRate: room.nightlyRate,
                        isActive: room.isActive,
                      })
                    }
                  >
                    Change
                  </Button>
                  <DeleteButton
                    name={`room ${room.roomNumber}`}
                    onDelete={() => remove("/rooms", room.id)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel title="Room types">
        <form
          noValidate
          onSubmit={submitType}
          className="mb-4 grid items-start gap-4 sm:grid-cols-3"
        >
          <Field label={typeForm.id ? "New name" : "Add a type"} error={typeErrors.name}>
            <Input
              aria-invalid={!!typeErrors.name}
              value={typeForm.name}
              onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
            />
          </Field>
          <FormButtons editing={typeForm.id > 0} onStop={() => startType(emptyType)} />
        </form>
        <Table head={["Type", ""]}>
          {types.data?.map((type) => (
            <tr key={type.id}>
              <td className="font-semibold">{type.name}</td>
              <td>
                <div className="flex justify-end gap-2">
                  <Button
                    look="secondary"
                    aria-label={`Change type ${type.name}`}
                    onClick={() => startType(type)}
                  >
                    Change
                  </Button>
                  <DeleteButton
                    name={`type ${type.name}`}
                    onDelete={() => remove("/room-types", type.id)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

function FormButtons({ editing, onStop }: { editing: boolean; onStop: () => void }) {
  return (
    <div className="flex gap-2 sm:pt-[26px]">
      <Button type="submit">Save</Button>
      {editing && (
        <Button look="secondary" onClick={onStop}>
          Stop
        </Button>
      )}
    </div>
  );
}

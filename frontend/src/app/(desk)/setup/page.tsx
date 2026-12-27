"use client";

import { useState } from "react";
import { Button, Field, Input, Message, Panel, Select, Table } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useUser } from "@/lib/session";
import type { Guest, Room, RoomType } from "@/lib/types";
import { useData } from "@/lib/use-data";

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

// Sends a form and keeps the message to show. id 0 means "add a new one".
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
  return { save, error, success };
}

const emptyGuest = { id: 0, name: "", email: "", phone: "" };

function GuestSetup() {
  const guests = useData<Guest[]>("/guests");
  const [form, setForm] = useState(emptyGuest);
  const { save, error, success } = useSave(() => {
    setForm(emptyGuest);
    guests.reload();
  });

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const { id, name, email, phone } = form;
    save("/guests", id, { name, email, phone });
  }

  return (
    <>
      <Message error={error || guests.error} success={success} />
      <Panel title={form.id ? "Change guest" : "Add guest"}>
        <form onSubmit={submit} className="grid items-end gap-4 sm:grid-cols-4">
          <Field label="Name">
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field label="Phone">
            <Input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>
          <FormButtons editing={form.id > 0} onStop={() => setForm(emptyGuest)} />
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
                  onClick={() => setForm(guest)}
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

function RoomSetup() {
  const rooms = useData<Room[]>("/rooms");
  const types = useData<RoomType[]>("/room-types");
  const [form, setForm] = useState(emptyRoom);
  const [typeForm, setTypeForm] = useState(emptyType);
  const { save, error, success } = useSave(() => {
    setForm(emptyRoom);
    setTypeForm(emptyType);
    rooms.reload();
    types.reload();
  });

  function submitRoom(event: React.FormEvent) {
    event.preventDefault();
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
    save("/room-types", typeForm.id, { name: typeForm.name });
  }

  return (
    <>
      <Message error={error || rooms.error || types.error} success={success} />
      <Panel title={form.id ? "Change room" : "Add room"}>
        <form onSubmit={submitRoom} className="grid items-end gap-4 sm:grid-cols-3">
          <Field label="Room number">
            <Input
              required
              value={form.roomNumber}
              onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
            />
          </Field>
          <Field label="Type">
            <Select
              required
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
          <Field label="Sleeps">
            <Input
              type="number"
              min={1}
              required
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            />
          </Field>
          <Field label="Nightly rate">
            <Input
              type="number"
              min={0.01}
              step={0.01}
              required
              value={form.nightlyRate}
              onChange={(e) => setForm({ ...form, nightlyRate: e.target.value })}
            />
          </Field>
          <Field label="Can be booked">
            <Select
              value={form.isActive ? "yes" : "no"}
              onChange={(e) =>
                setForm({ ...form, isActive: e.target.value === "yes" })
              }
            >
              <option value="yes">Yes, active</option>
              <option value="no">No, inactive</option>
            </Select>
          </Field>
          <FormButtons editing={form.id > 0} onStop={() => setForm(emptyRoom)} />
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
              <td className="text-right">
                <Button
                  look="secondary"
                  aria-label={`Change room ${room.roomNumber}`}
                  onClick={() =>
                    setForm({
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
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel title="Room types">
        <form onSubmit={submitType} className="mb-4 grid items-end gap-4 sm:grid-cols-3">
          <Field label={typeForm.id ? "New name" : "Add a type"}>
            <Input
              required
              value={typeForm.name}
              onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
            />
          </Field>
          <FormButtons
            editing={typeForm.id > 0}
            onStop={() => setTypeForm(emptyType)}
          />
        </form>
        <Table head={["Type", ""]}>
          {types.data?.map((type) => (
            <tr key={type.id}>
              <td className="font-semibold">{type.name}</td>
              <td className="text-right">
                <Button
                  look="secondary"
                  aria-label={`Change type ${type.name}`}
                  onClick={() => setTypeForm(type)}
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

function FormButtons({ editing, onStop }: { editing: boolean; onStop: () => void }) {
  return (
    <div className="flex gap-2">
      <Button type="submit">Save</Button>
      {editing && (
        <Button look="secondary" onClick={onStop}>
          Stop
        </Button>
      )}
    </div>
  );
}

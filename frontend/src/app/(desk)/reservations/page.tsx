"use client";

import { Fragment, useState } from "react";
import {
  Button,
  Field,
  Input,
  Message,
  Panel,
  Select,
  STATUS_LABELS,
  StatusLabel,
  Table,
} from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useUser } from "@/lib/session";
import type { Reservation, ReservationDetail, Status } from "@/lib/types";
import { useData } from "@/lib/use-data";

export default function ReservationsPage() {
  const user = useUser();
  const [filter, setFilter] = useState({ from: "", to: "", status: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelId, setCancelId] = useState<number>();
  const [history, setHistory] = useState<ReservationDetail>();

  const query = new URLSearchParams(
    Object.entries(filter).filter(([, value]) => value),
  );
  const list = useData<Reservation[]>(`/reservations?${query}`);

  async function change(row: Reservation, status: Status) {
    setBusy(true);
    setError("");
    setSuccess("");
    setCancelId(undefined);
    setHistory(undefined);
    try {
      await api(`/reservations/${row.id}/transition`, "POST", { status });
      setSuccess(`${row.reference} is now ${STATUS_LABELS[status].toLowerCase()}.`);
    } catch (e) {
      setError(errorText(e));
    }
    list.reload();
    setBusy(false);
  }

  async function toggleHistory(row: Reservation) {
    if (history?.id === row.id) {
      setHistory(undefined);
      return;
    }
    try {
      setHistory(await api<ReservationDetail>(`/reservations/${row.id}`));
    } catch (e) {
      setError(errorText(e));
    }
  }

  function actions(row: Reservation) {
    if (user?.role === "RECEPTION" && row.status === "CONFIRMED") {
      return (
        <Button disabled={busy} onClick={() => change(row, "CHECKED_IN")}>
          Check in
        </Button>
      );
    }
    if (user?.role === "RECEPTION" && row.status === "CHECKED_IN") {
      return (
        <Button disabled={busy} onClick={() => change(row, "CHECKED_OUT")}>
          Check out
        </Button>
      );
    }
    if (user?.role === "MANAGER" && row.status === "CONFIRMED") {
      return cancelId === row.id ? (
        <>
          <Button look="danger" disabled={busy} onClick={() => change(row, "CANCELLED")}>
            Yes, cancel it
          </Button>
          <Button look="secondary" onClick={() => setCancelId(undefined)}>
            Keep
          </Button>
        </>
      ) : (
        <Button look="secondary" onClick={() => setCancelId(row.id)}>
          Cancel booking
        </Button>
      );
    }
    return null;
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Bookings</h1>

      <Panel>
        <div className="grid items-end gap-4 sm:grid-cols-4">
          <Field label="Nights from">
            <Input
              type="date"
              value={filter.from}
              onChange={(e) => setFilter({ ...filter, from: e.target.value })}
            />
          </Field>
          <Field label="Nights to">
            <Input
              type="date"
              value={filter.to}
              onChange={(e) => setFilter({ ...filter, to: e.target.value })}
            />
          </Field>
          <Field label="Status">
            <Select
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value })}
            >
              <option value="">All</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Button
            look="secondary"
            onClick={() => setFilter({ from: "", to: "", status: "" })}
          >
            Clear filters
          </Button>
        </div>
      </Panel>

      <Message error={error || list.error} success={success} />

      <Panel>
        {list.data?.length === 0 ? (
          <p className="text-sm text-muted">No bookings match these filters.</p>
        ) : (
          <Table
            head={["Reference", "Room", "Guest", "Arrival", "Departure", "Nights", "Total", "Status", ""]}
          >
            {list.data?.map((row) => (
              <Fragment key={row.id}>
                <tr>
                  <td className="font-mono">{row.reference}</td>
                  <td className="font-semibold">{row.roomNumber}</td>
                  <td>{row.guestName}</td>
                  <td>{row.arrival}</td>
                  <td>{row.departure}</td>
                  <td>{row.nights}</td>
                  <td>{row.total}</td>
                  <td>
                    <StatusLabel status={row.status} />
                  </td>
                  <td>
                    <div className="flex justify-end gap-2">
                      {actions(row)}
                      <Button
                        look="secondary"
                        aria-expanded={history?.id === row.id}
                        onClick={() => toggleHistory(row)}
                      >
                        History
                      </Button>
                    </div>
                  </td>
                </tr>
                {history?.id === row.id && (
                  <tr>
                    <td colSpan={9} className="bg-paper">
                      <ul className="space-y-1 pl-3">
                        {history.events.map((event) => (
                          <li key={event.at + event.to}>
                            {STATUS_LABELS[event.to]} by {event.actor},{" "}
                            {new Date(event.at).toLocaleString()}
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}

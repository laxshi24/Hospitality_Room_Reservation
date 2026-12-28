import type { ComponentProps, ReactNode } from "react";
import type { Status } from "@/lib/types";

const control =
  "h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none aria-invalid:border-red-600 focus-visible:border-pine focus-visible:ring-2 focus-visible:ring-pine/25";

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium">
        <span className="mb-1.5 block">{label}</span>
        {children}
      </label>
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={control} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={control} />;
}

const buttonStyles = {
  primary: "bg-pine text-white hover:bg-pine-dark",
  secondary: "border border-line bg-white hover:border-pine",
  danger: "bg-red-700 text-white hover:bg-red-800",
};

export function Button({
  look = "primary",
  ...props
}: ComponentProps<"button"> & { look?: keyof typeof buttonStyles }) {
  return (
    <button
      type="button"
      {...props}
      className={`h-10 whitespace-nowrap rounded-md px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-pine/50 focus-visible:ring-offset-2 disabled:opacity-50 ${buttonStyles[look]}`}
    />
  );
}

// Stays at the top while scrolling, so a message is seen from any table row.
export function Message({ error, success }: { error?: string; success?: string }) {
  if (error) {
    return (
      <p role="alert" className="sticky top-3 z-10 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="sticky top-3 z-10 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        {success}
      </p>
    );
  }
  return null;
}

export const STATUS_LABELS: Record<Status, string> = {
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked in",
  CHECKED_OUT: "Checked out",
  CANCELLED: "Cancelled",
};

const statusStyles: Record<Status, string> = {
  CONFIRMED: "bg-sky-100 text-sky-900",
  CHECKED_IN: "bg-emerald-100 text-emerald-900",
  CHECKED_OUT: "bg-slate-200 text-slate-800",
  CANCELLED: "bg-red-100 text-red-900",
};

export function StatusLabel({ status }: { status: Status }) {
  return (
    <span
      className={`whitespace-nowrap rounded px-2 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-white p-5">
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm tabular-nums [&_td]:whitespace-nowrap [&_td]:py-3 [&_td]:pr-5 [&_th]:whitespace-nowrap [&_th]:py-2 [&_th]:pr-5">
        <thead className="border-b border-line text-muted">
          <tr>
            {head.map((name) => (
              <th key={name} scope="col" className="font-medium">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

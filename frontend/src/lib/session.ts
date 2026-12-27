import { useSyncExternalStore } from "react";
import type { User } from "./types";

// sessionStorage belongs to one browser tab. So two tabs can be logged in
// as two different people, which we need for the double booking demo.
const KEY = "session";

interface Session {
  token: string;
  user: User;
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function read(): string | null {
  return sessionStorage.getItem(KEY);
}

export function getToken(): string | null {
  const text = read();
  return text ? (JSON.parse(text) as Session).token : null;
}

export function saveSession(session: Session | null) {
  if (session) sessionStorage.setItem(KEY, JSON.stringify(session));
  else sessionStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

// undefined: not known yet (page is still loading). null: not logged in.
export function useUser(): User | null | undefined {
  const text = useSyncExternalStore(subscribe, read, () => undefined);
  if (text === undefined) return undefined;
  return text ? (JSON.parse(text) as Session).user : null;
}

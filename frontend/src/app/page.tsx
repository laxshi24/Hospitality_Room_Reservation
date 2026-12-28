"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Field, Input, Message } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { saveSession, useUser } from "@/lib/session";
import type { User } from "@/lib/types";
import { checkLogin, hasErrors } from "@/lib/validate";

export default function LoginPage() {
  const router = useRouter();
  const user = useUser();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? checkLogin({ username, password }) : {};

  useEffect(() => {
    if (user) router.replace("/reservations");
  }, [user, router]);

  async function logIn(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(checkLogin({ username, password }))) return;
    setBusy(true);
    setError("");
    try {
      saveSession(
        await api<{ token: string; user: User }>("/auth/login", "POST", {
          username,
          password,
        }),
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <h1 className="mb-6 text-2xl font-semibold">Hotel front desk</h1>
      <form noValidate onSubmit={logIn} className="space-y-4">
        <Field label="Username" error={errors.username}>
          <Input
            aria-invalid={!!errors.username}
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </Field>
        <Field label="Password" error={errors.password}>
          <Input
            aria-invalid={!!errors.password}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Message error={error} />
        <Button type="submit" disabled={busy}>
          Log in
        </Button>
      </form>
    </main>
  );
}

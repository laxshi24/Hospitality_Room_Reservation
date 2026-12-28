import { getToken, saveSession } from "./session";

// Calls the backend with the login token. Throws an Error with the
// backend's own message, so the screen can show it.
export async function api<T>(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
  body?: object,
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";

  let response: Response;
  let data;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body && JSON.stringify(body),
    });
    data = await response.json();
  } catch {
    throw new Error("Cannot reach the server. Check that the backend is running.");
  }

  if (!response.ok) {
    // The login ended, so go back to the login page.
    if (response.status === 401 && token) saveSession(null);
    const message = data.message ?? "Something went wrong";
    throw new Error(Array.isArray(message) ? message.join(". ") : message);
  }
  return data as T;
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong";
}

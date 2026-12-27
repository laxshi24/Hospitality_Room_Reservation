"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { saveSession, useUser } from "@/lib/session";
import type { Role } from "@/lib/types";

const links: { href: string; label: string; roles: Role[] }[] = [
  { href: "/reservations", label: "Bookings", roles: ["RECEPTION", "MANAGER"] },
  { href: "/book", label: "New booking", roles: ["RECEPTION"] },
  { href: "/reports", label: "Reports", roles: ["MANAGER"] },
  { href: "/setup", label: "Setup", roles: ["RECEPTION", "MANAGER"] },
];

// The frame around every page after login. Hiding a link here is only for
// convenience. The backend is what really blocks the wrong role.
export default function DeskLayout({ children }: { children: React.ReactNode }) {
  const user = useUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (user === null) router.replace("/");
  }, [user, router]);

  if (!user) return null;

  const allowed = links.filter((link) => link.roles.includes(user.role));

  return (
    <>
      <header className="bg-pine-dark text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <span className="font-semibold">Hotel front desk</span>
          <nav className="flex flex-wrap gap-1">
            {allowed.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className="rounded px-3 py-1.5 text-sm text-white/80 hover:text-white aria-[current=page]:bg-white/15 aria-[current=page]:text-white"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <span>{user.username}</span>
            <button
              type="button"
              className="underline underline-offset-4"
              onClick={() => saveSession(null)}
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        {allowed.some((link) => link.href === pathname) ? (
          children
        ) : (
          <p>Your role cannot open this page.</p>
        )}
      </main>
    </>
  );
}

"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Authenticated, AuthLoading, Unauthenticated, useMutation, useQuery } from "convex/react";
import { SignInButton, UserButton } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";
import { Loading } from "@/components/ui";

const NAV = [
  { href: "/dashboard", label: "Browse" },
  { href: "/dashboard/listings", label: "My listings" },
  { href: "/dashboard/requests", label: "My requests" },
  { href: "/dashboard/incoming", label: "Incoming requests" },
];

// make sure there is a users row before rendering pages that need it
function EnsureUser({ children }: { children: ReactNode }) {
  const store = useMutation(api.users.store);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    store().then(() => setReady(true));
  }, [store]);
  return ready ? <>{children}</> : <Loading />;
}

function Nav() {
  const path = usePathname();
  const me = useQuery(api.users.me);
  const items = me?.role === "admin" ? [...NAV, { href: "/dashboard/admin", label: "Admin" }] : NAV;
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto border-b border-stone-200">
      {items.map((n) => {
        const active = path === n.href;
        return (
          <Link
            key={n.href}
            href={n.href}
            className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm ${
              active ? "border-emerald-700 font-medium text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"
            }`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-6">
      <header className="mb-4 flex items-center justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Lend<span className="text-emerald-700">Loop</span>
        </Link>
        <UserButton />
      </header>
      <AuthLoading>
        <Loading />
      </AuthLoading>
      <Unauthenticated>
        <div className="py-16 text-center">
          <p className="mb-4 text-stone-600">You need to sign in to see this page</p>
          <SignInButton mode="modal">
            <button className="rounded-lg bg-emerald-700 px-4 py-2 text-white">Sign in</button>
          </SignInButton>
        </div>
      </Unauthenticated>
      <Authenticated>
        <EnsureUser>
          <Nav />
          <div className="py-6">{children}</div>
        </EnsureUser>
      </Authenticated>
    </div>
  );
}

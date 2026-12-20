"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Authenticated, AuthLoading, Unauthenticated, useMutation, useQuery } from "convex/react";
import { SignInButton, UserButton } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";
import { Loading } from "@/components/ui";
import { Logo } from "@/components/icons";
import { EmptyArt } from "@/components/illustrations";
import { TourProvider } from "@/components/tour/Tour";
import { QuickGuide } from "@/components/tour/QuickGuide";

const NAV = [
  { href: "/dashboard", label: "Browse", tour: "nav-browse" },
  { href: "/dashboard/listings", label: "My listings", tour: "nav-listings" },
  { href: "/dashboard/requests", label: "My requests", tour: "nav-requests" },
  { href: "/dashboard/incoming", label: "Incoming requests", tour: "nav-incoming" },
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
  const items = me?.role === "admin" ? [...NAV, { href: "/dashboard/admin", label: "Admin", tour: "nav-admin" }] : NAV;
  return (
    <nav className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto rounded-2xl bg-white/70 p-1 ring-1 ring-stone-200/80">
      {items.map((n) => {
        const active = path === n.href;
        return (
          <Link
            key={n.href}
            href={n.href}
            data-tour={n.tour}
            className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
              active ? "bg-leaf-600 text-white shadow-sm" : "text-stone-500 hover:bg-leaf-50 hover:text-leaf-700"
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
      <header className="mb-5 flex items-center justify-between">
        <Link href="/">
          <Logo />
        </Link>
        <UserButton />
      </header>
      <AuthLoading>
        <Loading />
      </AuthLoading>
      <Unauthenticated>
        <div className="anim-fade-up py-12 text-center">
          <EmptyArt kind="wave" />
          <p className="mt-3 font-display text-xl font-extrabold">Hi neighbour!</p>
          <p className="mb-5 mt-1 text-stone-600">Sign in first to see this page</p>
          <SignInButton mode="modal">
            <button className="rounded-xl bg-leaf-600 px-5 py-2.5 font-semibold text-white hover:bg-leaf-700">Sign in</button>
          </SignInButton>
        </div>
      </Unauthenticated>
      <Authenticated>
        <EnsureUser>
          <TourProvider>
            <Nav />
            <div className="py-6 pb-24">{children}</div>
            <QuickGuide />
          </TourProvider>
        </EnsureUser>
      </Authenticated>
    </div>
  );
}

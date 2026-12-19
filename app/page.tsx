"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { Show, SignInButton } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABEL, CategoryKey } from "@/lib/labels";
import { CategoryFilter, Empty, Loading } from "@/components/ui";

export default function Home() {
  const [category, setCategory] = useState<CategoryKey | undefined>();
  const tools = useQuery(api.tools.listPublic, { category });

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10">
      <header className="flex items-center justify-between">
        <span className="text-lg font-semibold tracking-tight">
          Lend<span className="text-emerald-700">Loop</span>
        </span>
        <Show when="signed-in">
          <Link href="/dashboard" className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800">
            Open my dashboard
          </Link>
        </Show>
      </header>

      <section className="py-14">
        <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Borrow what you need. Lend what you don&apos;t.
        </h1>
        <p className="mt-4 max-w-lg text-stone-600">
          A small tool library for the neighbourhood. That drill you use twice a year is probably sitting in a garage three
          houses away
        </p>
        <Show when="signed-out">
          <SignInButton mode="modal" forceRedirectUrl="/dashboard" signUpForceRedirectUrl="/dashboard">
            <button className="mt-8 rounded-lg bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800">
              Sign in to lend or borrow
            </button>
          </SignInButton>
        </Show>
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-semibold">Available now</h2>
          {tools && (
            <span className="text-sm text-stone-500">
              {tools.length} tool{tools.length === 1 ? "" : "s"}
            </span>
          )}
        </div>
        <CategoryFilter value={category} onChange={setCategory} />
        <div className="mt-5">
          {tools === undefined ? (
            <Loading />
          ) : tools.length === 0 ? (
            <Empty>Nothing listed here yet. Be the first one to lend something</Empty>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((t) => (
                <li key={t._id} className="rounded-xl border border-stone-200 bg-white p-4">
                  <p className="font-medium">{t.name}</p>
                  <p className="mt-1 text-sm text-stone-500">{CATEGORY_LABEL[t.category]}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <footer className="mt-16 text-xs text-stone-400">Owner details are only visible after you sign in</footer>
    </main>
  );
}

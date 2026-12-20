"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { Show, SignInButton } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABEL, CategoryKey } from "@/lib/labels";
import { CategoryFilter, Empty, Loading } from "@/components/ui";
import { CategoryIcon, Logo } from "@/components/icons";
import { NeighbourScene } from "@/components/illustrations";

const STEPS = [
  { title: "List what you have", text: "Ladder in the shed, tent you used once. Add it in a minute", tone: "bg-sun-100 text-sun-500" },
  { title: "A neighbour asks", text: "They pick the days they need it, you approve or decline", tone: "bg-leaf-100 text-leaf-700" },
  { title: "Hand over, get it back", text: "Mark it returned. We send a friendly nudge if it's late", tone: "bg-sky-100 text-sky-700" },
];

function SignInCta({ className = "" }: { className?: string }) {
  return (
    <SignInButton mode="modal" forceRedirectUrl="/dashboard" signUpForceRedirectUrl="/dashboard">
      <button className={`rounded-xl bg-leaf-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-leaf-700 active:scale-[0.98] ${className}`}>
        Sign in to lend or borrow
      </button>
    </SignInButton>
  );
}

export default function Home() {
  const [category, setCategory] = useState<CategoryKey | undefined>();
  const tools = useQuery(api.tools.listPublic, { category });

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-6">
      <header className="flex items-center justify-between">
        <Logo />
        <Show when="signed-in">
          <Link href="/dashboard" className="rounded-xl bg-leaf-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-leaf-700">
            Open my dashboard
          </Link>
        </Show>
      </header>

      <section className="grid items-center gap-8 py-10 md:grid-cols-[1fr_1.1fr] md:py-14">
        <div className="anim-fade-up">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-50 px-3 py-1 text-xs font-semibold text-leaf-700 ring-1 ring-leaf-200">
            A tool library for your street
          </span>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            Borrow what you need. <span className="text-leaf-600">Lend what you don&apos;t.</span>
          </h1>
          <p className="mt-4 max-w-md text-stone-600">
            That drill you use twice a year is probably sitting in a garage three houses away. LendLoop helps neighbours share it
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Show when="signed-out">
              <SignInCta />
            </Show>
            <a href="#available" className="rounded-xl px-4 py-3 font-semibold text-stone-700 transition hover:bg-white">
              See what&apos;s around ↓
            </a>
          </div>
        </div>
        <div className="anim-fade-up overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-100/70 to-sun-50 pt-3" style={{ animationDelay: "0.1s" }}>
          <NeighbourScene className="h-auto w-full" />
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <div key={s.title} className="card anim-fade-up p-5" style={{ animationDelay: `${0.15 + i * 0.08}s` }}>
            <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full font-display font-extrabold ${s.tone}`}>{i + 1}</span>
            <p className="mt-3 font-display text-lg font-bold">{s.title}</p>
            <p className="mt-1 text-sm text-stone-500">{s.text}</p>
          </div>
        ))}
      </section>

      <section id="available" className="scroll-mt-6 pt-14">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Available now</h2>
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
            <Empty art="box" title="Nothing here yet">
              Be the first one on your street to lend something
            </Empty>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((t, i) => (
                <li
                  key={t._id}
                  className="card card-hover anim-fade-up flex items-center gap-3 p-4"
                  style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}
                >
                  <CategoryIcon category={t.category} />
                  <div>
                    <p className="font-semibold">{t.name}</p>
                    <p className="text-sm text-stone-500">{CATEGORY_LABEL[t.category]}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <Show when="signed-out">
        <section className="mt-14 flex flex-col items-center gap-4 rounded-3xl bg-leaf-600 px-6 py-10 text-center text-white">
          <p className="font-display text-2xl font-extrabold">Got something sitting in the shed?</p>
          <p className="max-w-md text-sm text-leaf-100">Sign in to see who lends what, ask for the days you need, or list your own stuff</p>
          <SignInCta className="bg-white !text-leaf-700 hover:!bg-leaf-50" />
        </section>
      </Show>

      <footer className="mt-12 pb-4 text-center text-xs text-stone-400">Owner details are only visible after you sign in</footer>
    </main>
  );
}

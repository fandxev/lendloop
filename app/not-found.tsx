import Link from "next/link";
import { EmptyArt } from "@/components/illustrations";
import { Logo } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      <Logo />
      <div className="mt-10">
        <EmptyArt kind="wait" />
      </div>
      <h1 className="mt-4 font-display text-2xl font-extrabold">Hmm, nothing on this street</h1>
      <p className="mt-1 text-sm text-stone-500">The page you&apos;re looking for doesn&apos;t exist or was moved</p>
      <div className="mt-6 flex gap-2">
        <Link href="/dashboard" className="rounded-xl bg-leaf-600 px-4 py-2 text-sm font-semibold text-white hover:bg-leaf-700">
          Go to my dashboard
        </Link>
        <Link href="/" className="rounded-xl px-4 py-2 text-sm font-semibold text-stone-600 hover:bg-white">
          Home
        </Link>
      </div>
    </main>
  );
}

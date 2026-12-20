"use client";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button, Empty, ErrorNote, Loading, PageHeader } from "@/components/ui";
import { LoanRow } from "@/components/LoanRow";
import { useRunner } from "@/lib/useRunner";

export default function MyRequestsPage() {
  const loans = useQuery(api.loans.myRequests);
  const cancel = useMutation(api.loans.cancel);
  const { busyId, error, run } = useRunner();

  return (
    <div className="space-y-4">
      <PageHeader title="Things I asked for" subtitle="Follow your borrow requests here. You can cancel while it's still waiting" />
      <ErrorNote>{error}</ErrorNote>
      {loans === undefined ? (
        <Loading />
      ) : loans.length === 0 ? (
        <Empty
          art="wave"
          title="No requests yet"
          action={
            <Link href="/dashboard" className="inline-flex rounded-xl bg-leaf-600 px-4 py-2 text-sm font-semibold text-white hover:bg-leaf-700">
              Browse the neighbourhood
            </Link>
          }
        >
          Need a ladder or a tent for the weekend? See what your neighbours lend
        </Empty>
      ) : (
        <ul className="space-y-3" data-tour="request-list">
          {loans.map((l, i) => (
            <LoanRow
              key={l._id}
              index={i}
              loan={l}
              who={`from ${l.otherPartyName}`}
              actions={
                l.status === "pending" && (
                  <Button variant="ghost" disabled={busyId === l._id} onClick={() => run(l._id, () => cancel({ loanId: l._id }))}>
                    Cancel request
                  </Button>
                )
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

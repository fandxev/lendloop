"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button, Empty, Loading } from "@/components/ui";
import { LoanRow } from "@/components/LoanRow";
import { useRunner } from "@/lib/useRunner";

export default function MyRequestsPage() {
  const loans = useQuery(api.loans.myRequests);
  const cancel = useMutation(api.loans.cancel);
  const { busyId, error, run } = useRunner();

  if (loans === undefined) return <Loading />;
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-500">Things you asked to borrow</p>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {loans.length === 0 ? (
        <Empty>No requests yet. Find something in Browse</Empty>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {loans.map((l) => (
            <LoanRow
              key={l._id}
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

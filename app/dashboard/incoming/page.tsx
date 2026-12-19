"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button, Empty, Loading } from "@/components/ui";
import { LoanRow } from "@/components/LoanRow";
import { useRunner } from "@/lib/useRunner";

export default function IncomingPage() {
  const loans = useQuery(api.loans.incoming);
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);
  const { busyId, error, run } = useRunner();

  if (loans === undefined) return <Loading />;

  const open = loans.filter((l) => l.status === "pending" || l.status === "approved");
  const history = loans.filter((l) => l.status !== "pending" && l.status !== "approved");

  return (
    <div className="space-y-6">
      <p className="text-sm text-stone-500">Requests for the tools you lend</p>
      {error && <p className="text-sm text-red-700">{error}</p>}

      {open.length === 0 ? (
        <Empty>Nothing waiting on you right now</Empty>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {open.map((l) => (
            <LoanRow
              key={l._id}
              loan={l}
              who={`by ${l.otherPartyName}`}
              actions={
                l.status === "pending" ? (
                  <>
                    <Button disabled={busyId === l._id} onClick={() => run(l._id, () => approve({ loanId: l._id }))}>
                      Approve
                    </Button>
                    <Button variant="ghost" disabled={busyId === l._id} onClick={() => run(l._id, () => decline({ loanId: l._id }))}>
                      Decline
                    </Button>
                  </>
                ) : (
                  <Button variant="ghost" disabled={busyId === l._id} onClick={() => run(l._id, () => markReturned({ loanId: l._id }))}>
                    Mark returned
                  </Button>
                )
              }
            />
          ))}
        </ul>
      )}

      {history.length > 0 && (
        <details className="rounded-xl border border-stone-200 bg-white">
          <summary className="cursor-pointer p-4 text-sm text-stone-600">History ({history.length})</summary>
          <ul className="divide-y divide-stone-200 border-t border-stone-200">
            {history.map((l) => (
              <LoanRow key={l._id} loan={l} who={`by ${l.otherPartyName}`} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button, Empty, ErrorNote, Loading, PageHeader, SectionTitle } from "@/components/ui";
import { LoanRow } from "@/components/LoanRow";
import { useRunner } from "@/lib/useRunner";

export default function IncomingPage() {
  const loans = useQuery(api.loans.incoming);
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);
  const { busyId, error, run } = useRunner();

  const pending = loans?.filter((l) => l.status === "pending") ?? [];
  const lent = loans?.filter((l) => l.status === "approved") ?? [];
  const history = loans?.filter((l) => l.status !== "pending" && l.status !== "approved") ?? [];

  return (
    <div className="space-y-5">
      <PageHeader title="Requests for my stuff" subtitle="Neighbours who want to borrow your tools. Approve, decline, and mark them returned" />
      <ErrorNote>{error}</ErrorNote>

      {loans === undefined ? (
        <Loading />
      ) : pending.length + lent.length === 0 ? (
        <Empty art="wait" title="Nothing waiting on you">
          When a neighbour asks for one of your tools it shows up here
        </Empty>
      ) : (
        <div className="space-y-6" data-tour="incoming-list">
          {pending.length > 0 && (
            <section>
              <SectionTitle count={pending.length}>Waiting for your answer</SectionTitle>
              <ul className="space-y-3">
                {pending.map((l, i) => (
                  <LoanRow
                    key={l._id}
                    index={i}
                    loan={l}
                    who={`${l.otherPartyName} asks`}
                    actionsTour={i === 0 ? "approve-actions" : undefined}
                    actions={
                      <>
                        <Button disabled={busyId === l._id} onClick={() => run(l._id, () => approve({ loanId: l._id }))}>
                          Approve
                        </Button>
                        <Button variant="ghost" disabled={busyId === l._id} onClick={() => run(l._id, () => decline({ loanId: l._id }))}>
                          Decline
                        </Button>
                      </>
                    }
                  />
                ))}
              </ul>
            </section>
          )}
          {lent.length > 0 && (
            <section>
              <SectionTitle count={lent.length}>Lent out or booked</SectionTitle>
              <ul className="space-y-3">
                {lent.map((l, i) => (
                  <LoanRow
                    key={l._id}
                    index={i}
                    loan={l}
                    who={l.otherPartyName ?? ""}
                    actionsTour={i === 0 ? "return-button" : undefined}
                    actions={
                      <Button variant="ghost" disabled={busyId === l._id} onClick={() => run(l._id, () => markReturned({ loanId: l._id }))}>
                        Mark returned
                      </Button>
                    }
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {history.length > 0 && (
        <details className="card group">
          <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-semibold text-stone-600">
            History ({history.length})
            <span className="transition group-open:rotate-180">⌄</span>
          </summary>
          <ul className="space-y-3 border-t border-stone-100 p-3">
            {history.map((l, i) => (
              <LoanRow key={l._id} index={i} loan={l} who={l.otherPartyName ?? ""} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

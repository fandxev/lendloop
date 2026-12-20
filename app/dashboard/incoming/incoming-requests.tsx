"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { askSure, formatDay, formatRange, rangesOverlap } from "@/lib/labels";
import { Button, Empty, Loading, PageHeader, SectionTitle } from "@/components/ui";
import { LoanRow, hasStarted, isExpired } from "@/components/LoanRow";
import { useRunner } from "@/lib/useRunner";

export default function IncomingPage() {
  const loans = useQuery(api.loans.incoming);
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);
  const cancelBooking = useMutation(api.loans.cancelBooking);
  const { busyId, errorFor, run } = useRunner();

  const pending = loans?.filter((l) => l.status === "pending") ?? [];
  const lent = loans?.filter((l) => l.status === "approved") ?? [];
  const history = loans?.filter((l) => l.status !== "pending" && l.status !== "approved") ?? [];

  // tell the owner up front when a request can't be approved, instead of letting them hit an error
  const clashWith = (l: (typeof pending)[number]) => lent.find((a) => a.toolId === l.toolId && rangesOverlap(a, l));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Requests for my stuff"
        subtitle="Neighbours who want to borrow your tools. Approve, decline, and mark them returned"
      />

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
                {pending.map((l, i) => {
                  const clash = clashWith(l);
                  const expired = isExpired(l);
                  const blocked = Boolean(clash) || expired;
                  return (
                    <LoanRow
                      key={l._id}
                      index={i}
                      loan={l}
                      viewer="owner"
                      who={`${l.otherPartyName} asks`}
                      error={errorFor(l._id)}
                      hint={
                        expired
                          ? "These dates already passed, so it can't be approved anymore"
                          : clash
                            ? `Clashes with ${clash.otherPartyName}'s booking (${formatRange(clash)}). You can decline this one`
                            : undefined
                      }
                      actionsTour={i === 0 ? "approve-actions" : undefined}
                      actions={
                        <>
                          {!blocked && (
                            <Button disabled={busyId === l._id} onClick={() => run(l._id, () => approve({ loanId: l._id }))}>
                              Approve
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            disabled={busyId === l._id}
                            onClick={() => {
                              if (askSure(`Decline ${l.otherPartyName}'s request for ${l.toolName}?`)) {
                                run(l._id, () => decline({ loanId: l._id }));
                              }
                            }}
                          >
                            Decline
                          </Button>
                        </>
                      }
                    />
                  );
                })}
              </ul>
            </section>
          )}
          {lent.length > 0 && (
            <section>
              <SectionTitle count={lent.length}>Lent out or booked</SectionTitle>
              <ul className="space-y-3">
                {lent.map((l, i) => {
                  const started = hasStarted(l);
                  return (
                    <LoanRow
                      key={l._id}
                      index={i}
                      loan={l}
                      viewer="owner"
                      who={l.otherPartyName}
                      error={errorFor(l._id)}
                      hint={
                        l.returnReportedAt
                          ? `${l.otherPartyName} says they gave it back. Got it? Check it's ok and mark it returned. Not back yet? Contact ${l.otherPartyName}${l.otherPartyContact ? ` at ${l.otherPartyContact}` : ""}`
                          : !l.otherPartyContact
                            ? undefined
                            : !started
                              ? `Booked. Arrange the hand over with ${l.otherPartyName} at ${l.otherPartyContact}`
                              : `With ${l.otherPartyName} until ${formatDay(l.endDate)}. Contact: ${l.otherPartyContact}`
                      }
                      hintTone={l.returnReportedAt ? "warn" : "info"}
                      actionsTour={i === 0 ? "return-button" : undefined}
                      actions={
                        started ? (
                          <Button
                            variant={l.returnReportedAt ? "primary" : "ghost"}
                            disabled={busyId === l._id}
                            onClick={() => {
                              if (askSure(`Got ${l.toolName} back from ${l.otherPartyName}?`)) {
                                run(l._id, () => markReturned({ loanId: l._id }));
                              }
                            }}
                          >
                            Mark returned
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            disabled={busyId === l._id}
                            onClick={() => {
                              if (askSure(`Cancel ${l.otherPartyName}'s booking (${formatRange(l)})? They will be told`)) {
                                run(l._id, () => cancelBooking({ loanId: l._id }));
                              }
                            }}
                          >
                            Cancel booking
                          </Button>
                        )
                      }
                    />
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      {history.length > 0 && (
        <details className="card group">
          <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-semibold text-stone-600">
            History ({history.length})<span className="transition group-open:rotate-180">⌄</span>
          </summary>
          <ul className="space-y-3 border-t border-stone-100 p-3">
            {history.map((l, i) => (
              <LoanRow key={l._id} index={i} loan={l} viewer="owner" who={l.otherPartyName} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

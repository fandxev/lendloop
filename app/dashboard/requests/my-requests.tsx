"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { askSure, formatDay } from "@/lib/labels";
import { Button, Empty, Loading, PageHeader } from "@/components/ui";
import { LoanRow, hasStarted, isExpired } from "@/components/LoanRow";
import { useRunner } from "@/lib/useRunner";

export default function MyRequestsPage() {
  const loans = useQuery(api.loans.myRequests);
  const cancel = useMutation(api.loans.cancel);
  const reportReturned = useMutation(api.loans.reportReturned);
  const { busyId, errorFor, run } = useRunner();

  // opening this page clears the number on the tab. we keep the previous "seen" time
  // to mark the cards that changed since the last visit
  const markSeen = useMutation(api.activity.markSeen);
  const updates = useQuery(api.activity.badges)?.updates;
  const [since, setSince] = useState<number | null>(null);
  useEffect(() => {
    if (updates === undefined) return;
    if (since !== null && updates === 0) return;
    markSeen({ what: "requests" }).then((prev) => setSince((s) => s ?? prev ?? 0));
  }, [updates, since, markSeen]);
  const isFresh = (l: NonNullable<typeof loans>[number]) =>
    since !== null &&
    l.decidedAt !== null &&
    l.decidedAt > since &&
    (l.status === "approved" || l.status === "declined" || (l.status === "cancelled" && l.cancelReason !== "borrower"));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Things I asked for"
        subtitle="Follow your borrow requests here. Plans changed? You can cancel until the loan starts"
      />
      {loans === undefined ? (
        <Loading />
      ) : loans.length === 0 ? (
        <Empty
          art="wave"
          title="No requests yet"
          action={
            <Link
              href="/dashboard"
              className="inline-flex rounded-xl bg-leaf-600 px-4 py-2 text-sm font-semibold text-white hover:bg-leaf-700"
            >
              Browse the neighbourhood
            </Link>
          }
        >
          Need a ladder or a tent for the weekend? See what your neighbours lend
        </Empty>
      ) : (
        <ul className="space-y-3" data-tour="request-list">
          {loans.map((l, i) => {
            const canCancel = l.status === "pending" || (l.status === "approved" && !hasStarted(l));
            const canReport = l.status === "approved" && hasStarted(l) && !l.returnReportedAt;
            return (
              <LoanRow
                key={l._id}
                index={i}
                loan={l}
                fresh={isFresh(l)}
                viewer="borrower"
                who={`from ${l.otherPartyName}`}
                error={errorFor(l._id)}
                hint={
                  isExpired(l)
                    ? `${l.otherPartyName} didn't answer before the dates passed. You can cancel this one and ask again for new days`
                    : l.status === "cancelled" && l.cancelReason === "owner"
                      ? `${l.otherPartyName} had to cancel this booking. You can ask again for other days`
                      : l.status === "cancelled" && l.cancelReason === "listing_removed"
                        ? "This listing was removed, so the request got cancelled"
                        : l.returnReportedAt
                          ? `You told ${l.otherPartyName} it's back. Once they confirm, this one is done`
                          : l.status === "approved" && !hasStarted(l)
                            ? `Approved! Sort out the pick up with ${l.otherPartyName}${l.otherPartyContact ? ` at ${l.otherPartyContact}` : ""}`
                            : l.status === "approved"
                              ? // same day loans need the contact too, for the pick up and for giving it back
                                `On loan now. Contact ${l.otherPartyName}${l.otherPartyContact ? ` at ${l.otherPartyContact}` : ""} for the pick up, and give it back by ${formatDay(l.endDate)}`
                              : undefined
                }
                hintTone={isExpired(l) || (l.status === "cancelled" && l.cancelReason !== "borrower") ? "warn" : "info"}
                actions={
                  canReport ? (
                    <Button
                      variant="ghost"
                      disabled={busyId === l._id}
                      onClick={() => {
                        if (askSure(`Did you give ${l.toolName} back to ${l.otherPartyName}? They will be asked to confirm`)) {
                          run(l._id, () => reportReturned({ loanId: l._id }));
                        }
                      }}
                    >
                      I gave it back
                    </Button>
                  ) : (
                    canCancel && (
                      <Button
                        variant="ghost"
                        disabled={busyId === l._id}
                        onClick={() => {
                          const msg =
                            l.status === "approved"
                              ? `Cancel your booking of ${l.toolName}? ${l.otherPartyName} will be told`
                              : `Cancel your request for ${l.toolName}?`;
                          if (askSure(msg)) run(l._id, () => cancel({ loanId: l._id }));
                        }}
                      >
                        {l.status === "approved" ? "Cancel booking" : "Cancel request"}
                      </Button>
                    )
                  )
                }
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}

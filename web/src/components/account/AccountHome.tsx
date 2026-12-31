"use client";

// /account's front door: signed-out visitors get the sign-in machine,
// signed-in ones get account management.

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { MessageForm } from "../support/MessageForm";
import { useAuth } from "@/hooks/use-auth";
import tripStyles from "@/components/trip/trip.module.css";
import { AccountView } from "./AccountView";
import { ManageAccount } from "./ManageAccount";

export function AccountHome() {
  const { state, signOut } = useAuth();
  const ticket = useSearchParams().get("reply");
  const [deleted, setDeleted] = useState(false);
  if (deleted) return <p role="status">Your account and saved alerts have been deleted.</p>;
  if (state.status === "loading") {
    return <p className={tripStyles.rangeNote}>Checking session…</p>;
  }
  if (state.status === "in") {
    return <>
      {ticket && /^[a-f0-9]{32}$/.test(ticket) && <MessageForm key={ticket} reply={{ ticket, token: state.idToken }} />}
      <ManageAccount email={state.email} onSignOut={signOut} onDeleted={() => { signOut(); setDeleted(true); }} />
    </>;
  }
  return <AccountView />;
}

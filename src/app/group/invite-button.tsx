"use client";

import { useState } from "react";

// Makes a group link and copies it
export function InviteButton({ onInvite }: { onInvite: () => void }) {
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");

  async function invite() {
    setNote("Making a link...");
    const response = await fetch("/api/group", { method: "POST" }).catch(() => null);
    if (!response?.ok) return setNote("Could not make a link. Please try again.");

    const { code } = await response.json();
    const url = `${window.location.origin}/group?code=${code}`;
    setLink(url);
    onInvite();
    const copied = await navigator.clipboard.writeText(url).then(
      () => true,
      () => false,
    );
    setNote(`${copied ? "Link copied." : "Copy this link."} It works for 2 hours.`);
  }

  return (
    <div className="space-y-2">
      <button onClick={invite} className="btn btn-white w-full py-2">
        👥 Order with friends
      </button>
      {note && <p role="status">{note}</p>}
      {link && (
        <input
          readOnly
          value={link}
          aria-label="Group link"
          onFocus={(event) => event.target.select()}
          className="field py-1.5 text-sm"
        />
      )}
    </div>
  );
}

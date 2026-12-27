"use client";

import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  async function logout() {
    await authClient.signOut();
    window.location.replace("/"); // a full page load, so nothing of this user stays
  }

  return (
    <button onClick={logout} className="btn btn-red w-full">
      Log out
    </button>
  );
}
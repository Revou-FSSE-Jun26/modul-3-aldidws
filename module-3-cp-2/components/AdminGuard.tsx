"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

interface AdminGuardProps {
  children: ReactNode;
}

export default function AdminGuard({ children }: AdminGuardProps) {
  const router = useRouter();
  const { status, isAdmin, user } = useAuth(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    } else if (status === "authenticated" && user !== null && !isAdmin) {
      // Only redirect away when user is fully loaded and confirmed non-admin.
      // Avoids a flash redirect if user/isAdmin arrive one render after status.
      router.replace("/");
    }
  }, [status, isAdmin, user, router]);

  // Still resolving — show spinner
  if (status === "loading") {
    return (
      <div
        className="flex min-h-[40vh] items-center justify-center text-sm text-foreground/60"
        aria-live="polite"
      >
        Checking access…
      </div>
    );
  }

  // Authenticated but user object not yet populated — wait one more render
  if (status === "authenticated" && user === null) {
    return (
      <div
        className="flex min-h-[40vh] items-center justify-center text-sm text-foreground/60"
        aria-live="polite"
      >
        Checking access…
      </div>
    );
  }

  if (status !== "authenticated" || !isAdmin) {
    return null;
  }

  return <>{children}</>;
}

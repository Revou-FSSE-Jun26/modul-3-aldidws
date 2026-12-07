"use client";


import { useEffect } from "react";
import ErrorState from "@/components/ui/ErrorState";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      title="Failed to load categories"
      message="We couldn't fetch the category list. Please try again or return to the homepage."
      detail={error.message}
      action={
        <button
          onClick={reset}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800"
        >
          Try again
        </button>
      }
    />
  );
}

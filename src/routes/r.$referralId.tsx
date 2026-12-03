import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/r/$referralId")({
  component: ReferralRedirect,
});

function ReferralRedirect() {
  const { referralId } = Route.useParams();
  
  useEffect(() => {
    if (referralId) {
      // Save the referral ID to local storage so it persists to the register page
      localStorage.setItem("auratrad_ref", referralId);
    }
    // Redirect instantly, preserving any query parameters (like ?p=ai-trading)
    window.location.href = `/register${window.location.search}`;
  }, [referralId]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground">Applying referral code...</p>
      </div>
    </div>
  );
}

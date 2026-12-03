import { createFileRoute } from "@tanstack/react-router";
import { AuthCard } from "./login";

export const Route = createFileRoute("/register")({
  component: () => <AuthCard mode="register" />,
  head: () => ({ meta: [{ title: "Create account — AuraTrade Ai" }] }),
});

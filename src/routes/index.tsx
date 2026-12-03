import { createFileRoute } from "@tanstack/react-router";
import { VaultPipe } from "@/components/desk/app";

export const Route = createFileRoute("/")({
  component: VaultPipe,
});

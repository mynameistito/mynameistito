import { createFileRoute } from "@tanstack/react-router";

const redirectToPublicKey = () =>
  new Response(null, { headers: { Location: "/pgp.txt" }, status: 308 });

/** Points visitors to the public key URL published in security.txt. */
export const Route = createFileRoute("/pgp")({
  server: {
    handlers: {
      GET: redirectToPublicKey,
    },
  },
});

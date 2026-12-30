import { Effect } from "effect";

import type { ContactMessage } from "@/features/contact/message";
import { getTurnstileToken } from "@/features/contact/turnstile-client";

/** Sends a validated message with a fresh one-use token.
 * @param message - The contact form values.
 * @param sitekey - Public key for the contact challenge.
 * @returns Whether the server accepted the message.
 */
export const submitContactMessage = Effect.fn("submitContactMessage")(
  function* submitContactMessage(message: ContactMessage, sitekey: string) {
    const turnstileToken = yield* Effect.tryPromise(
      async () => await getTurnstileToken(sitekey, "contact")
    );

    const response = yield* Effect.tryPromise(
      async (signal) =>
        await fetch("/api/contact", {
          body: JSON.stringify({ message, turnstileToken }),
          headers: { "content-type": "application/json" },
          method: "POST",
          signal,
        })
    );

    return response.ok;
  },
  Effect.orElseSucceed(() => false)
);

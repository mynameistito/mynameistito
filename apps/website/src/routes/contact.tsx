import { createFileRoute } from "@tanstack/react-router";
import { Effect } from "effect";
import { catch as catchEffect } from "effect/Effect";
import { ArrowUpRight } from "lucide-react";
import { useRef, useState } from "react";
import type { SubmitEvent } from "react";

import { PageOpening } from "@/components/page-opening";
import { profile } from "@/domain/profile";
import { getTurnstileToken } from "@/features/contact/turnstile-client";
import { socialMeta } from "@/features/social/meta";
import { getTurnstileSitekey } from "@/server/functions/contact-turnstile-config";

type SubmissionStatus = "idle" | "submitting" | "success" | "error";

const statusMessages: Record<SubmissionStatus, string> = {
  idle: "Messages go straight to my inbox.",
  submitting: "Sending your message.",
  success: "Thanks. I'll get back to you soon.",
  error: "Your message could not be sent. Try again.",
};

const directMessages = [
  {
    label: "Discord",
    href: `https://discord.com/users/${profile.discord}`,
    detail: "Fastest way to reach me",
  },
  {
    label: "X",
    href: `https://x.com/messages/compose?recipient_id=${profile["x-dm"]}`,
    detail: "Send me a DM",
  },
  {
    label: "Signal",
    href: `https://signal.me/#eu/${profile.signal}`,
    detail: "Send me a message",
  },
] as const;

const ContactPage = () => {
  const turnstileSitekey = Route.useLoaderData();

  const turnstileUnavailable =
    turnstileSitekey === null ||
    turnstileSitekey === undefined ||
    turnstileSitekey.length === 0;

  const submissionInProgress = useRef(false);

  const [status, setStatus] = useState<SubmissionStatus>("idle");

  const sendMessage = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submissionInProgress.current) {
      return;
    }

    if (turnstileUnavailable) {
      setStatus("error");

      return;
    }

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    submissionInProgress.current = true;
    setStatus("submitting");

    const submission = Effect.tryPromise({
      try: async () => {
        const token = await getTurnstileToken(turnstileSitekey, "contact");

        return await fetch("/api/contact", {
          body: JSON.stringify({
            message: values,
            turnstileToken: token,
          }),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
      },
      catch: (cause) => cause,
    }).pipe(
      Effect.map((response) => response.ok),
      catchEffect(() => Effect.succeed(false))
    );

    const submit = async () => {
      const sent = await Effect.runPromise(submission);
      submissionInProgress.current = false;

      if (sent) {
        form.reset();
        setStatus("success");
      } else {
        setStatus("error");
      }
    };

    void submit();
  };

  const submitLabel = {
    idle: "Send message",
    submitting: "Sending",
    success: "Message sent",
    error: "Try again",
  }[status];

  return (
    <main className="page-shell pb-18 md:pb-20">
      <PageOpening
        description="Send me a DM or leave a note below. Discord is the fastest."
        title="Want to chat?"
      />

      <div className="split-row max-md:gap-14">
        <nav
          aria-label="Send me a DM"
          className="grid content-start gap-6 md:gap-8"
        >
          {directMessages.map((item) => (
            <a
              className="group grid gap-0.5"
              href={item.href}
              key={item.label}
              rel="noreferrer"
              target="_blank"
            >
              <span className="flex items-center gap-2 text-section font-bold transition-colors group-hover:text-accent">
                {item.label}
                <ArrowUpRight
                  aria-hidden="true"
                  className="text-accent"
                  size={24}
                />
              </span>
              <span className="text-copy text-muted">{item.detail}</span>
            </a>
          ))}
        </nav>

        <form
          aria-busy={status === "submitting"}
          className="grid gap-7"
          onChange={() => {
            if (status === "success" || status === "error") {
              setStatus("idle");
            }
          }}
          onSubmit={sendMessage}
        >
          <label aria-hidden="true" className="hidden" htmlFor="company">
            Leave this field empty
            <input
              autoComplete="off"
              id="company"
              name="company"
              tabIndex={-1}
            />
          </label>
          <div className="grid gap-7 sm:grid-cols-2 sm:gap-6">
            <label className="field" htmlFor="name">
              Name
              <input
                autoComplete="name"
                className="field-input"
                id="name"
                maxLength={120}
                name="name"
                required
              />
            </label>
            <label className="field" htmlFor="email">
              Email
              <input
                autoComplete="email"
                className="field-input"
                id="email"
                maxLength={254}
                name="email"
                required
                type="email"
              />
            </label>
          </div>
          <label className="field" htmlFor="message">
            Message
            <textarea
              className="field-input min-h-[200px] resize-y"
              id="message"
              maxLength={5000}
              name="message"
              required
              rows={6}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p
              aria-live="polite"
              className="m-0 text-muted"
              role={status === "error" ? "alert" : "status"}
            >
              {status === "idle" && turnstileUnavailable
                ? "Message verification is unavailable right now."
                : statusMessages[status]}
            </p>
            <button
              className="button button-primary"
              disabled={
                turnstileUnavailable ||
                status === "submitting" ||
                status === "success"
              }
              type="submit"
            >
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};

export const Route = createFileRoute("/contact")({
  loader: async () => await getTurnstileSitekey(),
  component: ContactPage,
  head: () => ({
    meta: [
      { title: "Contact | Tito" },
      { content: "Get in touch with Tito.", name: "description" },
      ...socialMeta("Contact | Tito", "Get in touch with Tito."),
    ],
  }),
});

import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Textarea } from "@ui-sdk/react/textarea";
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
    <main className="grid gap-10 pt-4 lg:pt-0">
      <PageOpening
        description="Send me a DM or leave a note below. Discord is the fastest."
        title="Want to chat?"
      />

      <nav aria-label="Send me a DM" className="grid gap-3 sm:grid-cols-3">
        {directMessages.map((item) => (
          <a
            className="group grid grid-cols-[minmax(0,1fr)_auto] rounded-2xl bg-surface px-4.5 py-4 transition-colors hover:bg-line"
            href={item.href}
            key={item.label}
            rel="noreferrer"
            target="_blank"
          >
            <span className="text-name font-semibold">{item.label}</span>
            <ArrowUpRight
              aria-hidden="true"
              className="text-muted transition-colors group-hover:text-text"
              size={20}
            />
            <span className="col-span-full text-small text-muted">
              {item.detail}
            </span>
          </a>
        ))}
      </nav>

      <form
        aria-busy={status === "submitting"}
        aria-labelledby="message-title"
        className="grid gap-5"
        onChange={() => {
          if (status === "success" || status === "error") {
            setStatus("idle");
          }
        }}
        onSubmit={sendMessage}
      >
        <h2 className="m-0 text-section font-semibold" id="message-title">
          Leave a note
        </h2>
        <label aria-hidden="true" className="hidden" htmlFor="company">
          Leave this field empty
          <input autoComplete="off" id="company" name="company" tabIndex={-1} />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field className="grid content-start gap-1.5">
            <FieldLabel>Name</FieldLabel>
            <Input
              autoComplete="name"
              className="input"
              maxLength={120}
              name="name"
              required
            />
            <FieldError className="m-0 text-small text-muted" />
          </Field>
          <Field className="grid content-start gap-1.5">
            <FieldLabel>Email</FieldLabel>
            <Input
              autoComplete="email"
              className="input"
              maxLength={254}
              name="email"
              required
              type="email"
            />
            <FieldError className="m-0 text-small text-muted" />
          </Field>
        </div>
        <Field className="grid gap-1.5">
          <FieldLabel>Message</FieldLabel>
          <Textarea
            className="input min-h-40 resize-y"
            maxLength={5000}
            name="message"
            required
            rows={6}
          />
          <FieldError className="m-0 text-small text-muted" />
        </Field>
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
          <Button
            className="button button-primary"
            disabled={
              turnstileUnavailable ||
              status === "submitting" ||
              status === "success"
            }
            type="submit"
          >
            {submitLabel}
          </Button>
        </div>
      </form>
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

import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Label } from "@ui-sdk/react/label";
import { Textarea } from "@ui-sdk/react/textarea";
import { Effect } from "effect";
import { ArrowUpRight } from "lucide-react";
import { useRef, useState } from "react";
import type { SubmitEvent } from "react";

import { PageOpening } from "@/components/page-opening";
import { profile } from "@/domain/profile";
import { submitContactMessage } from "@/features/contact/client";
import { validateContactForm } from "@/features/contact/form";
import type { ContactFieldError } from "@/features/contact/form";
import { socialMeta } from "@/features/social/meta";
import { loadTurnstileSitekey } from "@/server/functions/contact-turnstile-config";

type SubmissionStatus =
  | "idle"
  | "submitting"
  | "success"
  | "sentWithEdits"
  | "error";

const statusMessages: Record<SubmissionStatus, string> = {
  idle: "Messages go straight to my inbox.",
  submitting: "Sending your message.",
  success: "Thanks. I'll get back to you soon.",
  sentWithEdits:
    "Your earlier message was sent. Your latest edits haven't been sent.",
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
  const editRevision = useRef(0);

  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [error, setError] = useState<ContactFieldError>();

  const sendMessage = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submissionInProgress.current) {
      return;
    }

    if (turnstileUnavailable) {
      setStatus("error");

      return;
    }

    // A new attempt replaces the earlier notice, even if validation stops it.
    if (status === "sentWithEdits") {
      setStatus("idle");
    }

    const form = event.currentTarget;
    const result = validateContactForm(new FormData(form));
    setError(result.error);

    if (result.error) {
      const control = form.elements.namedItem(result.error.field);

      if (control instanceof HTMLElement) {
        control.focus();
      }

      return;
    }

    // Keep native email syntax checks after the shared field rules.
    if (!form.reportValidity()) {
      return;
    }

    submissionInProgress.current = true;
    setStatus("submitting");

    const sentRevision = editRevision.current;
    const submission = submitContactMessage(result.value, turnstileSitekey);

    const submit = async () => {
      const sent = await Effect.runPromise(submission);
      submissionInProgress.current = false;

      if (!sent) {
        setStatus("error");
      } else if (editRevision.current === sentRevision) {
        form.reset();
        setStatus("success");
      } else {
        // The draft changed while sending, so keep it and allow another send.
        setStatus("sentWithEdits");
      }
    };

    void submit();
  };

  const submitLabel = {
    idle: "Send message",
    submitting: "Sending",
    success: "Message sent",
    sentWithEdits: "Send message",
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
        noValidate
        onChange={(event) => {
          editRevision.current += 1;

          if (
            error &&
            event.target instanceof HTMLElement &&
            event.target.getAttribute("name") === error.field
          ) {
            setError(undefined);
          }

          // "sentWithEdits" stays until the next send, so typing can't hide it.
          if (status === "success" || status === "error") {
            setStatus("idle");
          }
        }}
        onSubmit={sendMessage}
      >
        <h2 className="m-0 text-section font-semibold" id="message-title">
          Leave a note
        </h2>
        <Label aria-hidden="true" className="hidden" htmlFor="company">
          Leave this field empty
          <Input autoComplete="off" id="company" name="company" tabIndex={-1} />
        </Label>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            className="grid content-start gap-1.5"
            invalid={error?.field === "name" || undefined}
          >
            <FieldLabel>Name</FieldLabel>
            <Input
              autoComplete="name"
              className="input"
              maxLength={120}
              name="name"
              required
            />
            <FieldError className="m-0 text-small text-muted">
              {error?.field === "name" ? error.message : undefined}
            </FieldError>
          </Field>
          <Field
            className="grid content-start gap-1.5"
            invalid={error?.field === "email" || undefined}
          >
            <FieldLabel>Email</FieldLabel>
            <Input
              autoComplete="email"
              className="input"
              maxLength={254}
              name="email"
              required
              type="email"
            />
            <FieldError className="m-0 text-small text-muted">
              {error?.field === "email" ? error.message : undefined}
            </FieldError>
          </Field>
        </div>
        <Field
          className="grid gap-1.5"
          invalid={error?.field === "message" || undefined}
        >
          <FieldLabel>Message</FieldLabel>
          <Textarea
            className="input min-h-40 resize-y"
            maxLength={5000}
            name="message"
            required
            rows={6}
          />
          <FieldError className="m-0 text-small text-muted">
            {error?.field === "message" ? error.message : undefined}
          </FieldError>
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
  loader: async () => await Effect.runPromise(loadTurnstileSitekey),
  component: ContactPage,
  head: () => ({
    meta: [
      { title: "Contact | Tito" },
      { content: "Get in touch with Tito.", name: "description" },
      ...socialMeta("Contact | Tito", "Get in touch with Tito."),
    ],
  }),
});

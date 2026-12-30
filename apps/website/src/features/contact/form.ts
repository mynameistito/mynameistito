import { Schema } from "effect";
import { Validation } from "effect/ui";

import { ContactMessageSchema } from "@/features/contact/message";
import type { ContactMessage } from "@/features/contact/message";

const { fields } = ContactMessageSchema;
const isText = Schema.is(Schema.String);

/** Inline error for the first visible field that needs attention. */
export interface ContactFieldError {
  readonly field: Exclude<keyof ContactMessage, "company">;
  readonly message: string;
}

const form = Validation.make({
  name: {
    required: "Enter your name.",
    rules: [[Schema.is(fields.name), "Use up to 120 characters."]],
  },
  email: {
    required: "Enter your email address.",
    rules: [
      [
        Schema.is(fields.email),
        "Enter a valid address, like name@example.com.",
      ],
    ],
  },
  message: {
    required: "Enter a message.",
    rules: [[Schema.is(fields.message), "Use up to 5,000 characters."]],
  },
  company: {},
});

/** Validate the current controls, including values supplied by autofill.
 * @param data - The form at submission time.
 * @returns The message to send or the first error to show and focus.
 */
export const validateContactForm = (data: FormData) => {
  const read = (key: keyof ContactMessage) => {
    const value = data.get(key);

    return isText(value) ? value : "";
  };

  const state = form.init({
    name: read("name"),
    email: read("email"),
    message: read("message"),
    company: read("company"),
  });

  const { name, email, message } = form.validate(form.submit(state)).fields;

  for (const [field, check] of [
    ["name", name],
    ["email", email],
    ["message", message],
  ] as const) {
    if (check._tag === "Invalid") {
      return { error: { field, message: check.errors[0] } };
    }
  }

  return { value: state.values };
};

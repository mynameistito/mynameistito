import { Schema } from "effect";
import { describe, expect, it } from "vitest";

import { validateContactForm } from "@/features/contact/form";
import { ContactMessageSchema } from "@/features/contact/message";

const message = {
  name: "Alex",
  email: "alex@example.com",
  message: "Hello from Hamilton.",
  company: "",
};

const formData = (values: typeof message) => {
  const data = new FormData();

  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }

  return data;
};

describe("contact form validation", () => {
  it("prompts for the first required field on a blank submission", () => {
    expect(validateContactForm(new FormData()).error).toStrictEqual({
      field: "name",
      message: "Enter your name.",
    });
  });

  it("keeps the message and the hidden field intact", () => {
    const values = { ...message, company: "Example" };

    expect(validateContactForm(formData(values))).toStrictEqual({
      value: values,
    });
  });

  it.each([
    ["email", "alex@localhost"],
    ["name", ""],
    ["message", "a".repeat(5001)],
  ] as const)(
    "identifies an invalid %s before verification",
    (field, value) => {
      const values = { ...message, [field]: value };

      expect(Schema.is(ContactMessageSchema)(values)).toBe(false);
      expect(validateContactForm(formData(values)).error?.field).toBe(field);
    }
  );
});

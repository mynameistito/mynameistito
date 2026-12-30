import { Link, createFileRoute } from "@tanstack/react-router";

const PrivacyPage = () => (
  <main className="pt-4 lg:pt-0">
    <div className="grid max-w-170 gap-6">
      <h1 className="m-0 text-title font-semibold">Privacy</h1>
      <div className="grid gap-5 text-name leading-article">
        <p className="m-0">
          This site uses Cloudflare Turnstile to verify site-wide visitor count
          requests, blog post view requests, and contact form submissions.
          Turnstile usually runs in the background and shows a challenge only
          when interaction is required. See the{" "}
          <a
            className="underline"
            href="https://www.cloudflare.com/turnstile-privacy-policy/"
            rel="noreferrer"
            target="_blank"
          >
            Cloudflare Turnstile Privacy Addendum
          </a>{" "}
          for information about how Cloudflare processes data for this service.
        </p>
        <p className="m-0">
          The site-wide visitor counter and blog post view counter use an
          HTTP-only cookie containing a random ID to distinguish returning
          visits and calculate counts. The cookie can remain in your browser for
          up to one year. Contact form submissions (name, email address, and
          message) are sent to my inbox through Resend.
        </p>
        <p className="m-0">
          For privacy questions, use the{" "}
          <Link className="underline" to="/contact">
            contact page
          </Link>
          .
        </p>
      </div>
    </div>
  </main>
);

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Privacy | Tito" },
      {
        content: "Privacy information for mynameistito.com.",
        name: "description",
      },
    ],
  }),
});

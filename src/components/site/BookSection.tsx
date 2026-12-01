"use client";
import type { UpcomingEventOption } from "@/lib/public-events";
import { EnquiryForm } from "./EnquiryForm";

const CONTACT_EMAIL = "yakshamitrarugermany@gmail.com";
const CONTACT_PHONE = "+49 176 3469 0281";

export function BookSection({
  upcomingEvents = [],
}: {
  upcomingEvents?: UpcomingEventOption[];
}) {
  return (
    <section
      id="booking"
      className="relative bg-forest-deep text-cream py-24 md:py-40 overflow-hidden"
    >
      {/* Decorative rays */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-225 h-225 rounded-full opacity-[0.08]"
        style={{
          background:
            "conic-gradient(from 0deg, var(--saffron), transparent 8%, var(--crimson) 16%, transparent 24%, var(--cream) 32%, transparent 40%, var(--saffron) 48%, transparent 56%)",
        }}
      />

      <div className="relative container-page grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
        <div className="lg:col-span-5">
          <div className="flex items-center gap-3 text-saffron">
            <span className="hairline bg-saffron" />
            <span className="eyebrow">Book · Enquire</span>
          </div>
          <h2 className="mt-6 font-serif text-[clamp(2rem,4.5vw,3.75rem)] leading-[1.02]">
            Bring Yakshagana
            <br />
            <span className="italic text-saffron">to your stage.</span>
          </h2>
          <p className="mt-8 text-cream/75 leading-relaxed max-w-md md:max-w-none lg:max-w-md">
            Theatres, festivals, universities, embassies and private hosts —
            share a few details and we will come back with programme options and
            a technical rider.
          </p>

          <dl className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6 md:gap-8 lg:gap-6 text-sm">
            <div>
              <dt className="eyebrow text-saffron/80">Enquiries</dt>
              <dd className="mt-2 font-serif text-xl text-cream">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="hover:text-saffron"
                >
                  {CONTACT_EMAIL}
                </a>
              </dd>
              <dd className="mt-2 font-serif text-xl text-cream">
                <a
                  href={`tel:${CONTACT_PHONE.replace(/\s/g, "")}`}
                  className="hover:text-saffron"
                >
                  Apurva Beleyur: {CONTACT_PHONE}
                </a>
              </dd>
            </div>
            <div>
              <dt className="eyebrow text-saffron/80">Registered seat</dt>
              <dd className="mt-2 text-base text-cream/80">
                Yakshamitraru Germany e.V. - Germany
              </dd>
            </div>
          </dl>
        </div>

        <EnquiryForm
          variant="home"
          emailTo={CONTACT_EMAIL}
          upcomingEvents={upcomingEvents}
          initialTopic="hosting"
        />
      </div>
    </section>
  );
}

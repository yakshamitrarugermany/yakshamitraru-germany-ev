"use client";
import { BrandCard } from "@/components/site/BrandCard";
import { FAQAccordion } from "@/components/site/FAQAccordion";

import type { InquiryTopic } from "@/app/contact/schema";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeader } from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import type { UpcomingEventOption } from "@/lib/public-events";
import { Mail, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  FiFacebook as Facebook,
  FiInstagram as Instagram,
  FiYoutube as Youtube,
} from "react-icons/fi";

const CONTACT = {
  email: "yakshamitrarugermany@gmail.com",
  phone: "+49 176 3469 0281",
  whatsapp: "+4917634690281", // digits only, no +
  address: "Yakshamitraru Germany e.V., Kulturstraße 12, 10115 Berlin, Germany",
  mapsQuery: "Kulturstraße 12, 10115 Berlin, Germany",
};

const FAQS: { q: string; a: string }[] = [
  {
    q: "What kind of venues do you perform at?",
    a: "Theatres, festivals, universities, embassies, museums and private hosts across Europe.",
  },
  {
    q: "How much notice do you need to book?",
    a: "The sooner the better! We recommend two to three months lead time. However, we can produce quite instantly as well.",
  },
  {
    q: "Do you provide the full technical setup?",
    a: "Yes — we supply costumes, headgear, instruments and a technical rider. Venues provide stage, lighting, sound and dressing rooms per the rider.",
  },
  {
    q: "In which languages do you perform?",
    a: "Yakshagana is majorly performed in Kannada. We offer English or German productions (Audio will be in Kannada, but dialogues in English or German). We also provide translations of synopses, subtitles and pre-show introductions for European audiences.",
  },
  {
    q: "Can you tailor a programme for our event?",
    a: "Absolutely. We regularly curate themed evenings — festivals of light, mythological cycles, or educational lecture-demonstrations.",
  },
  {
    q: "How are fees structured?",
    a: "Money is not the matter but the Art is! We share a transparent quote after understanding your event.",
  },
];

export default function ContactClient({
  upcomingEvents = [],
  initialTopic = "",
  initialEventId = "",
}: {
  upcomingEvents?: UpcomingEventOption[];
  initialTopic?: InquiryTopic | "";
  initialEventId?: string;
}) {
  const whatsappHref = `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
    "Hello Yakshamitraru — I'd like to enquire about a performance. Could you please let me know the good time to talk to you?",
  )}`;
  const askQuestionWhatsappHref = `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
    "Hello Yakshamitraru Germany,\n\nI have a question regarding...",
  )}`;

  return (
    <>
      {/* Hero */}
      <PageHero
        eyebrow="Contact · Book"
        title={
          <>
            Bring <em className="italic font-light">Yakshagana</em> to your
            stage.
          </>
        }
        lede={
          <>
            Backed with 45+ successful events across Europe, including{" "}
            <em className="italic">
              France, Switzerland, the Netherlands, Switzerland, Poland, Spain,
              Denmark, and Finland,
            </em>{" "}
            Yakshagana brings not only eye-catching costumes and powerful
            performance but also mesmerizing theatrical experience. <br />
            <br /> Be it theatres, festivals, cultural institutions,
            universities - We produce tailored production, made Just for You!
          </>
        }
        actions={
          <>
            <Button asChild variant="saffron" size="xl">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" />
                WhatsApp us
              </a>
            </Button>
            <Button asChild variant="outline-cream" size="xl">
              <Link href="#booking">Send enquiry</Link>
            </Button>
          </>
        }
      />

      {/* Contact info strip */}
      <Section tone="cream" size="sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 -mt-16 md:-mt-24 relative z-10">
          <InfoCard
            icon={<Mail className="h-5 w-5" />}
            label="Email"
            value={CONTACT.email}
            href={`mailto:${CONTACT.email}`}
          />
          <InfoCard
            icon={<Phone className="h-5 w-5" />}
            label="Apurva Beleyur"
            value={CONTACT.phone}
            href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}
          />
          <InfoCard
            icon={<MessageCircle className="h-5 w-5" />}
            label="WhatsApp"
            value="Chat with us"
            href={whatsappHref}
            accent
          />
        </div>
      </Section>

      {/* Booking form + Map */}
      <Section tone="cream" id="booking" size="sm">
        <div className="flex flex-col gap-10 lg:gap-12">
          {/* Form */}
          <div>
            <SectionHeader
              eyebrow="Booking form"
              title={
                <>
                  Tell us about your{" "}
                  <em className="italic font-light">enquiry.</em>
                </>
              }
              lede="The more you share, the sharper our response. We typically reply within two working days."
            />

            <div className="mt-8">
              <EnquiryForm
                key={`${initialTopic}-${initialEventId}`}
                variant="contact"
                emailTo={CONTACT.email}
                whatsappPhone={CONTACT.whatsapp}
                upcomingEvents={upcomingEvents}
                initialTopic={initialTopic}
                initialEventId={initialEventId}
              />
            </div>
          </div>
          {/* Banner */}
          <aside>
            <BrandCard
              variant="forest"
              className="p-6 md:p-8 lg:p-10 lg:flex lg:items-center lg:justify-between lg:gap-8"
            >
              <div className="lg:max-w-xl">
                <div className="eyebrow text-saffron">BLEND WITH THE TEAM</div>
                <h3 className="heading-lg mt-3 text-cream">
                  Behind the curtain + Happy Moment ={" "}
                  <em className="italic font-light">Our Productions</em>
                </h3>
                <p className="mt-3 text-cream/70 text-sm lg:text-base">
                  Rehearsal clips, tour diaries and premieres.
                </p>
              </div>
              <div className="mt-6 lg:mt-0 flex flex-wrap gap-3 shrink-0">
                <Social
                  href="https://www.instagram.com/yakshamitrarugermany_e.v?igsh=MXRpZHNjYzIwcnQ4ZA=="
                  icon={<Instagram className="h-4 w-4" />}
                  label="Instagram"
                />
                <Social
                  href="https://youtube.com/@yakshamitrarugermany?si=pyfkxbeGN3Z47Gra"
                  icon={<Youtube className="h-4 w-4" />}
                  label="YouTube"
                />
                <Social
                  href="https://www.facebook.com/yakshamitrarugermany"
                  icon={<Facebook className="h-4 w-4" />}
                  label="Facebook"
                />
                <Social
                  href={whatsappHref}
                  icon={<MessageCircle className="h-4 w-4" />}
                  label="WhatsApp"
                />
              </div>
            </BrandCard>
          </aside>
        </div>
      </Section>

      {/* FAQ */}
      <Section tone="muted" size="sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeader
              eyebrow="Frequently asked"
              title={
                <>
                  Everything you might{" "}
                  <em className="italic font-light">wonder.</em>
                </>
              }
              lede="Can't find your answer? Write to us and we will respond personally."
            />
            <div className="mt-8">
              <Button asChild variant="outline-ink" size="lg">
                <a
                  href={askQuestionWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Ask a question
                </a>
              </Button>
            </div>
          </div>
          <div className="lg:col-span-8">
            <FAQAccordion items={FAQS} variant="bold" />
          </div>
        </div>
      </Section>
    </>
  );
}

/* ---------- helpers ---------- */

function InfoCard({
  icon,
  label,
  value,
  href,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  href: string;
  accent?: boolean;
}) {
  return (
    <a
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
      className={`group flex items-center gap-5 rounded-2xl border p-6 md:p-7 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.35)] transition-all hover-lift ${
        accent
          ? "bg-forest-deep text-cream border-forest-deep"
          : "bg-cream text-foreground border-forest-deep/10 hover:border-forest-deep/40"
      }`}
    >
      <span
        className={`grid place-items-center h-12 w-12 rounded-full shrink-0 ${
          accent
            ? "bg-saffron text-forest-deep"
            : "bg-forest-deep/5 text-forest-deep ring-1 ring-forest-deep/10"
        }`}
      >
        {icon}
      </span>
      <span className="flex-1 min-w-0">
        <span
          className={`eyebrow block ${accent ? "text-saffron" : "text-crimson"}`}
        >
          {label}
        </span>
        <span className="mt-1 block font-serif text-xl leading-tight truncate">
          {value}
        </span>
      </span>
      <span
        aria-hidden
        className="text-lg opacity-60 group-hover:translate-x-1 transition-transform"
      >
        →
      </span>
    </a>
  );
}

function Social({
  href,
  icon,
  label,
}: {
  href: string;
  icon: ReactNode;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-cream/65 bg-transparent px-4 py-2 text-sm text-cream hover:bg-cream/15 hover:border-cream hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2 focus-visible:ring-offset-forest transition-colors"
    >
      {icon}
      {label}
    </a>
  );
}

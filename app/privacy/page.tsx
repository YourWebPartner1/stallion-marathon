import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { GA_ID } from "@/lib/analytics";
import { site, hasBookMyShow } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy Policy",
  description: "How Stallion Marathon uses the information you give when you book.",
};

const tools = [
  GA_ID && "Google Analytics",
  process.env.NEXT_PUBLIC_META_PIXEL_ID && "the Meta Pixel",
  process.env.NEXT_PUBLIC_CLARITY_ID && "Microsoft Clarity",
].filter(Boolean) as string[];

// DRAFT: written from the master document's list of booking details. Have legal counsel review before launch.
export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      word="Privacy"
      title="Privacy policy"
      intro="This explains what information we collect when you book and how we use it."
      updated="January 2027"
      summary={[
        "We collect only what we need to run your booking: who you are, how to reach you, and where to send your medal.",
        "Card and UPI details go straight to Cashfree; we never see them.",
        "Only our team can see your details, and we use them only for the event.",
        "Website forms are emailed to our team, and you get a copy.",
      ]}
      sections={[
        {
          heading: "What we collect",
          body: [
            "When you book we ask for your name, date of birth, gender, phone number, email, city, chosen distance, T-shirt size where applicable, delivery address for your medal and goodie bag, an emergency contact, your organisation's name if you are part of a Sector Challenge, and your acceptance of the participant waiver, with the time you accepted it.",
          ],
        },
        {
          heading: "How we use it",
          body: [
            "To manage your booking, deliver your medal and goodie bag, publish results, contact you about the event and reach your emergency contact if needed.",
            "If you start a booking and do not finish paying, we may email you once to help you finish it. Booked runners also get reminder emails before their run.",
          ],
        },
        {
          heading: "Forms and seat requests",
          body: [
            "The volunteer form opens WhatsApp with your answers, which you send to our team yourself. Our other forms, such as Schools & Colleges, public workshops and sponsorship, are emailed to our team inbox, and we email you a copy of what you sent. If email is not working, the form opens WhatsApp with your answers instead, which you send yourself. Seat requests from the runners' workshop cards are also sent on WhatsApp. This website does not store your form answers in a database. We use them only to contact you about what you asked for. WhatsApp's own privacy policy also applies when you use it.",
          ],
        },
        {
          heading: "Payments",
          body: [
            "Online payments on this website are processed by Cashfree Payments. Your card, UPI or bank details go straight to Cashfree and are never seen or stored by us. We receive the payment confirmation and the booking details you entered, to manage your place. Cashfree's own privacy policy also applies.",
            "When you book, online or by WhatsApp request, we keep the booking details you entered (name, contact details, date of birth, T-shirt size, delivery address, emergency contact) and, for online payments, the payment confirmation, in a secure database. Only our team can see them, behind a password, and we use them only to manage your place, deliveries and race-day arrangements.",
          ],
        },
        {
          heading: "Cookies, visit statistics and ads",
          body: [
            "When you first arrive from an ad, a shared link, a search engine or another website, we keep where you came from (for example \"instagram / ad / early-bird\" or \"google / search\") in a small cookie for 90 days and save it with your booking, so we know what brings runners. It never includes your name or contact details.",
            "Invite pages (/r/…) keep a cookie for 30 days so a booking can count for the runner who invited you. My Run keeps you signed in with a cookie for 30 days.",
            ...(tools.length
              ? [
                  `We use ${tools.join(", ").replace(/, ([^,]*)$/, " and $1")} to count visits and see which pages, buttons and ads work, such as which run people choose and when a booking is paid. They use cookies. We do not send them your name, email, phone number or booking page. Their own privacy policies apply.`,
                  ...(process.env.NEXT_PUBLIC_CLARITY_ID ? ["Microsoft Clarity also records how pages are used, such as clicks and scrolling. What you type into our forms is hidden from it."] : []),
                ]
              : []),
          ],
        },
        // Only once BookMyShow is a real booking option.
        ...(hasBookMyShow
          ? [{ heading: "Booking partners", body: ["If you book through BookMyShow, their own privacy policy also applies to the details you give them."] }]
          : []),
        {
          heading: "Contact",
          body: [`For questions about your information, call ${site.legalName} on ${site.phoneDisplay} or email ${site.email}.`],
        },
      ]}
    />
  );
}

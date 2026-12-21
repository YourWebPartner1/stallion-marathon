import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site, hasBookMyShow } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Terms",
  description: "Terms and conditions for Stallion Marathon, Chapter I.",
};

// DRAFT: the master document lists final terms wording as an open item. Have legal counsel review before launch.
export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      word="Terms"
      title="Terms & conditions"
      intro="These terms apply to every booking for Stallion Marathon, Chapter I: the Virtual Run and Race Day."
      updated="November 2026"
      summary={[
        "Book on this website with correct details; booking means you accept the participant waiver.",
        "Tickets are non-refundable.",
        "Virtual Run: 1 to 7 February 2027, anywhere. Medals and goodie bags are shipped to you.",
        "Race Day: Sunday 14 March 2027. Follow marshals and medical staff.",
        "Virtual Run winners get a prize, a trophy and a premium Race Day ticket.",
      ]}
      sections={[
        {
          heading: "Organiser",
          body: [`Stallion Marathon, Chapter I is organised by ${site.legalName}, which also takes all payments.`],
        },
        {
          heading: "Booking",
          body: [
            hasBookMyShow ? "Bookings are made on the official website or on BookMyShow. Both channels show the same event names, distances and prices." : "Bookings are made on the official website.",
            "By booking you confirm that the details you give are accurate and you accept the participant waiver.",
          ],
        },
        {
          heading: "Refunds",
          body: ["Tickets are non-refundable. See the Refund Policy for details."],
        },
        {
          heading: "Virtual Run",
          body: [
            "The Virtual Run is open from 1 to 7 February 2027. The date winners are announced will be shared before the run starts. Accepted proof of run and how winners are chosen will be published before the run starts.",
            "Medals and goodie bags are shipped to the delivery address you give when booking.",
          ],
        },
        {
          heading: "Race Day",
          body: [
            "Race Day takes place on Sunday 14 March 2027. Start times will be announced. Runners must follow the instructions of marshals and medical staff on race day.",
          ],
        },
        {
          heading: "Prizes and premium tickets",
          body: [
            "Virtual Run winners receive a prize, recognition, a trophy and a premium ticket to Race Day, valid for any race category they choose.",
          ],
        },
        {
          heading: "Contact",
          body: [`Questions about these terms: call ${site.phoneDisplay} or email ${site.email}.`],
        },
      ]}
    />
  );
}

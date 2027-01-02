import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import { BookEvent } from "@/components/book-event";
import { BookOptions } from "@/components/book-options";
import { priceNote } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/book/virtual-run" },
  title: "Book the Virtual Run, 1–7 February 2027",
  description: "Run 5 to 50 km anywhere in India, 1 to 7 February 2027. Medal and goodie bag sent to your home.",
};

export default function BookVirtualRunPage() {
  return (
    <>
      <Seo trail={[["Book Now", "/book"], ["Virtual Run", "/book/virtual-run"]]} />
      <BookEvent id="virtual-run" gift="Finisher’s medal and goodie bag sent to your home" bookTitle="Book your Virtual Run" note={`${priceNote} Tickets are non-refundable.`} more={{ href: "/virtual-run", label: "Read the Virtual Run rules" }}>
        <BookOptions run="virtual" />
      </BookEvent>
    </>
  );
}

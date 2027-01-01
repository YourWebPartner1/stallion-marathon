import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import { BookEvent } from "@/components/book-event";
import { BookOptions } from "@/components/book-options";
import { priceNote } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/book/marathon" },
  title: "Book Stallion Marathon, 14 March 2027",
  description: "Book Race Day at Gachibowli Stadium, Hyderabad, on 14 March 2027. Choose your package and distance, from a 1 km kids' run to 50 km.",
};

export default function BookMarathonPage() {
  return (
    <>
      <Seo trail={[["Book Now", "/book"], ["Stallion Marathon", "/book/marathon"]]} />
      <BookEvent id="marathon" bookTitle="Choose your package" note={`${priceNote} Tickets are non-refundable.`} more={{ href: "/categories", label: "See everything each package includes" }}>
        <BookOptions run="race" />
      </BookEvent>
    </>
  );
}

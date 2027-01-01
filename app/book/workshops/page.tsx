import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import { workshopsEvent } from "@/lib/structured-data";
import { BookEvent } from "@/components/book-event";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = {
  alternates: { canonical: "/book/workshops" },
  title: "Snake, Bird and Butterfly Workshops, Hyderabad",
  description: "Workshops in Hyderabad for everyone: snakes and reptiles, 1–7 February 2027, butterflies and birds, 20 March. ₹299 + GST. No race booking needed.",
};

export default function BookWorkshopsPage() {
  return (
    <>
      <Seo trail={[["Book Now", "/book"], ["Workshops for everyone", "/book/workshops"]]} event={workshopsEvent} />
      <BookEvent id="workshops" bookTitle="Reserve your seat" more={{ href: "/workshops", label: "Running the Marathon? See your workshops" }}>
        <RegisterForm kind="workshop" />
      </BookEvent>
    </>
  );
}

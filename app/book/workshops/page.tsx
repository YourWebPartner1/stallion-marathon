import type { Metadata } from "next";
import { BookEvent } from "@/components/book-event";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = {
  alternates: { canonical: "/book/workshops" },
  title: "Workshops for everyone, February and March",
  description: "Snakes and reptiles, 1–7 February 2027. Sparrows on 15 March, butterflies and birds on 20 March 2027. ₹299 + GST for the first, ₹200 + GST for each extra one. No race booking needed.",
};

export default function BookWorkshopsPage() {
  return (
    <BookEvent id="workshops" bookTitle="Reserve your seat" more={{ href: "/workshops", label: "Running the Marathon? See your workshops" }}>
      <RegisterForm kind="workshop" />
    </BookEvent>
  );
}

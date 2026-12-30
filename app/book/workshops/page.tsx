import type { Metadata } from "next";
import { BookEvent } from "@/components/book-event";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = {
  alternates: { canonical: "/book/workshops" },
  title: "Workshops for everyone, 1–7 February 2027",
  description: "Snake and reptile workshops and the Paw Memories workshop in Hyderabad. ₹299 + GST for the first, ₹200 + GST for each extra one. No race booking needed.",
};

export default function BookWorkshopsPage() {
  return (
    <BookEvent id="workshops" bookTitle="Reserve your seat" more={{ href: "/workshops", label: "Running the marathon? See your workshops" }}>
      <RegisterForm kind="workshop" />
    </BookEvent>
  );
}

import type { Metadata } from "next";
import { BookEvent } from "@/components/book-event";
import { RegisterForm } from "@/components/register-form";
import { PublicWorkshopTimes } from "@/components/public-workshop-times";

export const metadata: Metadata = {
  alternates: { canonical: "/book/workshops" },
  title: "Workshops for everyone, January and February 2027",
  description: "Public workshops on birds, butterflies, animal care and personal hygiene in Hyderabad. ₹299 per workshop. No race booking needed.",
};

export default function BookWorkshopsPage() {
  return (
    <BookEvent id="workshops" bookTitle="Reserve your seat" more={{ href: "/workshops", label: "See the workshops for runners" }}>
      <PublicWorkshopTimes />
      <RegisterForm kind="workshop" />
    </BookEvent>
  );
}

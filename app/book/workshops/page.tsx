import type { Metadata } from "next";
import { BookEvent } from "@/components/book-event";
import { RegisterForm } from "@/components/register-form";
import { PublicWorkshopTimes } from "@/components/public-workshop-times";

export const metadata: Metadata = {
  alternates: { canonical: "/book/workshops" },
  title: "Workshops for everyone, January and February 2027",
  description: "Public workshops on birds, butterflies, snakes and reptiles in Hyderabad. ₹299 + GST for the first, ₹200 + GST for each extra one. No race booking needed.",
};

export default function BookWorkshopsPage() {
  return (
    <BookEvent id="workshops" bookTitle="Reserve your seat" more={{ href: "/workshops", label: "See the workshops for runners" }}>
      <PublicWorkshopTimes />
      <RegisterForm kind="workshop" />
    </BookEvent>
  );
}

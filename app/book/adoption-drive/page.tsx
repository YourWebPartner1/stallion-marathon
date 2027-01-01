import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import { adoptionEvent } from "@/lib/structured-data";
import { BookEvent } from "@/components/book-event";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = {
  alternates: { canonical: "/book/adoption-drive" },
  title: "Pet Adoption Drive in Hyderabad, 14 March 2027",
  description: "An adoption drive for pets by all our partner NGOs, after Stallion Marathon at Gachibowli Stadium, Hyderabad, on 14 March 2027 at 4 pm.",
};

export default function BookAdoptionPage() {
  return (
    <>
      <Seo trail={[["Book Now", "/book"], ["Pet adoption drive", "/book/adoption-drive"]]} event={adoptionEvent} />
      <BookEvent id="adoption-drive" bookTitle="Tell us you’re coming" more={{ href: "/ngos", label: "Meet our partner NGOs" }}>
        <RegisterForm kind="adoption" />
      </BookEvent>
    </>
  );
}

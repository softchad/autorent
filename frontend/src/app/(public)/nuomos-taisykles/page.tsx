import type { Metadata } from "next";
import PublicPageShell from "@/app/components/public/PublicPageShell";
import RentalTermsContent from "@/app/components/public/RentalTermsContent";

export const metadata: Metadata = {
  title: "Nuomos taisyklės: AutoRent",
  description: "AutoRent automobilių nuomos sąlygos, draudimas ir atšaukimo tvarka.",
};

export default function RentalTermsPage() {
  return (
    <PublicPageShell>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="mb-3 text-3xl font-bold text-fg sm:text-4xl">Nuomos taisyklės</h1>
        <RentalTermsContent />
      </section>
    </PublicPageShell>
  );
}

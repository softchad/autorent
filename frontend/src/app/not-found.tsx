import Link from "next/link";
import PublicPageShell from "@/app/components/public/PublicPageShell";

export const metadata = { title: "Puslapis nerastas: AutoRent" };

export default function NotFound() {
  return (
    <PublicPageShell>
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-sm text-muted">404</p>
        <h1 className="mt-1 text-2xl font-bold text-fg">Puslapis nerastas</h1>
        <p className="mt-2 text-sm text-muted">Patikrinkite adresą arba grįžkite į pradžią.</p>
        <Link href="/" className="mt-6 inline-block rounded-lg bg-petrol px-4 py-2 text-sm font-medium text-white hover:bg-petrol-hover">Į pradžią</Link>
      </div>
    </PublicPageShell>
  );
}

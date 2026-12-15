import PageHeading from "@/components/PageHeading";
import Link from "next/link";
import SearchByImageForm from "@/components/SearchByImageForm";
import Icon from "@/components/Icon";

export default function BuscarPage() {
  return (
    <main className="app-main flex-1">
      <PageHeading>Buscar mi perrito</PageHeading>
      <SearchByImageForm />
      <Link href="/" className="back-link">
        <Icon name="back" /> Volver al inicio
      </Link>
    </main>
  );
}

import PageHeading from "@/components/PageHeading";
import Link from "next/link";
import ReportFoundDogForm from "@/components/ReportFoundDogForm";
import Icon from "@/components/Icon";

export default function ReportarPage() {
  return (
    <main className="app-main app-main--report flex-1">
      <PageHeading>Reportar un perrito encontrado</PageHeading>
      <ReportFoundDogForm />
      <Link href="/" className="back-link">
        <Icon name="back" /> Volver al inicio
      </Link>
    </main>
  );
}

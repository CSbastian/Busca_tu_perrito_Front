import PageHeading from "@/components/PageHeading";
import Link from "next/link";
import Icon from "@/components/Icon";
import ReportDetail from "@/components/ReportDetail";

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="app-main app-main--report flex-1">
      <Link href="/buscar" className="back-link back-link--leading">
        <Icon name="back" className="h-4 w-4" />
        Volver a buscar
      </Link>
      <PageHeading>Perrito encontrado</PageHeading>
      <ReportDetail key={id} id={id} />
    </main>
  );
}

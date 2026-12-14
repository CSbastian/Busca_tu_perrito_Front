import Link from "next/link";
import ActionCard from "@/components/ActionCard";
import Icon from "@/components/Icon";

export default function NotFound() {
  return (
    <main className="app-main flex-1">
      <h1 className="page-heading">No encontramos esta página</h1>
      <p className="page-intro">
        El enlace puede haber cambiado. Puedes seguir desde aquí.
      </p>
      <nav aria-label="Acciones principales" className="mt-8 grid gap-3">
        <ActionCard href="/buscar" title="Buscar mi perrito" primary />
        <ActionCard href="/reportar" title="Reportar un perrito encontrado" />
      </nav>
      <Link href="/" className="back-link">
        <Icon name="back" /> Volver al inicio
      </Link>
    </main>
  );
}

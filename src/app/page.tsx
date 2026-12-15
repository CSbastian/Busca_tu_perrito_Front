import Link from "next/link";
import Icon from "@/components/Icon";
import styles from "./home.module.css";

export default function HomePage() {
  return (
    <main className={`app-main app-main--home flex-1 ${styles.home}`}>
      <header className="text-center">
        <div aria-hidden="true" className={styles.trail}>
          {[-32, -17, 0, 17, 32].map((angle, index) => (
            <span
              key={angle}
              style={{
                rotate: `${angle}deg`,
                animationDelay: `${index * 105}ms`,
              }}
            >
              <Icon name="paw" className="size-full" />
            </span>
          ))}
        </div>
        <h1 className="page-heading">¿Cómo podemos ayudarte?</h1>
        <p className="page-intro">
          Busca con una foto o reporta un perrito encontrado.
        </p>
      </header>
      <nav
        aria-label="Acciones principales"
        className="mt-6 grid grid-cols-2 gap-3"
      >
        <Link href="/buscar" className={styles.search}>
          <span aria-hidden="true" />
          Buscar mi perrito
          <Icon name="arrow" className="size-6" />
        </Link>
        <Link href="/reportar" className={styles.report}>
          <span aria-hidden="true" />
          Encontré un perrito
          <Icon name="arrow" className="size-6" />
        </Link>
      </nav>
      <details className="home-help group mt-6 text-sm text-muted">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-ui border border-input-border bg-surface px-3 py-2 font-semibold text-ink transition-colors hover:border-accent hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent group-open:border-accent group-open:bg-soft sm:px-4 [&::-webkit-details-marker]:hidden">
          ¿Cómo funciona la búsqueda?
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5 shrink-0 text-accent motion-safe:transition-transform motion-safe:duration-200 group-open:rotate-180"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <p className="max-w-prose pt-3 leading-relaxed">
          Comparamos tu foto con los reportes de la comunidad y te mostramos los
          perritos más parecidos. Revisa sus rasgos y dónde los encontraron. El
          parecido por sí solo no confirma que sea tu perrito.
        </p>
      </details>
    </main>
  );
}

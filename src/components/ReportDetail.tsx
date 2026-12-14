"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { ApiError } from "@/services/api.client";
import { describeApiError } from "@/services/api-errors";
import { getReport } from "@/services/reports.api";
import type { ReportResponse } from "@/services/reports.api";

export default function ReportDetail({ id }: { id: string }) {
  const [attempt, setAttempt] = useState(0);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [error, setError] = useState<{
    missing: boolean;
    message: string;
  } | null>(null);
  const [imageUnavailable, setImageUnavailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getReport(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setReport(data);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          const missing =
            error instanceof ApiError &&
            (error.status === 404 || error.code === "report_not_found");
          setError({
            missing,
            message: missing
              ? "Revisa el enlace o busca otros reportes con una foto de tu perrito."
              : describeApiError(
                  error,
                  "Revisa tu conexión y vuelve a intentarlo.",
                ),
          });
        }
      });

    return () => controller.abort();
  }, [id, attempt]);

  if (error) {
    return (
      <section
        className="report-detail-state"
        aria-label="Error al cargar el reporte"
      >
        <h2 className="text-2xl">
          {error.missing
            ? "No encontramos este reporte"
            : "No pudimos cargar el reporte"}
        </h2>
        <p role="alert" className="mt-3 text-muted">
          {error.message}
        </p>
        {error.missing ? (
          <Link href="/buscar" className="button-primary mt-5 sm:max-w-fit">
            <Icon name="search" /> Buscar mi perrito
          </Link>
        ) : (
          <button
            type="button"
            className="button-secondary mt-5"
            onClick={() => {
              setError(null);
              setAttempt((value) => value + 1);
            }}
          >
            Reintentar
          </button>
        )}
      </section>
    );
  }
  if (!report) {
    return (
      <div className="report-detail-layout" aria-busy="true">
        <div
          className="aspect-[4/3] rounded-ui border border-line bg-surface"
          aria-hidden="true"
        />
        <p role="status" className="report-detail-content text-muted">
          Cargando reporte…
        </p>
      </div>
    );
  }

  const date = new Date(report.createdAt);
  return (
    <article className="report-detail-layout">
      <div
        className={`relative grid w-full place-items-center self-start rounded-ui border border-line bg-surface ${imageUnavailable ? "p-3" : "aspect-[4/3] overflow-hidden"}`}
      >
        {imageUnavailable ? (
          <div className="flex flex-wrap items-center justify-center gap-x-3">
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted"
            >
              <Icon name="camera" /> Foto no disponible
            </p>
            <button
              type="button"
              className="text-action"
              onClick={() => setImageUnavailable(false)}
            >
              Reintentar foto
            </button>
          </div>
        ) : (
          <Image
            src={report.imageUrl}
            alt="Foto del perrito encontrado"
            fill
            unoptimized
            loading="eager"
            onError={() => setImageUnavailable(true)}
            className="object-contain"
          />
        )}
      </div>

      <div className="report-detail-content grid min-w-0 content-start gap-4 [overflow-wrap:anywhere]">
        <section className="report-detail-section">
          <p className="mb-2 text-sm font-bold text-muted">
            Lugar del hallazgo
          </p>
          <h2 className="text-2xl leading-tight text-ink">
            <bdi>{report.location.trim() || "Lugar sin especificar"}</bdi>
          </h2>
          {Number.isFinite(date.getTime()) && (
            <p className="mt-2 text-sm text-muted">
              Publicado el{" "}
              <time dateTime={report.createdAt}>
                {date.toLocaleDateString("es-CL", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </time>
            </p>
          )}
        </section>
        <section className="report-detail-section">
          <h2 className="text-xl text-ink">Descripción</h2>
          <p className="mt-2 whitespace-pre-line">
            {report.description.trim() || "Sin descripción."}
          </p>
        </section>

        <section className="report-detail-section">
          <h2 className="text-xl text-ink">Contacto del reporte</h2>
          {report.contactName || report.contactPhone ? (
            <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2 [&>div]:min-w-0">
              {report.contactName ? (
                <div>
                  <dt className="text-sm font-bold text-muted">Nombre</dt>
                  <dd>
                    <bdi>{report.contactName}</bdi>
                  </dd>
                </div>
              ) : null}
              {report.contactPhone ? (
                <div>
                  <dt className="text-sm font-bold text-muted">Teléfono</dt>
                  <dd>{report.contactPhone}</dd>
                </div>
              ) : null}
            </dl>
          ) : (
            <p className="mt-2 text-muted">
              Este reporte no incluye datos de contacto.
            </p>
          )}
          {report.contactPhone ? (
            <a
              href={`tel:${report.contactPhone.replace(/[^+0-9]/g, "")}`}
              className="button-primary report-contact-call"
              aria-label={`Llamar al contacto: ${report.contactPhone}`}
            >
              <Icon name="phone" /> Llamar al contacto
            </a>
          ) : (
            <>
              {report.contactName && (
                <p className="mt-2 text-muted">
                  Este reporte no incluye teléfono.
                </p>
              )}
              <Link href="/buscar" className="text-action mt-2">
                Buscar otros reportes
              </Link>
            </>
          )}
        </section>
      </div>
    </article>
  );
}

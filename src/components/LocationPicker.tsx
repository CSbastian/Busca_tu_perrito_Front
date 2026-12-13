"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState } from "react";
import type { Coordinates } from "@/types/location";

const LocationMap = dynamic(() => import("./LocationMap"), {
  ssr: false,
  loading: () => (
    <p role="status" className="location-map grid place-items-center">
      Cargando mapa…
    </p>
  ),
});

export default function LocationPicker({
  value,
  onChange,
  disabled = false,
  onReportActivity,
}: {
  value: Coordinates | null;
  onChange: (point: Coordinates | null) => void;
  disabled?: boolean;
  onReportActivity?: (state: "idle" | "locating" | "editing") => void;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Coordinates | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef(0);
  const chooseButtonRef = useRef<HTMLButtonElement>(null);
  const activity = isLocating ? "locating" : open ? "editing" : "idle";
  const reviewing =
    !!onReportActivity &&
    open &&
    value !== null &&
    draft?.latitude === value.latitude &&
    draft.longitude === value.longitude;

  useEffect(() => {
    onReportActivity?.(activity);
  }, [activity, onReportActivity]);

  useEffect(
    () => () => {
      requestRef.current += 1;
    },
    [],
  );

  function openMap() {
    requestRef.current += 1;
    setIsLocating(false);
    setError("");
    setDraft(value);
    setOpen(true);
  }

  function locate() {
    if (isLocating) return;
    setError("");
    if (!window.isSecureContext || !navigator.geolocation) {
      setError(
        "La ubicación no está disponible. Puedes elegir el punto en el mapa.",
      );
      return;
    }
    const request = ++requestRef.current;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== requestRef.current) return;
        setDraft({ latitude: coords.latitude, longitude: coords.longitude });
        setOpen(true);
        setIsLocating(false);
      },
      ({ code }) => {
        if (request !== requestRef.current) return;
        setIsLocating(false);
        setError(
          code === 1
            ? "No se autorizó el acceso a la ubicación. Puedes elegir el punto en el mapa."
            : "No pudimos detectar tu ubicación. Reintenta o elige el punto en el mapa.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  function closeMap() {
    requestRef.current += 1;
    setIsLocating(false);
    setOpen(false);
    chooseButtonRef.current?.focus();
  }

  return (
    <fieldset
      disabled={disabled}
      className={onReportActivity ? "mt-2 min-w-0" : "mt-3 min-w-0"}
      inert={disabled}
    >
      {onReportActivity ? (
        <legend className="mb-1 w-full">
          <span className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="font-semibold">
              Punto del hallazgo{" "}
              <span className="text-sm font-normal text-muted">
                (obligatorio)
              </span>
            </span>
            <span
              role="status"
              className={`inline-flex items-center gap-1 text-sm font-semibold ${!open && !value ? "text-muted" : "text-accent-hover"}`}
            >
              {value && !open && !isLocating && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m2.5 8 3.5 3.5 7.5-7.5" />
                </svg>
              )}
              {isLocating
                ? "Detectando…"
                : reviewing
                  ? "En revisión"
                  : open
                    ? "Por confirmar"
                    : value
                      ? "Confirmado"
                      : "Pendiente"}
            </span>
          </span>
        </legend>
      ) : (
        <legend className="sr-only">Ubicación geográfica</legend>
      )}
      <div className="location-actions flex flex-wrap gap-2">
        <button
          type="button"
          onClick={locate}
          disabled={isLocating}
          className="button-secondary"
        >
          {isLocating ? "Detectando…" : "Usar mi ubicación"}
        </button>
        <button
          ref={chooseButtonRef}
          type="button"
          onClick={onReportActivity && open ? closeMap : openMap}
          aria-expanded={open}
          aria-controls={panelId}
          className="button-secondary"
        >
          {onReportActivity && open
            ? "Cerrar mapa"
            : value
              ? onReportActivity
                ? "Ver o cambiar punto"
                : "Cambiar punto"
              : "Elegir en el mapa"}
        </button>
      </div>
      {isLocating && !onReportActivity ? (
        <p role="status" className="mt-2 text-sm text-muted">
          Detectando tu ubicación…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {value && !onReportActivity ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-4">
          <p role="status" className="text-sm text-muted">
            Punto confirmado · {value.latitude.toFixed(5)},{" "}
            {value.longitude.toFixed(5)}
          </p>
          <button
            type="button"
            className="text-action"
            onClick={() => {
              closeMap();
              onChange(null);
            }}
          >
            Quitar punto
          </button>
        </div>
      ) : null}
      {open ? (
        <div
          id={panelId}
          className="mt-3 rounded-ui border border-line bg-surface p-3"
        >
          <p className="mb-3 text-sm text-muted">
            {reviewing
              ? "Este es el punto confirmado. Para cambiarlo, mueve el marcador o selecciona otro lugar."
              : onReportActivity
                ? "Marca dónde encontraste al perrito. Comprueba el marcador y confirma el punto."
                : "Haz clic en el lugar o mueve el marcador. Confirma el punto para usarlo."}
          </p>
          <LocationMap value={draft} onSelect={setDraft} />
          <div
            className={
              onReportActivity
                ? "mt-3 flex flex-wrap items-center gap-x-4 gap-y-1"
                : "mt-3 flex flex-wrap gap-3"
            }
          >
            {reviewing ? (
              <button
                type="button"
                className="button-secondary"
                onClick={closeMap}
              >
                Listo
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!draft || isLocating}
                  className={
                    onReportActivity
                      ? "button-primary sm:max-w-fit"
                      : "button-secondary"
                  }
                  onClick={() => {
                    onChange(draft);
                    closeMap();
                  }}
                >
                  Confirmar punto
                </button>
                <button
                  type="button"
                  className="text-action"
                  onClick={closeMap}
                >
                  Cancelar
                </button>
              </>
            )}
            {onReportActivity && value && (
              <button
                type="button"
                className="text-action"
                onClick={() => {
                  closeMap();
                  onChange(null);
                }}
              >
                Quitar punto
              </button>
            )}
          </div>
        </div>
      ) : null}
    </fieldset>
  );
}

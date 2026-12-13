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
}: {
  value: Coordinates | null;
  onChange: (point: Coordinates | null) => void;
  disabled?: boolean;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Coordinates | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef(0);
  const chooseButtonRef = useRef<HTMLButtonElement>(null);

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
    <fieldset disabled={disabled} className="mt-3 min-w-0" inert={disabled}>
      <legend className="sr-only">Ubicación geográfica</legend>
      <div className="flex flex-wrap gap-3">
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
          onClick={openMap}
          aria-expanded={open}
          aria-controls={panelId}
          className="button-secondary"
        >
          {value ? "Cambiar punto en el mapa" : "Elegir en el mapa"}
        </button>
      </div>
      {isLocating ? (
        <p role="status" className="mt-2 text-sm text-muted">
          Detectando tu ubicación…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {value ? (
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
            Haz clic en el lugar o mueve el marcador. Confirma el punto para
            usarlo.
          </p>
          <LocationMap value={draft} onSelect={setDraft} />
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!draft || isLocating}
              className="button-secondary"
              onClick={() => {
                onChange(draft);
                closeMap();
              }}
            >
              Confirmar punto
            </button>
            <button type="button" className="text-action" onClick={closeMap}>
              Cancelar
            </button>
          </div>
        </div>
      ) : null}
    </fieldset>
  );
}

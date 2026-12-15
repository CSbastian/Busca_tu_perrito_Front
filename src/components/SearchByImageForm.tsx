"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import AnimatedSection from "@/components/AnimatedSection";
import LocationPicker from "@/components/LocationPicker";
import { useSearchForm } from "@/hooks/useSearchForm";
import { acceptedImageTypes } from "@/validation/image.validation";

import type { BoundingBox } from "@/services/searches.api";

function DogCropThumbnail({
  imageUrl,
  bbox,
  label,
}: {
  imageUrl: string;
  bbox: BoundingBox | null;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const size = 96;
      canvas.width = size;
      canvas.height = size;
      ctx.clearRect(0, 0, size, size);

      const [x1, y1, x2, y2] = bbox ?? [
        0,
        0,
        img.naturalWidth,
        img.naturalHeight,
      ];
      const sw = Math.max(1, x2 - x1);
      const sh = Math.max(1, y2 - y1);
      const scale = Math.min(size / sw, size / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (size - dw) / 2;
      const dy = (size - dh) / 2;
      ctx.drawImage(img, x1, y1, sw, sh, dx, dy, dw, dh);
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl, bbox]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={label}
      className="h-20 w-20 rounded-ui bg-soft object-contain"
    />
  );
}

function MatchPhoto({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  const size = "h-24 w-full rounded-ui sm:h-28";
  return failed ? (
    <span
      className={`${size} grid place-items-center bg-soft p-2 text-center text-sm text-muted`}
    >
      Foto no disponible
    </span>
  ) : (
    <img
      src={src}
      alt="Foto del perrito reportado"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${size} bg-surface object-contain`}
    />
  );
}

export default function SearchByImageForm() {
  const [showFilters, setShowFilters] = useState(false);
  const {
    dogs,
    selected,
    selectDog,
    wholePhoto,
    inputRef,
    fileName,
    previewUrl,
    isImageReady,
    checkingPhoto,
    error,
    imageError,
    isSearching,
    matches,
    coordinates,
    radiusKm,
    handleCoordinatesChange,
    handleRadiusChange,
    handleSubmit,
    handleFileChange,
    handleImageLoad,
    handleImageError,
    handleRemoveImage,
  } = useSearchForm();

  const filterButton = useRef<HTMLButtonElement>(null);
  const filterPanel = useRef<HTMLDivElement>(null);
  const centerHelp = useRef<HTMLParagraphElement>(null);
  const [reusedCenter, setReusedCenter] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const picker = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (dogs) picker.current?.focus();
  }, [dogs]);
  const needsCenter = radiusKm !== null && !coordinates;

  function selectRadius(radius: number | null) {
    setReusedCenter(radius !== null && coordinates !== null);
    handleRadiusChange(radius);
  }

  function chooseCenter() {
    setShowFilters(true);
    requestAnimationFrame(async () => {
      const panel = filterPanel.current;
      const help = centerHelp.current;
      if (!panel || !help || panel.inert) return;
      help.focus({ preventScroll: true });
      // Wait for the expanded layout before positioning the location controls.
      await Promise.allSettled(
        panel.getAnimations().map((motion) => motion.finished),
      );
      if (document.activeElement === help && !panel.inert) {
        help.scrollIntoView({ block: "center" });
      }
    });
  }

  useEffect(() => {
    if (imageError) inputRef.current?.focus();
    else if (error) errorRef.current?.focus();
  }, [error, imageError, inputRef]);

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={isSearching || checkingPhoto}
      className="btp-form [overflow-wrap:anywhere]"
    >
      <AnimatedSection>
        <div className="upload-area">
          <div
            className={`pointer-events-none grid w-full min-w-0 items-center gap-2 ${previewUrl ? "sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-6 sm:text-left" : ""}`}
          >
            {previewUrl ? (
              <img
                key={previewUrl}
                src={previewUrl}
                alt=""
                onLoad={handleImageLoad}
                onError={handleImageError}
                className="h-44 w-full rounded-ui object-contain sm:row-span-3 sm:h-36"
              />
            ) : (
              <Icon
                name="upload"
                className="h-8 w-8 justify-self-center text-accent"
              />
            )}
            <label htmlFor="search-image" className="font-bold text-accent">
              {fileName !== null ? "Cambiar foto" : "Seleccionar foto"}
            </label>
            <span id="image-help" className="text-sm text-muted">
              {!previewUrl && (
                <span className="mb-1 block text-balance">
                  Elige una foto con buena luz y rasgos claros.
                </span>
              )}
              JPG, PNG o WebP · Máx. 5 MB
            </span>
            {fileName !== null ? (
              <span className="min-w-0 [overflow-wrap:anywhere] text-sm text-muted">
                <bdi>{fileName}</bdi>
              </span>
            ) : null}
          </div>
          <input
            ref={inputRef}
            id="search-image"
            name="image"
            type="file"
            accept={acceptedImageTypes.join(",")}
            onChange={handleFileChange}
            disabled={isSearching}
            aria-describedby={`image-help${imageError ? " search-image-error" : ""}`}
            aria-invalid={imageError ? true : undefined}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
        </div>

        {fileName !== null && previewUrl ? (
          <button
            type="button"
            disabled={isSearching}
            onClick={handleRemoveImage}
            className="text-action mt-1"
          >
            Quitar foto
          </button>
        ) : null}

        {imageError ? (
          <p
            id="search-image-error"
            role="alert"
            className="mt-4 text-sm text-red-700"
          >
            {imageError}
          </p>
        ) : null}
      </AnimatedSection>
      <div className="mt-4">
        <button
          type="button"
          ref={filterButton}
          aria-expanded={showFilters}
          aria-controls="search-geographic-filter"
          disabled={isSearching}
          onClick={() => setShowFilters((shown) => !shown)}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-ui border border-input-border bg-surface px-3 text-left text-sm transition-colors duration-150 enabled:hover:border-accent enabled:hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60 aria-expanded:border-accent aria-expanded:bg-soft sm:px-4"
        >
          <span className="font-semibold text-ink">Ubicación y radio</span>
          <span
            className={`ml-auto text-right ${radiusKm === null ? "text-muted" : "font-semibold text-accent-hover"}`}
          >
            {radiusKm === null ? "Sin filtro" : `${radiusKm} km`}
            {radiusKm !== null &&
              (reusedCenter || (needsCenter && !showFilters)) && (
                <span className="block text-xs font-normal sm:inline sm:text-sm">
                  <span className="hidden sm:inline"> · </span>
                  {needsCenter ? "Falta el centro" : "Mismo punto"}
                </span>
              )}
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`size-5 shrink-0 text-accent motion-safe:transition-transform motion-safe:duration-200 ${showFilters ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div
          id="search-geographic-filter"
          ref={filterPanel}
          inert={!showFilters}
          className={`grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-250 motion-safe:ease-out ${showFilters ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-clip [overflow-clip-margin:6px]">
            <div className="pt-4">
              <fieldset disabled={isSearching}>
                <legend className="text-sm font-semibold">
                  Radio de búsqueda
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-2 min-[400px]:grid-cols-4 sm:grid-cols-5">
                  {[null, 2, 5, 10, 20].map((radius) => (
                    <label
                      key={radius ?? "all"}
                      className={`flex min-h-11 cursor-pointer items-center justify-center rounded-ui border px-1 text-center text-sm first:col-span-full sm:first:col-span-1 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${radiusKm === radius ? "border-accent bg-soft font-semibold text-accent-hover inset-ring-1 inset-ring-accent" : "border-input-border bg-surface text-ink hover:border-accent hover:bg-soft"}`}
                    >
                      <input
                        type="radio"
                        name="radiusSelection"
                        value={radius ?? "all"}
                        checked={radiusKm === radius}
                        onChange={() => selectRadius(radius)}
                        className="sr-only"
                      />
                      {radius === null ? "Sin filtro" : `${radius} km`}
                    </label>
                  ))}
                </div>
              </fieldset>
              <p
                ref={centerHelp}
                tabIndex={-1}
                className="mt-3 scroll-mt-4 rounded-ui text-sm text-pretty text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {radiusKm === null
                  ? "Se incluyen todos los reportes, incluso los que no tienen ubicación."
                  : coordinates
                    ? "Solo verás reportes con ubicación confirmada dentro del radio elegido."
                    : "Usa tu ubicación o confirma un punto en el mapa para buscar dentro de ese radio."}
              </p>
              <AnimatedSection>
                {radiusKm !== null ? (
                  <LocationPicker
                    value={coordinates}
                    onChange={(point) => {
                      setReusedCenter(false);
                      handleCoordinatesChange(point);
                    }}
                    disabled={isSearching}
                  />
                ) : null}
              </AnimatedSection>
            </div>
          </div>
        </div>
      </div>

      {dogs && previewUrl && (
        <fieldset
          ref={picker}
          tabIndex={-1}
          disabled={isSearching || checkingPhoto || needsCenter}
          className="mt-6 min-w-0 rounded-ui border border-input-border p-4"
        >
          <legend className="px-2 font-bold">
            ¿Qué perrito quieres buscar?
          </legend>
          <p className="text-sm text-muted">
            {needsCenter
              ? "Elige el centro del radio antes de seleccionar."
              : "Selecciona una foto para buscar ese perrito."}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            {dogs.map((dog, i) => (
              <button
                key={dog.detectionIndex}
                type="button"
                aria-pressed={selected === dog}
                onClick={() => selectDog(dog)}
                className="flex flex-col items-center gap-2 rounded-ui border border-input-border bg-surface p-2 text-sm font-semibold hover:border-accent aria-pressed:border-accent aria-pressed:bg-soft aria-pressed:text-accent disabled:opacity-60"
              >
                <DogCropThumbnail
                  imageUrl={previewUrl}
                  bbox={dog.bbox}
                  label=""
                />
                Perrito {i + 1}
                {selected === dog ? " ✓" : ""}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {wholePhoto && matches && (
        <p role="status" className="mt-4 rounded-ui bg-soft p-3 text-sm">
          No detectamos un perro con claridad. Comparamos la foto completa.
          Prueba con otra donde se distinga mejor.
        </p>
      )}
      <div className="mt-6 grid items-center gap-2 sm:grid-cols-[1fr_auto] sm:gap-6">
        <p className="text-sm text-muted">
          La foto se enviará para compararla con los reportes.
        </p>
        <button
          type={needsCenter ? "button" : "submit"}
          onClick={needsCenter ? chooseCenter : undefined}
          disabled={
            checkingPhoto ||
            isSearching ||
            (!needsCenter && (!isImageReady || (!!dogs && !selected)))
          }
          className="button-primary sm:min-w-40"
        >
          {!needsCenter && <Icon name="search" />}
          {checkingPhoto
            ? "Revisando…"
            : needsCenter
              ? "Elegir centro"
              : isSearching
                ? "Buscando…"
                : "Buscar"}
        </button>
      </div>
      {error ? (
        <p
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="mt-4 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}
      <div role="status" aria-live="polite" className="form-feedback">
        {isSearching ? "Comparando la foto con los reportes…" : null}
        {matches?.length === 0
          ? radiusKm === null
            ? "No encontramos coincidencias. Prueba con una foto donde se distingan el pelaje y la cara."
            : "No encontramos coincidencias en ese radio. Quita el filtro y vuelve a buscar en todos los reportes."
          : null}
        {matches && matches.length > 0
          ? matches.length === 1
            ? "Encontramos una posible coincidencia."
            : `Encontramos ${matches.length} posibles coincidencias.`
          : null}
      </div>
      {matches?.length === 0 ? (
        <div className="mt-2 flex flex-wrap gap-x-4">
          {radiusKm !== null && (
            <button
              type="button"
              className="text-action"
              onClick={() => {
                selectRadius(null);
                filterButton.current?.focus();
              }}
            >
              Quitar filtro de ubicación
            </button>
          )}
          <button
            type="button"
            className="text-action"
            onClick={() => inputRef.current?.click()}
          >
            Elegir otra foto
          </button>
        </div>
      ) : null}
      {matches && matches.length > 0 ? (
        <p className="mt-4 text-sm text-muted">
          {matches.length > 1 && "Primero verás los perritos más parecidos. "}
          Revisa los rasgos y el lugar del hallazgo. Una coincidencia no
          confirma que sea tu perrito.
        </p>
      ) : null}
      {matches && matches.length > 0 ? (
        <ol
          className="search-results mt-4 divide-y divide-line"
          aria-label="Posibles coincidencias"
        >
          {matches.map((match, index) => (
            <li
              key={match.id}
              className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 py-4 first:pt-0 sm:grid-cols-[9rem_minmax(0,1fr)]"
            >
              <MatchPhoto src={match.imageUrl} />
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="font-semibold">
                  <bdi>{match.location.trim() || "Lugar sin especificar"}</bdi>
                </p>
                <Link
                  className="text-action"
                  href={`/reportes/${encodeURIComponent(match.id)}`}
                >
                  Ver reporte
                  <span className="sr-only">
                    {" "}
                    {index + 1} de {matches.length}
                  </span>
                </Link>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </form>
  );
}

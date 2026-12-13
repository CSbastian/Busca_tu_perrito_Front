"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/Icon";
import LocationPicker from "@/components/LocationPicker";
import { useSearchForm } from "@/hooks/useSearchForm";
import { acceptedImageTypes } from "@/validation/image.validation";

export default function SearchByImageForm() {
  const [showFilters, setShowFilters] = useState(false);
  const {
    inputRef,
    fileName,
    previewUrl,
    isImageReady,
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

  return (
    <form onSubmit={handleSubmit} aria-busy={isSearching} className="btp-form">
      <label htmlFor="search-image" className="block font-semibold">
        Foto de tu perrito
      </label>
      <div className="upload-area search-upload-area mt-3">
        <div
          aria-hidden="true"
          className="pointer-events-none flex flex-col items-center gap-2"
        >
          {previewUrl ? (
            <img
              key={previewUrl}
              src={previewUrl}
              alt=""
              onLoad={handleImageLoad}
              onError={handleImageError}
              className="h-44 w-full rounded-ui object-contain"
            />
          ) : (
            <Icon name="upload" className="mb-2 h-8 w-8 text-accent" />
          )}
          <span className="inline-flex min-h-11 items-center rounded-ui border border-line bg-surface px-4 py-2 font-bold text-accent">
            {fileName !== null ? "Cambiar foto" : "Seleccionar foto"}
          </span>
          {fileName !== null ? (
            <span className="max-w-full break-all text-sm text-muted">
              {fileName}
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

      <p id="image-help" className="mt-2 text-sm text-muted">
        JPG, PNG o WebP · Máx. 5 MB
      </p>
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

      <div className="mt-4">
        <button
          type="button"
          aria-expanded={showFilters}
          aria-controls="search-geographic-filter"
          disabled={isSearching}
          onClick={() => setShowFilters((shown) => !shown)}
          className="inline-flex min-h-11 items-center gap-2 rounded-ui text-sm text-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <Icon
            name="arrow"
            className={`h-4 w-4 ${showFilters ? "-rotate-90" : "rotate-90"}`}
          />
          <span className="underline underline-offset-4">
            Ubicación y radio
          </span>
          <span>{radiusKm === null ? "· Sin filtro" : `· ${radiusKm} km`}</span>
        </button>
        <div
          id="search-geographic-filter"
          hidden={!showFilters}
          className="mt-2 border-t border-line pt-4"
        >
          <fieldset disabled={isSearching}>
            <legend className="text-sm font-semibold">Radio de búsqueda</legend>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {[null, 2, 5, 10, 20].map((radius) => (
                <label
                  key={radius ?? "all"}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-ui border px-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${radiusKm === radius ? "border-accent bg-soft font-semibold text-accent-hover" : "border-input-border bg-surface text-ink"}`}
                >
                  <input
                    type="radio"
                    name="radiusSelection"
                    value={radius ?? "all"}
                    checked={radiusKm === radius}
                    onChange={() => handleRadiusChange(radius)}
                    className="sr-only"
                  />
                  {radius === null ? "Sin filtro" : `${radius} km`}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="mt-3 text-sm text-muted">
            {radiusKm === null
              ? "Se buscará en todos los reportes, incluidos los que no tienen un punto en el mapa."
              : "Elige el centro de búsqueda. Solo se incluirán reportes con un punto confirmado dentro del radio."}
          </p>
          {radiusKm !== null ? (
            <LocationPicker
              value={coordinates}
              onChange={handleCoordinatesChange}
              disabled={isSearching}
            />
          ) : null}
        </div>
      </div>

      <p className="mt-6 text-sm text-muted">
        La foto se enviará para compararla con los reportes.
      </p>
      <button
        type="submit"
        disabled={fileName === null || !isImageReady || isSearching}
        className="button-primary mt-4"
      >
        <Icon name="search" /> {isSearching ? "Buscando…" : "Buscar"}
      </button>
      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <div role="status" aria-live="polite" className="form-feedback">
        {isSearching ? "Comparando la foto con los reportes…" : null}
        {matches?.length === 0
          ? "No encontramos candidatos para esta búsqueda. Prueba con otra foto clara de tu perrito."
          : null}
        {matches && matches.length > 0
          ? `Posibles coincidencias: ${matches.length}.`
          : null}
      </div>
      {matches?.length === 0 ? (
        <button
          type="button"
          className="text-action mt-2"
          onClick={() => inputRef.current?.click()}
        >
          Elegir otra foto
        </button>
      ) : null}
      {matches && matches.length > 0 ? (
        <p className="mt-4 text-sm text-muted">
          Los candidatos están ordenados por parecido con tu foto. Revisa sus
          características y el lugar del hallazgo. Una coincidencia no confirma
          que sea tu perrito.
        </p>
      ) : null}
      {matches && matches.length > 0 ? (
        <ol className="mt-4 grid gap-4" aria-label="Posibles coincidencias">
          {matches.map((match) => (
            <li
              key={match.id}
              className="grid items-center gap-4 rounded-ui border border-line p-4 sm:grid-cols-[9rem_minmax(0,1fr)]"
            >
              <img
                src={match.imageUrl}
                alt="Foto del perrito reportado"
                className="h-40 w-full rounded-ui bg-surface object-contain sm:h-28"
              />
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="font-semibold">{match.location}</p>
                <Link
                  className="text-action"
                  href={`/reportes/${encodeURIComponent(match.id)}`}
                >
                  Ver reporte
                </Link>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </form>
  );
}

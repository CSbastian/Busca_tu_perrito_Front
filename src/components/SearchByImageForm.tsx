"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { searchByImageDetections } from "@/services/search.service";
import type { SearchMatch, SearchResult } from "@/services/search.service";
import Icon from "@/components/Icon";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxFileSize = 5 * 1024 * 1024;
const radiusOptions = [2, 5, 10, 20];
const breedOptions = ["Golden Retriever", "Labrador", "Beagle", "Poodle", "Mestizo / Cruce", "Otra"];

function DogCropThumbnail({
  imageUrl,
  bbox,
  label,
}: {
  imageUrl: string;
  bbox: [number, number, number, number] | null;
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

      const [x1, y1, x2, y2] = bbox ?? [0, 0, img.naturalWidth, img.naturalHeight];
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

export default function SearchByImageForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isImageReady, setIsImageReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [selectedDetectionIndex, setSelectedDetectionIndex] = useState<number | null>(null);
  const [radiusKm, setRadiusKm] = useState(5);
  const [breed, setBreed] = useState("");

  useEffect(() => {
    if (!file) return;

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function clearImage(resetInput = true) {
    setFile(null);
    setPreviewUrl(null);
    setIsImageReady(false);
    setSearchResult(null);
    setSelectedDetectionIndex(null);
    if (resetInput && inputRef.current) inputRef.current.value = "";
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;

    clearImage(false);
    setError(null);

    if (!allowedTypes.includes(selected.type)) {
      event.target.value = "";
      setError("Selecciona una imagen JPG, PNG o WebP.");
      return;
    }
    if (selected.size === 0 || selected.size > maxFileSize) {
      event.target.value = "";
      setError("La imagen debe tener contenido y pesar como máximo 5 MB.");
      return;
    }

    setFile(selected);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSearching) return;
    if (!file || !isImageReady) {
      setError("Selecciona una imagen válida antes de buscar.");
      return;
    }

    setIsSearching(true);
    setError(null);
    setSearchResult(null);
    setSelectedDetectionIndex(null);
    try {
      const result = await searchByImageDetections(file, { radiusKm, breed: breed || null });
      setSearchResult(result);
      if (result.detections.length > 1) {
        setSelectedDetectionIndex(result.detections[0].detectionIndex);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No pudimos realizar la búsqueda. Inténtalo de nuevo.";
      setError(msg);
    } finally {
      setIsSearching(false);
    }
  }

  const detections = searchResult?.detections ?? [];
  const hasMultipleDogs = detections.length > 1;
  // Sin bbox, la IA usó la foto completa porque no reconoció un perro claro.
  const noDogDetected = detections.length > 0 && detections.every((d) => d.bbox === null);
  const activeMatches: SearchMatch[] | null = searchResult
    ? hasMultipleDogs && selectedDetectionIndex !== null
      ? detections.find((d) => d.detectionIndex === selectedDetectionIndex)?.matches ?? searchResult.matches
      : searchResult.matches
    : null;

  return (
    <form onSubmit={handleSubmit} aria-busy={isSearching} className="btp-form">
      <label htmlFor="search-image" className="block font-semibold">Foto de tu perrito</label>
      <p id="image-help" className="mt-2 text-sm text-muted">Una imagen JPG, PNG o WebP. Máximo 5 MB.</p>
      <div className="upload-area mt-4">
        <div aria-hidden="true" className="pointer-events-none flex flex-col items-center gap-2">
          <Icon name="upload" className="mb-2 h-8 w-8 text-accent" />
          <span className="font-bold">{file ? "Cambiar foto" : "Seleccionar una foto"}</span>
          <span className="text-sm text-muted">Una foto clara, sin filtros ni recortes excesivos.</span>
        </div>
        <input
          ref={inputRef}
          id="search-image"
          name="image"
          type="file"
          accept={allowedTypes.join(",")}
          onChange={handleFileChange}
          disabled={isSearching}
          aria-describedby={`image-help${error ? " search-error" : ""}`}
          aria-invalid={error ? true : undefined}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      {file && previewUrl ? (
        <figure className="mt-6">
          <img
            key={previewUrl}
            src={previewUrl}
            alt="Vista previa de la foto seleccionada para buscar"
            onLoad={() => setIsImageReady(true)}
            onError={() => {
              clearImage();
              setError("No pudimos leer esta imagen. Selecciona otro archivo.");
            }}
            className="h-56 w-full rounded-ui bg-soft object-contain"
          />
          <figcaption className="mt-2 break-all text-sm text-muted">{file.name}</figcaption>
          <button type="button" disabled={isSearching} onClick={() => { clearImage(); setError(null); inputRef.current?.focus(); }} className="text-action mt-1">
            Quitar imagen
          </button>
        </figure>
      ) : null}

      {error ? <p id="search-error" role="alert" className="mt-4 text-sm text-red-700">{error}</p> : null}

      <div className="search-filters">
        <fieldset disabled={isSearching} aria-describedby="radius-help">
          <legend className="font-semibold">Radio de búsqueda</legend>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {radiusOptions.map((radius) => (
              <label key={radius} className={isSearching ? "cursor-not-allowed" : "cursor-pointer"}>
                <input type="radio" name="radiusKm" value={radius} checked={radiusKm === radius}
                  onChange={() => { setRadiusKm(radius); setSearchResult(null); setSelectedDetectionIndex(null); }} className="peer sr-only" />
                <span className="flex min-h-11 items-center justify-center rounded-ui border border-input-border bg-surface px-2 py-2 font-semibold text-muted transition-colors duration-150 hover:border-accent peer-checked:border-accent peer-checked:bg-accent peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent peer-disabled:opacity-50">{radius} km</span>
              </label>
            ))}
          </div>
          <p id="radius-help" className="mt-2 text-sm text-muted">En esta demostración no se aplica una ubicación real.</p>
        </fieldset>
        <div>
          <label htmlFor="search-breed" className="block font-semibold">Raza (opcional)</label>
          <select
            id="search-breed"
            name="breed"
            value={breed}
            onChange={(event) => { setBreed(event.target.value); setSearchResult(null); setSelectedDetectionIndex(null); }}
            disabled={isSearching}
            className="mt-2 w-full rounded-ui border border-input-border bg-surface px-3 py-3 text-base focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:opacity-50"
          >
            <option value="">Cualquier raza</option>
            {breedOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
      </div>

      <p className="mt-6 text-sm text-muted">Se comparará la foto mediante visión computacional con los reportes de perritos encontrados.</p>
      <button type="submit" disabled={!file || !isImageReady || isSearching} className="button-primary mt-4">
        <Icon name="search" /> {isSearching ? "Buscando…" : "Buscar perrito"}
      </button>

      {hasMultipleDogs && previewUrl ? (
        <div className="mt-6 rounded-ui border border-input-border bg-surface p-4">
          <p className="font-semibold">
            Detectamos {detections.length} perritos en tu foto. Selecciona cuál quieres buscar:
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            {detections.map((detection, idx) => {
              const isSelected = selectedDetectionIndex === detection.detectionIndex;
              const label = `Perrito ${idx + 1}`;
              return (
                <button
                  key={detection.detectionIndex}
                  type="button"
                  onClick={() => setSelectedDetectionIndex(detection.detectionIndex)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-center gap-2 rounded-ui border p-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${
                    isSelected
                      ? "border-accent bg-soft text-accent"
                      : "border-input-border bg-surface text-muted hover:border-accent"
                  }`}
                >
                  <DogCropThumbnail imageUrl={previewUrl} bbox={detection.bbox} label={label} />
                  <span>{label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedDetectionIndex(null)}
              aria-pressed={selectedDetectionIndex === null}
              className={`flex min-h-24 items-center justify-center rounded-ui border px-4 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${
                selectedDetectionIndex === null
                  ? "border-accent bg-soft text-accent"
                  : "border-input-border bg-surface text-muted hover:border-accent"
              }`}
            >
              Todos
            </button>
          </div>
        </div>
      ) : null}

      {noDogDetected ? (
        <p role="alert" className="mt-4 rounded-ui border border-input-border bg-soft p-3 text-sm">
          No detectamos un perro claro en la foto, así que comparamos la imagen completa. Los resultados pueden ser poco precisos: prueba con una foto donde se vea bien al perrito.
        </p>
      ) : null}

      <div role="status" aria-live="polite" className="form-feedback">
        {isSearching ? "Buscando coincidencias con IA…" : null}
        {activeMatches !== null ? (
          activeMatches.length === 0
            ? "No se encontraron coincidencias visuales en el catálogo. Esto no descarta que tu perrito esté en otro lugar."
            : `Se encontraron ${activeMatches.length} posible(s) coincidencia(s):`
        ) : null}
      </div>

      {activeMatches && activeMatches.length > 0 ? (
        <div className="mt-6 space-y-4">
          <h2 className="text-lg font-bold">Candidatos encontrados</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeMatches.map((match) => (
              <div key={match.id} className="rounded-ui border border-input-border bg-surface p-4 flex flex-col gap-2 shadow-sm">
                <img
                  src={match.imageUrl}
                  alt={`Perrito encontrado en ${match.location}`}
                  className="h-48 w-full rounded-ui bg-soft object-cover"
                />
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-sm">Lugar: {match.location}</span>
                  <span className="text-xs text-muted">
                    Similitud visual: {(match.similarity * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </form>
  );
}

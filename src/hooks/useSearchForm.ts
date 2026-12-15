import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { searchReportsByImage } from "@/services/searches.api";
import type {
  SearchDetection,
  ReportSearchMatch,
} from "@/services/searches.api";
import { describeApiError, isImageApiError } from "@/services/api-errors";
import { validateImage } from "@/validation/image.validation";
import type { Coordinates } from "@/types/location";

type SearchSnapshot = {
  dogs?: SearchDetection[];
  selected?: SearchDetection;
  wholePhoto?: boolean;
  file: File | null;
  previewUrl: string | null;
  matches: ReportSearchMatch[] | null;
  coordinates: Coordinates | null;
  radiusKm: number | null;
};

const emptySearch: SearchSnapshot = {
  file: null,
  previewUrl: null,
  matches: null,
  coordinates: null,
  radiusKm: null,
};
let search = emptySearch;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function updateSearch(next: SearchSnapshot) {
  if (search.previewUrl && search.previewUrl !== next.previewUrl) {
    URL.revokeObjectURL(search.previewUrl);
  }
  search = next;
  listeners.forEach((listener) => listener());
}

export function useSearchForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    dogs,
    selected,
    wholePhoto,
    file,
    previewUrl,
    matches,
    coordinates,
    radiusKm,
  } = useSyncExternalStore(
    subscribe,
    () => search,
    () => emptySearch,
  );
  const [readyPreview, setReadyPreview] = useState<string | null>(null);
  const isImageReady = previewUrl !== null && readyPreview === previewUrl;
  const [imageError, setImageError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [checkingPhoto, setCheckingPhoto] = useState(false);
  const candidate = useRef<string | null>(null);
  const searchInProgress = useRef(false);

  function discardCandidate() {
    if (candidate.current) URL.revokeObjectURL(candidate.current);
    candidate.current = null;
  }

  useEffect(() => discardCandidate, []);

  function clearImage() {
    discardCandidate();
    setCheckingPhoto(false);
    updateSearch({
      ...emptySearch,
      coordinates,
      radiusKm,
      file: null,
      previewUrl: null,
      matches: null,
    });
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;

    event.target.value = "";
    discardCandidate();
    setError(null);
    setImageError(null);

    const imageError = validateImage(selected);
    const retained = file ? " Se conserva la foto anterior." : "";
    if (imageError) {
      setCheckingPhoto(false);
      setImageError(imageError + retained);
      return;
    }

    // Keep the current preview and matches until the replacement decodes.
    const url = URL.createObjectURL(selected);
    candidate.current = url;
    setCheckingPhoto(true);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      if (candidate.current !== url) return;
      discardCandidate();
      setCheckingPhoto(false);
      setImageError("No pudimos leer la foto. Elige otra imagen." + retained);
      return;
    }
    if (candidate.current !== url) return;
    candidate.current = null;
    setCheckingPhoto(false);
    updateSearch({
      ...emptySearch,
      coordinates,
      radiusKm,
      file: selected,
      previewUrl: url,
      matches: null,
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dogs && !selected) return;
    await runSearch(selected);
  }

  async function runSearch(dog?: SearchDetection) {
    if (searchInProgress.current || candidate.current) return;
    if (!file || !isImageReady) {
      setImageError("Selecciona una imagen válida antes de buscar.");
      return;
    }
    if (radiusKm !== null && !coordinates) {
      setError(
        "Confirma un punto en el mapa o usa tu ubicación para buscar por radio.",
      );
      return;
    }

    searchInProgress.current = true;
    setImageError(null);
    setIsSearching(true);
    setError(null);
    const pendingSearch = {
      ...search,
      selected: dog,
      wholePhoto: false,
      matches: null,
    };
    updateSearch(pendingSearch);
    try {
      const filter =
        radiusKm !== null && coordinates
          ? { ...coordinates, radiusKm }
          : undefined;
      const results = await searchReportsByImage(
        file,
        filter,
        dog?.bbox ?? undefined,
      );
      if (search === pendingSearch) {
        updateSearch(
          results.requiresSelection
            ? {
                ...pendingSearch,
                dogs: results.detections,
                selected: undefined,
              }
            : {
                ...pendingSearch,
                matches: results.matches,
                wholePhoto:
                  results.detections.length > 0 &&
                  results.detections.every((d) => d.bbox === null),
              },
        );
      }
    } catch (error) {
      if (isImageApiError(error)) {
        setImageError(describeApiError(error, "Selecciona otra foto."));
        return;
      }
      setError(
        describeApiError(
          error,
          "No pudimos realizar la búsqueda. Inténtalo de nuevo.",
        ),
      );
    } finally {
      searchInProgress.current = false;
      setIsSearching(false);
    }
  }

  function handleImageLoad() {
    setReadyPreview(previewUrl);
  }

  function handleCoordinatesChange(point: Coordinates | null) {
    updateSearch({ ...search, coordinates: point, matches: null });
    setError(null);
  }

  function handleRadiusChange(radius: number | null) {
    updateSearch({ ...search, radiusKm: radius, matches: null });
    setError(null);
  }

  function handleImageError() {
    clearImage();
    setImageError("No pudimos leer esta imagen. Selecciona otro archivo.");
  }

  function handleRemoveImage() {
    clearImage();
    setImageError(null);
    setError(null);
    inputRef.current?.focus();
  }

  return {
    dogs,
    selected,
    wholePhoto,
    selectDog: runSearch,
    inputRef,
    fileName: file?.name ?? null,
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
  };
}

export type SearchMatch = {
  id: string;
  location: string;
  imageUrl: string;
  similarity: number;
};

export type BoundingBox = [number, number, number, number];

export type SearchDetection = {
  detectionIndex: number;
  bbox: BoundingBox | null;
};

export type SearchResult = {
  /** true: la foto tiene varios perros y hay que elegir uno antes de buscar. */
  requiresSelection: boolean;
  matches: SearchMatch[];
  detections: SearchDetection[];
};

export type SearchFilters = {
  radiusKm: number;
  breed: string | null;
};

const BUSY_RETRY_DELAY_MS = 1000;

function apiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
}

function mapMatches(rawMatches: unknown, baseUrl: string): SearchMatch[] {
  if (!Array.isArray(rawMatches)) return [];
  return rawMatches.map((m: any) => ({
    id: m.id,
    location: m.location,
    imageUrl: new URL(m.imageUrl, baseUrl).href,
    similarity: typeof m.similarity === "number" ? m.similarity : 0,
  }));
}

function toBoundingBox(value: unknown): BoundingBox | null {
  return Array.isArray(value) && value.length === 4 && value.every((n) => Number.isInteger(n))
    ? (value as BoundingBox)
    : null;
}

async function errorMessage(response: Response): Promise<{ code: string | null; message: string }> {
  let code: string | null = null;
  let message = "No pudimos realizar la búsqueda.";
  try {
    const errorJson = await response.json();
    if (typeof errorJson?.error?.code === "string") code = errorJson.error.code;
    if (errorJson?.error?.message) message = errorJson.error.message;
  } catch {
    // Ignora fallo de parsing json
  }
  return { code, message };
}

/**
 * Busca candidatos con la foto.
 *
 * Sin `bbox`, si la foto tiene dos o más perros la respuesta trae
 * `requiresSelection` y los recuadros, sin candidatos. Con el `bbox` de una
 * detección (sin modificar) se busca solo ese perro.
 */
export async function searchByImage(
  file: File,
  _filters?: SearchFilters,
  bbox?: BoundingBox | null
): Promise<SearchResult> {
  if (file.size === 0) {
    throw new Error("La imagen está vacía. Selecciona otro archivo.");
  }

  const baseUrl = apiBaseUrl();
  const send = () => {
    const formData = new FormData();
    formData.append("image", file);
    if (bbox) formData.append("bbox", bbox.join(","));
    return fetch(`${baseUrl}/api/v1/searches`, { method: "POST", body: formData });
  };

  let response = await send();
  if (!response.ok) {
    const failure = await errorMessage(response);
    // La IA procesa una imagen a la vez: un reintento cubre el choque entre pasos.
    if (failure.code !== "ai_busy") throw new Error(failure.message);
    await new Promise((resolve) => setTimeout(resolve, BUSY_RETRY_DELAY_MS));
    response = await send();
    if (!response.ok) throw new Error((await errorMessage(response)).message);
  }

  const data = await response.json();
  const rawDetections = Array.isArray(data.detections) ? data.detections : [];
  const detections: SearchDetection[] = rawDetections.map((d: any, index: number) => ({
    detectionIndex: typeof d.detectionIndex === "number" ? d.detectionIndex : index,
    bbox: toBoundingBox(d.bbox),
  }));

  return {
    requiresSelection: data.requiresSelection === true,
    matches: mapMatches(data.matches, baseUrl),
    detections,
  };
}

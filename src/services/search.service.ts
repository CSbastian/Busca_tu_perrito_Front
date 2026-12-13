export type SearchMatch = {
  id: string;
  location: string;
  imageUrl: string;
  similarity: number;
};

export type SearchDetection = {
  detectionIndex: number;
  bbox: [number, number, number, number] | null;
  matches: SearchMatch[];
};

export type SearchResult = {
  matches: SearchMatch[];
  detections: SearchDetection[];
};

export type SearchFilters = {
  radiusKm: number;
  breed: string | null;
};

function mapMatches(rawMatches: unknown, baseUrl: string): SearchMatch[] {
  if (!Array.isArray(rawMatches)) return [];
  return rawMatches.map((m: any) => ({
    id: m.id,
    location: m.location,
    imageUrl: new URL(m.imageUrl, baseUrl).href,
    similarity: typeof m.similarity === "number" ? m.similarity : 0,
  }));
}

export async function searchByImageDetections(
  file: File,
  _filters?: SearchFilters
): Promise<SearchResult> {
  if (file.size === 0) {
    throw new Error("La imagen está vacía. Selecciona otro archivo.");
  }

  const formData = new FormData();
  formData.append("image", file);

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
  const response = await fetch(`${baseUrl}/api/v1/searches`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    let message = "No pudimos realizar la búsqueda.";
    try {
      const errorJson = await response.json();
      if (errorJson?.error?.message) {
        message = errorJson.error.message;
      }
    } catch {
      // Ignora fallo de parsing json
    }
    throw new Error(message);
  }

  const data = await response.json();
  const matches = mapMatches(data.matches, baseUrl);
  const rawDetections = Array.isArray(data.detections) ? data.detections : [];
  const detections: SearchDetection[] = rawDetections.map((d: any, index: number) => ({
    detectionIndex: typeof d.detectionIndex === "number" ? d.detectionIndex : index,
    bbox: Array.isArray(d.bbox) && d.bbox.length === 4 ? (d.bbox as [number, number, number, number]) : null,
    matches: mapMatches(d.matches, baseUrl),
  }));

  return { matches, detections };
}

export async function searchByImage(
  file: File,
  filters?: SearchFilters
): Promise<SearchMatch[]> {
  const result = await searchByImageDetections(file, filters);
  return result.matches;
}

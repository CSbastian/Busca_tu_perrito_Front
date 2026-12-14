import { requestJson } from "./api.client";
import { isReportSummary } from "./reports.api";
import type { ReportSummary } from "./reports.api";
import type { Coordinates } from "@/types/location";

export type GeographicSearch = Coordinates & { radiusKm: number };

export type ReportSearchMatch = ReportSummary & {
  similarity: number;
};

export type BoundingBox = [number, number, number, number];
export type SearchDetection = {
  detectionIndex: number;
  bbox: BoundingBox | null;
};

function validDetection(value: unknown): value is SearchDetection {
  if (
    !value ||
    typeof value !== "object" ||
    !("detectionIndex" in value) ||
    !("bbox" in value)
  )
    return false;
  const { detectionIndex, bbox } = value;
  return (
    typeof detectionIndex === "number" &&
    Number.isSafeInteger(detectionIndex) &&
    detectionIndex >= 0 &&
    (bbox === null ||
      (Array.isArray(bbox) &&
        bbox.length === 4 &&
        bbox.every((n) => Number.isSafeInteger(n) && n >= 0) &&
        bbox[0] < bbox[2] &&
        bbox[1] < bbox[3]))
  );
}

export async function searchReportsByImage(
  file: File,
  filter?: GeographicSearch,
  bbox?: BoundingBox,
) {
  const body = new FormData();
  body.set("image", file);
  if (bbox) body.set("bbox", bbox.join(","));
  if (filter) {
    body.set("latitude", String(filter.latitude));
    body.set("longitude", String(filter.longitude));
    body.set("radiusKm", String(filter.radiusKm));
  }
  const response = await requestJson<{
    matches?: unknown;
    detections?: unknown;
    requiresSelection?: unknown;
  } | null>("/api/v1/searches", {
    method: "POST",
    body,
  });
  const matches = response?.matches;
  if (!Array.isArray(matches) || !matches.every(isSearchMatch)) {
    throw new Error("Respuesta de búsqueda inesperada.");
  }
  const detections = response?.detections ?? [];
  const requiresSelection = response?.requiresSelection ?? false;
  if (
    typeof requiresSelection !== "boolean" ||
    !Array.isArray(detections) ||
    !detections.every(validDetection) ||
    new Set(detections.map((d) => d.detectionIndex)).size !==
      detections.length ||
    (requiresSelection &&
      (matches.length ||
        detections.length < 2 ||
        detections.some((d) => !d.bbox)))
  ) {
    throw new Error("Detecciones inesperadas.");
  }
  return { matches, detections, requiresSelection };
}

function isSearchMatch(value: unknown): value is ReportSearchMatch {
  return (
    isReportSummary(value) &&
    "similarity" in value &&
    typeof value.similarity === "number" &&
    Number.isFinite(value.similarity)
  );
}

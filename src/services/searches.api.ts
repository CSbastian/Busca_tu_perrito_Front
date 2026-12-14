import { requestJson } from "./api.client";
import { isReportSummary } from "./reports.api";
import type { ReportSummary } from "./reports.api";
import type { Coordinates } from "@/types/location";

export type GeographicSearch = Coordinates & { radiusKm: number };

export type ReportSearchMatch = ReportSummary & {
  similarity: number;
};

export async function searchReportsByImage(
  file: File,
  filter?: GeographicSearch,
): Promise<ReportSearchMatch[]> {
  const body = new FormData();
  body.set("image", file);
  if (filter) {
    body.set("latitude", String(filter.latitude));
    body.set("longitude", String(filter.longitude));
    body.set("radiusKm", String(filter.radiusKm));
  }
  const response = await requestJson<{ matches?: unknown } | null>(
    "/api/v1/searches",
    {
      method: "POST",
      body,
    },
  );
  const matches = response?.matches;
  if (!Array.isArray(matches) || !matches.every(isSearchMatch)) {
    throw new Error("Respuesta de búsqueda inesperada.");
  }
  return matches;
}

function isSearchMatch(value: unknown): value is ReportSearchMatch {
  return (
    isReportSummary(value) &&
    "similarity" in value &&
    typeof value.similarity === "number" &&
    Number.isFinite(value.similarity)
  );
}

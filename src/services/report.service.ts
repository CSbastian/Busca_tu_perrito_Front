const imageTypes = ["image/jpeg", "image/png", "image/webp"];

export function validateReport(data: FormData): string | null {
  const image = data.get("image");
  if (!(image instanceof File) || !imageTypes.includes(image.type)) {
    return "Selecciona una foto JPG, PNG o WebP.";
  }
  if (image.size === 0 || image.size > 5 * 1024 * 1024) {
    return "La foto debe tener contenido y pesar como máximo 5 MB.";
  }
  for (const [name, label, limit] of [
    ["location", "La ubicación", 200],
    ["description", "La descripción", 1000],
  ] as const) {
    const value = data.get(name);
    if (typeof value !== "string" || !value.trim() || value.trim().length > limit) {
      return `${label} es obligatoria y admite hasta ${limit} caracteres.`;
    }
  }
  for (const [name, limit] of [["contactName", 100], ["contactPhone", 40]] as const) {
    const value = data.get(name);
    if (value !== null && (typeof value !== "string" || value.length > limit)) {
      return "Revisa los datos de contacto.";
    }
  }
  return null;
}

export type ReportResult = {
  id: string;
  location: string;
  description: string;
  contactName: string | null;
  contactPhone: string | null;
  imageUrl: string;
  createdAt: string;
};

export async function reportFoundDog(data: FormData): Promise<ReportResult> {
  const error = validateReport(data);
  if (error) throw new Error(error);

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
  const response = await fetch(`${baseUrl}/api/v1/reports`, {
    method: "POST",
    body: data,
  });

  if (!response.ok) {
    let message = "No pudimos procesar el reporte.";
    try {
      const errorJson = await response.json();
      if (errorJson?.error?.message) {
        message = errorJson.error.message;
      }
    } catch {
      // Ignora fallo de parsing json si la respuesta es texto plano
    }
    throw new Error(message);
  }

  return response.json();
}

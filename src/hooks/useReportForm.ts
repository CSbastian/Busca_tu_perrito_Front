import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { createReport } from "@/services/reports.api";
import { ApiError } from "@/services/api.client";
import { describeApiError, isImageApiError } from "@/services/api-errors";
import { validateReportIssue } from "@/validation/report.validation";
import { validateImage } from "@/validation/image.validation";
import type { Coordinates } from "@/types/location";

export function useReportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageReady, setImageReady] = useState(false);
  const [fieldError, setFieldError] =
    useState<ReturnType<typeof validateReportIssue>>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [reportId, setReportId] = useState<string | null>(null);
  const submitInProgress = useRef(false);
  const [location, setLocation] = useState("");
  const autoFilledLocation = useRef(false);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const uploadButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function openCamera() {
    cameraRef.current?.click();
  }

  function openFilePicker() {
    uploadRef.current?.click();
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    event.target.value = "";
    setFile(null);
    setPreviewUrl(null);
    setImageReady(false);
    setFieldError(null);
    setError(null);

    const imageError = validateImage(selected);
    if (imageError) {
      setFieldError({ field: "image", message: imageError });
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  function handleCoordinatesChange(point: Coordinates | null) {
    setCoordinates(point);
    clearFieldError("coordinates");
    setReportId(null);
    if (autoFilledLocation.current || !location.trim()) {
      autoFilledLocation.current = point !== null;
      if (point) clearFieldError("location");
      setLocation(
        point
          ? `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`
          : "",
      );
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitInProgress.current || reportId !== null) return;
    const data = new FormData(event.currentTarget);
    if (file) data.set("image", file);
    if (coordinates) {
      data.set("latitude", String(coordinates.latitude));
      data.set("longitude", String(coordinates.longitude));
    }
    const validationError = validateReportIssue(data);
    if (validationError || !imageReady) {
      const issue = validationError ?? {
        field: "image" as const,
        message: "No pudimos leer la foto. Selecciona otra imagen.",
      };
      setFieldError(issue);
      if (issue.field === "contactPhone" || issue.field === "contactName") {
        setContactOpen(true);
        return;
      }
      const target =
        issue.field === "image"
          ? uploadButtonRef.current
          : event.currentTarget.querySelector<HTMLElement>(
              '[data-report-field="' + issue.field + '"]',
            );
      target?.focus();
      return;
    }

    setFieldError(null);
    setError(null);
    for (const field of ["contactName", "contactPhone"]) {
      const value = data.get(field);
      if (typeof value === "string" && !value.trim()) data.delete(field);
    }

    submitInProgress.current = true;
    setIsSubmitting(true);
    try {
      const report = await createReport(data);
      setReportId(report.id);
    } catch (error) {
      if (isImageApiError(error)) {
        setFieldError({
          field: "image",
          message: describeApiError(error, "Selecciona otra foto."),
        });
        return;
      }
      const mayHaveSaved =
        !(error instanceof ApiError) ||
        error.status === 201 ||
        error.status === 500 ||
        error.code === "backend_unavailable" ||
        (!error.code && error.status >= 500);
      const message = describeApiError(
        error,
        "No pudimos confirmar el envío del reporte.",
      );
      setError(
        mayHaveSaved
          ? "El reporte pudo haberse guardado. Si lo vuelves a enviar, podría quedar duplicado."
          : message,
      );
    } finally {
      submitInProgress.current = false;
      setIsSubmitting(false);
    }
  }

  function clearFieldError(field: string) {
    setFieldError((current) => (current?.field === field ? null : current));
  }

  function handleFormChange() {
    setReportId(null);
  }

  function handleLocationChange(event: ChangeEvent<HTMLInputElement>) {
    autoFilledLocation.current = false;
    setLocation(event.target.value);
  }

  function handleImageLoad() {
    setImageReady(true);
  }

  function handleImageError() {
    setImageReady(false);
    setFile(null);
    setPreviewUrl(null);
    setFieldError({
      field: "image",
      message: "No pudimos leer la foto. Selecciona otra imagen.",
    });
  }

  function handleRemoveImage() {
    setFile(null);
    setPreviewUrl(null);
    setImageReady(false);
    clearFieldError("image");
    setError(null);
    setReportId(null);
    uploadButtonRef.current?.focus();
  }

  return {
    fileName: file?.name ?? null,
    previewUrl,
    imageReady,
    error,
    fieldError,
    clearFieldError,
    isSubmitting,
    contactOpen,
    setContactOpen,
    reportId,
    location,
    coordinates,
    handleCoordinatesChange,
    cameraRef,
    uploadRef,
    uploadButtonRef,
    openCamera,
    openFilePicker,
    handleSubmit,
    handleFormChange,
    handleLocationChange,
    handleImageChange,
    handleImageLoad,
    handleImageError,
    handleRemoveImage,
  };
}

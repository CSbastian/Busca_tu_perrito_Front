"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ChileanPhoneInput from "@/components/ChileanPhoneInput";
import Icon from "@/components/Icon";
import AnimatedSection from "@/components/AnimatedSection";
import LocationPicker from "@/components/LocationPicker";
import { useReportForm } from "@/hooks/useReportForm";
import { acceptedImageTypes } from "@/validation/image.validation";

const fieldClassName =
  "mt-2 w-full rounded-ui border border-input-border bg-surface px-3 py-3 text-base transition-colors duration-150 hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

const photoActionClassName =
  "flex flex-col items-center justify-center gap-2 rounded-ui border border-dashed border-input-border bg-surface px-3 py-3 text-sm font-semibold text-accent transition-colors duration-150 hover:border-accent hover:bg-soft active:bg-soft-strong disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

export default function ReportFoundDogForm() {
  const [version, setVersion] = useState(0);
  return (
    <ReportForm
      key={version}
      focusFirstField={version > 0}
      onNewReport={() => setVersion((value) => value + 1)}
    />
  );
}

function ReportForm({
  onNewReport,
  focusFirstField,
}: {
  onNewReport: () => void;
  focusFirstField: boolean;
}) {
  const {
    fileName,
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
  } = useReportForm();

  const [pointActivity, setPointActivity] = useState<
    "idle" | "locating" | "editing"
  >("idle");
  const needsPoint = !coordinates || pointActivity !== "idle";
  const [hasDescription, setHasDescription] = useState(false);
  const [hasName, setHasName] = useState(false);
  const [hasPhone, setHasPhone] = useState(false);
  const hasContact = hasName || hasPhone;
  const contactPanel = useRef<HTMLDivElement>(null);
  const contactError =
    fieldError?.field === "contactPhone" || fieldError?.field === "contactName";
  useEffect(() => {
    if (!contactOpen || !contactError) return;
    const panel = contactPanel.current;
    const target = panel?.querySelector<HTMLInputElement>(
      'input[aria-invalid="true"]',
    );
    if (!panel || !target) return;
    target.focus({ preventScroll: true });
    void Promise.allSettled(
      panel.getAnimations().map((animation) => animation.finished),
    ).then(() => {
      if (document.activeElement === target)
        target.scrollIntoView({ block: "center" });
    });
  }, [contactOpen, contactError, fieldError]);
  const needsReference = !location.trim();
  const pending: { label: string; href?: string }[] = [];
  if (!imageReady) pending.push({ label: "la foto", href: "#report-photo" });
  if (needsPoint) {
    pending.push({ label: coordinates ? "la revisión del punto" : "el punto" });
  }
  // Confirming a point fills an empty reference. Only ask for it separately if cleared later.
  if (coordinates && needsReference)
    pending.push({ label: "la referencia", href: "#report-location" });
  if (!hasDescription)
    pending.push({ label: "la descripción", href: "#report-description" });
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const showsCoordinates = /^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(
    location.trim(),
  );
  useEffect(() => {
    if (fieldError?.field === "image") uploadButtonRef.current?.focus();
    else if (error) errorRef.current?.focus();
  }, [fieldError, error, uploadButtonRef]);
  useEffect(() => {
    if (reportId !== null) successHeadingRef.current?.focus();
  }, [reportId]);

  if (reportId !== null) {
    return (
      <section
        className="report-success"
        aria-labelledby="report-success-heading"
      >
        <h2
          id="report-success-heading"
          ref={successHeadingRef}
          tabIndex={-1}
          className="rounded-ui text-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          Reporte publicado
        </h2>
        <p className="mt-3 text-muted">
          La foto y los datos del hallazgo ya están disponibles en el reporte.
        </p>
        <div className="report-success-summary">
          <p className="text-sm text-muted">Lugar del hallazgo</p>
          <p className="mt-2 font-semibold">
            <bdi>{location}</bdi>
          </p>
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            className="button-primary sm:w-auto"
            href={`/reportes/${encodeURIComponent(reportId)}`}
          >
            Ver reporte
          </Link>
          <button
            type="button"
            className="button-secondary"
            onClick={onNewReport}
          >
            Crear otro reporte
          </button>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      onChange={(event) => {
        handleFormChange();
        const name = event.target.getAttribute("name");
        if (name) clearFieldError(name);
      }}
      aria-busy={isSubmitting}
      aria-describedby={`report-help${error ? " report-error" : ""}`}
      className="btp-form report-form [overflow-wrap:anywhere]"
    >
      <fieldset
        disabled={isSubmitting}
        className="report-fields disabled:opacity-60"
      >
        <legend className="sr-only">Datos del perrito encontrado</legend>
        <div className="report-location">
          <label htmlFor="report-location" className="block font-semibold">
            Referencia pública{" "}
            <span className="text-sm font-normal text-muted">
              (obligatoria)
            </span>
          </label>
          <div>
            <input
              autoFocus={focusFirstField}
              id="report-location"
              name="location"
              data-report-field="location"
              aria-invalid={fieldError?.field === "location" || undefined}
              aria-describedby={`report-location-help${fieldError?.field === "location" ? " report-location-error" : ""}`}
              value={location}
              onChange={handleLocationChange}
              required
              maxLength={200}
              placeholder="Ej. Plaza Ñuñoa, Ñuñoa"
              className={`${fieldClassName} min-w-0`}
            />
          </div>
          {fieldError?.field === "location" ? (
            <p
              id="report-location-error"
              role="alert"
              className="mt-2 text-sm text-red-700"
            >
              {fieldError.message}
            </p>
          ) : null}
          <p
            id="report-location-help"
            className="mt-1 text-sm text-pretty text-muted"
          >
            {needsReference
              ? coordinates
                ? "Escribe una referencia para publicar."
                : "Al confirmar, se copian coordenadas."
              : showsCoordinates
                ? "Estas coordenadas serán públicas. Puedes reemplazarlas."
                : "Esta referencia será pública."}
          </p>
          <AnimatedSection>
            <div
              id="report-point"
              className="scroll-mt-4 rounded-ui focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              role="group"
              aria-label="Punto del hallazgo"
              data-report-field="coordinates"
              tabIndex={-1}
              aria-describedby={
                fieldError?.field === "coordinates"
                  ? "report-coordinates-error"
                  : undefined
              }
            >
              <LocationPicker
                onReportActivity={setPointActivity}
                value={coordinates}
                onChange={handleCoordinatesChange}
                disabled={isSubmitting}
              />
              {fieldError?.field === "coordinates" ? (
                <p
                  id="report-coordinates-error"
                  role="alert"
                  className="mt-2 text-sm text-red-700"
                >
                  {fieldError.message}
                </p>
              ) : null}
            </div>
          </AnimatedSection>
        </div>
        <div
          id="report-photo"
          tabIndex={-1}
          className="report-photo scroll-mt-4 rounded-ui focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <p id="report-photo-label" className="font-semibold">
            Foto del perrito{" "}
            <span className="text-sm font-normal text-muted">
              (obligatoria)
            </span>
          </p>
          <div
            role="group"
            aria-labelledby="report-photo-label"
            aria-describedby={`report-image-help${fieldError?.field === "image" ? " report-image-error" : ""}`}
            aria-invalid={fieldError?.field === "image" || undefined}
            className="mt-2 grid grid-cols-2 gap-3"
          >
            <button
              type="button"
              onClick={openCamera}
              className={photoActionClassName}
            >
              <Icon name="camera" className="h-6 w-6" />
              Abrir cámara
            </button>
            <button
              ref={uploadButtonRef}
              aria-describedby={
                fieldError?.field === "image" ? "report-image-error" : undefined
              }
              type="button"
              onClick={openFilePicker}
              className={photoActionClassName}
            >
              <Icon name="upload" className="h-6 w-6" />
              Subir archivo
            </button>
          </div>
          <p
            id="report-image-help"
            className="mt-1 text-sm text-pretty text-muted"
          >
            JPG, PNG o WebP · Máx. 5 MB
          </p>
          <input
            ref={cameraRef}
            type="file"
            accept={acceptedImageTypes.join(",")}
            capture="environment"
            onChange={handleImageChange}
            aria-label="Tomar foto del perrito"
            className="hidden"
          />
          <input
            ref={uploadRef}
            type="file"
            accept={acceptedImageTypes.join(",")}
            onChange={handleImageChange}
            aria-label="Subir foto del perrito"
            className="hidden"
          />
          <AnimatedSection>
            {fieldError?.field === "image" ? (
              <p
                id="report-image-error"
                role="alert"
                className="mt-2 text-sm text-red-700"
              >
                {fieldError.message}
              </p>
            ) : null}
            {fileName !== null && previewUrl ? (
              <figure className="mt-3">
                <img
                  key={previewUrl}
                  src={previewUrl}
                  alt="Vista previa del perrito encontrado"
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                  className="h-40 w-full rounded-ui bg-soft sm:h-52 object-contain"
                />
                <figcaption className="mt-2 flex items-center gap-3">
                  <span className="min-w-0 flex-1 text-sm text-muted [overflow-wrap:anywhere]">
                    <bdi>{fileName}</bdi>
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="text-action shrink-0"
                  >
                    Quitar foto
                  </button>
                </figcaption>
              </figure>
            ) : null}
          </AnimatedSection>
        </div>
        <div className="report-description">
          <label htmlFor="report-description" className="block font-semibold">
            Descripción{" "}
            <span className="text-sm font-normal text-muted">
              (obligatoria)
            </span>
          </label>
          <p
            id="report-description-help"
            className="mt-1 text-sm text-pretty text-muted"
          >
            Describe su color, tamaño y señas como manchas o collar.
          </p>
          <textarea
            id="report-description"
            onChange={(event) =>
              setHasDescription(!!event.currentTarget.value.trim())
            }
            name="description"
            data-report-field="description"
            aria-invalid={fieldError?.field === "description" || undefined}
            aria-describedby={`report-description-help${fieldError?.field === "description" ? " report-description-error" : ""}`}
            required
            maxLength={1000}
            rows={3}
            className={`${fieldClassName} block`}
          />
          {fieldError?.field === "description" ? (
            <p
              id="report-description-error"
              role="alert"
              className="mt-2 text-sm text-red-700"
            >
              {fieldError.message}
            </p>
          ) : null}
        </div>
        <div className="report-contact min-w-0">
          <button
            type="button"
            aria-expanded={contactOpen}
            aria-controls="report-contact-fields"
            aria-describedby="report-contact-help"
            onClick={() => setContactOpen(!contactOpen)}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-ui border border-input-border bg-surface px-3 text-left text-sm transition-colors duration-150 enabled:hover:border-accent enabled:hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-not-allowed aria-expanded:border-accent aria-expanded:bg-soft sm:px-4"
          >
            <span className="font-semibold text-ink">Contacto</span>
            <span
              className={`ml-auto ${contactError ? "text-red-700" : hasContact ? "font-semibold text-accent-hover" : "text-muted"}`}
            >
              {contactError ? "Revisar" : hasContact ? "Añadido" : "Opcional"}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`size-5 shrink-0 text-accent motion-safe:transition-transform motion-safe:duration-200 ${contactOpen ? "rotate-180" : ""}`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <p
            id="report-contact-help"
            className="mt-1 text-sm text-pretty text-muted"
          >
            {contactOpen || hasContact
              ? "Los datos de contacto que ingreses serán públicos."
              : "Agrega tu teléfono para que puedan llamarte."}
          </p>
          <div
            id="report-contact-fields"
            ref={contactPanel}
            inert={!contactOpen}
            className={`grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-250 motion-safe:ease-out ${contactOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
          >
            <div className="min-h-0 overflow-clip [overflow-clip-margin:6px]">
              <div className="contact-fields">
                <div>
                  <label
                    htmlFor="report-contact-name"
                    className="block text-sm font-semibold"
                  >
                    Tu nombre
                  </label>
                  <input
                    id="report-contact-name"
                    name="contactName"
                    onChange={(event) =>
                      setHasName(!!event.currentTarget.value.trim())
                    }
                    data-report-field="contactName"
                    aria-invalid={
                      fieldError?.field === "contactName" || undefined
                    }
                    aria-describedby={
                      fieldError?.field === "contactName"
                        ? "report-contact-name-error"
                        : undefined
                    }
                    autoComplete="name"
                    maxLength={100}
                    className={fieldClassName}
                  />
                  {fieldError?.field === "contactName" ? (
                    <p
                      id="report-contact-name-error"
                      role="alert"
                      className="mt-2 text-sm text-red-700"
                    >
                      {fieldError.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label
                    htmlFor="report-contact-phone"
                    className="block text-sm font-semibold"
                  >
                    Teléfono
                  </label>
                  <ChileanPhoneInput
                    id="report-contact-phone"
                    name="contactPhone"
                    onValueChange={(digits) => {
                      setHasPhone(!!digits);
                      handleFormChange();
                      clearFieldError("contactPhone");
                    }}
                    error={
                      fieldError?.field === "contactPhone"
                        ? fieldError.message
                        : undefined
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </fieldset>
      {error ? (
        <p
          ref={errorRef}
          tabIndex={-1}
          id="report-error"
          role="alert"
          className="mt-4 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}
      <div className="report-footer">
        <p id="report-help" aria-live="polite" className="text-sm text-muted">
          {previewUrl && !imageReady ? (
            "Cargando la foto…"
          ) : pointActivity === "locating" ? (
            "Detectando tu ubicación…"
          ) : pending.length ? (
            <span>
              {pending.length === 1 ? "Falta " : "Faltan "}
              {pending.map(({ label, href }, index) => (
                <span key={href ?? "point"}>
                  {index === 0
                    ? ""
                    : index === pending.length - 1
                      ? " y "
                      : ", "}
                  {href ? (
                    <a
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-ui font-semibold text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-accent"
                      href={href}
                    >
                      {label}
                    </a>
                  ) : (
                    label
                  )}
                </span>
              ))}
              .
            </span>
          ) : (
            "La foto y los datos que ingreses quedarán visibles en el reporte."
          )}
        </p>
        <button
          type="submit"
          disabled={
            !imageReady ||
            needsPoint ||
            needsReference ||
            !hasDescription ||
            isSubmitting
          }
          className="button-primary report-submit"
        >
          {isSubmitting ? "Publicando…" : "Publicar reporte"}
        </button>
      </div>
      <p role="status" className="form-feedback">
        {isSubmitting ? "Publicando el reporte…" : null}
      </p>
    </form>
  );
}

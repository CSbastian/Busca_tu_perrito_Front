"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { Coordinates } from "@/types/location";

export default function LocationMap({
  value,
  onSelect,
}: {
  value: Coordinates | null;
  onSelect: (point: Coordinates) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const initialValue = useRef(value);
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const initial = initialValue.current;
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(
      initial ? [initial.latitude, initial.longitude] : [-33.4489, -70.6693],
      initial ? 16 : 12,
    );
    mapRef.current = map;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
      .on("tileerror", () => setTileError(true))
      .addTo(map);

    function select(latlng: L.LatLng) {
      const point = latlng.wrap();
      onSelect({
        latitude: Math.max(-90, Math.min(90, point.lat)),
        longitude: point.lng,
      });
    }
    const marker = L.marker([0, 0], {
      draggable: true,
      title: "Ubicación elegida",
      alt: "Ubicación elegida",
      icon: L.divIcon({
        className: "location-map-marker",
        html: '<span aria-hidden="true"></span>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    });
    marker.on("dragend", () => select(marker.getLatLng()));
    markerRef.current = marker;
    if (initial)
      marker.setLatLng([initial.latitude, initial.longitude]).addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => select(event.latlng));

    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(containerRef.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    if (!value) {
      marker.remove();
      return;
    }
    const point: L.LatLngTuple = [value.latitude, value.longitude];
    marker.setLatLng(point).addTo(map);
    if (!map.getBounds().contains(point)) map.setView(point, 16);
  }, [value]);

  return (
    <>
      <div
        ref={containerRef}
        role="region"
        aria-label="Mapa para elegir ubicación. Usa las flechas para moverlo y los botones para acercar o alejar."
        className="location-map"
      />
      <button
        type="button"
        className="text-action mt-2"
        onClick={() => {
          const center = mapRef.current?.getCenter().wrap();
          if (center)
            onSelect({
              latitude: Math.max(-90, Math.min(90, center.lat)),
              longitude: center.lng,
            });
        }}
      >
        Marcar el centro del mapa
      </button>
      {tileError ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          No pudimos cargar parte del mapa. Revisa tu conexión o usa tu
          ubicación actual.
        </p>
      ) : null}
    </>
  );
}

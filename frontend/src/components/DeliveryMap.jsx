import { useEffect, useRef } from "react";

export default function DeliveryMap({
  order,
  mode = "TO_PICKUP", // "TO_PICKUP" | "TO_DROPOFF" | "TO_RETURN"
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const driver = order?.driverCoords || { lat: 10.7769, lng: 106.7009 };
  const pickup = order?.pickupCoords || { lat: 10.7758, lng: 106.7033 };
  const dropoff = order?.dropoffCoords || { lat: 10.7731, lng: 106.6989 };

  let origin = driver;
  let destination = pickup;
  let routeTitle = "Dẫn đường tới quán lấy hàng";
  let destLabel = order?.pickupAddress || "Điểm lấy hàng";

  if (mode === "TO_DROPOFF") {
    origin = pickup;
    destination = dropoff;
    routeTitle = "Dẫn đường từ quán tới người nhận";
    destLabel = order?.dropoffAddress || "Địa chỉ giao hàng";
  } else if (mode === "TO_CUSTOMER") {
    origin = driver;
    destination = dropoff;
    routeTitle = "Vị trí giao hàng";
    destLabel = order?.dropoffAddress || "Địa chỉ giao hàng";
  } else if (mode === "TO_RETURN") {
    origin = dropoff;
    destination = pickup;
    routeTitle = "Dẫn đường hoàn trả đơn về quán";
    destLabel = order?.pickupAddress || "Quán nhận lại hàng";
  }

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=driving`;

  useEffect(() => {
    let cancelled = false;

    async function initLeaflet() {
      if (!mapContainerRef.current) return;

      if (!window.L) {
        if (!document.getElementById("leaflet-css")) {
          const link = document.createElement("link");
          link.id = "leaflet-css";
          link.rel = "stylesheet";
          link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
          document.head.appendChild(link);
        }

        await new Promise((resolve) => {
          const existing = document.getElementById("leaflet-js");
          if (existing) {
            existing.addEventListener("load", resolve, { once: true });
            return;
          }
          const script = document.createElement("script");
          script.id = "leaflet-js";
          script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
          script.async = true;
          script.onload = resolve;
          script.onerror = resolve;
          document.body.appendChild(script);
        });
      }

      if (cancelled || !window.L || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const L = window.L;
      const map = L.map(mapContainerRef.current);
      mapInstanceRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);

      const startPt = [origin.lat, origin.lng];
      const endPt = [destination.lat, destination.lng];

      L.circleMarker(startPt, {
        radius: 8,
        color: "#15803d",
        fillColor: "#22c55e",
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup("Điểm xuất phát");

      L.circleMarker(endPt, {
        radius: 9,
        color: mode === "TO_RETURN" ? "#b91c1c" : "#15803d",
        fillColor: mode === "TO_RETURN" ? "#ef4444" : "#22c55e",
        fillOpacity: 0.95,
      })
        .addTo(map)
        .bindPopup(`Điểm đến: ${destLabel}`);

      const line = L.polyline([startPt, endPt], {
        color: mode === "TO_RETURN" ? "#dc2626" : "#16a34a",
        weight: 5,
        dashArray: "8, 8",
      }).addTo(map);

      map.fitBounds(line.getBounds(), { padding: [36, 36] });
    }

    initLeaflet();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [
    origin.lat,
    origin.lng,
    destination.lat,
    destination.lng,
    mode,
    destLabel,
  ]);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5">
        <div>
          <p className="text-sm font-semibold text-foreground">{routeTitle}</p>
          <p className="text-xs text-muted-foreground">Đích đến: {destLabel}</p>
        </div>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
        >
          Mở Google Maps chỉ đường
        </a>
      </div>

      <div ref={mapContainerRef} className={`w-full bg-secondary/60 ${mode === "TO_CUSTOMER" ? "h-48" : "h-64"}`} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
        <span>
          Tọa độ đích: {destination.lat.toFixed(4)},{" "}
          {destination.lng.toFixed(4)}
        </span>
        <span>
          {mode === "TO_PICKUP" && "Chặng 1: Đến quán & lấy món"}
          {mode === "TO_DROPOFF" && "Chặng 2: Giao hàng & xác nhận thanh toán"}
          {mode === "TO_CUSTOMER" && "Tài xế đang trên đường tới bạn"}
          {mode === "TO_RETURN" &&
            "Chặng hoàn trả: Mang đơn không giao được về quán"}
        </span>
      </div>
    </div>
  );
}

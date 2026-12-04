import { useEffect, useRef, useState } from "react";

const isValidCoordinate = (coords) =>
  Number.isFinite(coords?.lat) &&
  Number.isFinite(coords?.lng) &&
  Math.abs(coords.lat) <= 90 &&
  Math.abs(coords.lng) <= 180;

const escapePopupText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const loadLeaflet = async () => {
  if (window.L) return window.L;

  if (!document.getElementById("leaflet-css")) {
    const link = document.createElement("link");
    link.id = "leaflet-css";
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);
  }

  let script = document.getElementById("leaflet-js");
  if (!script) {
    script = document.createElement("script");
    script.id = "leaflet-js";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    document.body.appendChild(script);
  }

  await new Promise((resolve, reject) => {
    if (window.L) {
      resolve();
      return;
    }

    script.addEventListener("load", resolve, { once: true });
    script.addEventListener(
      "error",
      () => {
        script.remove();
        reject(new Error("Không tải được thư viện bản đồ."));
      },
      { once: true },
    );
  });

  if (!window.L) throw new Error("Thư viện bản đồ chưa sẵn sàng.");
  return window.L;
};

export default function DeliveryMap({ order, mode = "TO_PICKUP" }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [mapError, setMapError] = useState("");
  const [routeError, setRouteError] = useState("");

  const pickup = isValidCoordinate(order?.pickupCoords)
    ? order.pickupCoords
    : null;
  const dropoff = isValidCoordinate(order?.dropoffCoords)
    ? order.dropoffCoords
    : null;
  const driver = isValidCoordinate(order?.driverCoords)
    ? order.driverCoords
    : null;
  const hasCoordinates = Boolean(pickup || dropoff || driver);
  const pickupAddress =
    order?.pickupAddress || order?.restaurantId?.address || "Chưa có địa chỉ lấy hàng";
  const dropoffAddress =
    order?.dropoffAddress || order?.deliveryAddress || "Chưa có địa chỉ giao hàng";
  const routeTitle =
    mode === "TO_RETURN"
      ? "Bản đồ hoàn trả đơn hàng"
      : mode === "TO_PICKUP"
        ? "Bản đồ giao hàng · điểm lấy hàng và điểm giao"
        : "Bản đồ giao hàng";

  useEffect(() => {
    let cancelled = false;
    let map;

    if (!hasCoordinates || !mapContainerRef.current) {
      setLoading(false);
      setMapError("");
      setRouteError("");
      return undefined;
    }

    async function initializeMap() {
      setLoading(true);
      setMapError("");
      setRouteError("");

      try {
        const L = await loadLeaflet();
        if (cancelled || !mapContainerRef.current) return;

        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }

        map = L.map(mapContainerRef.current);
        mapInstanceRef.current = map;
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);

        const bounds = [];
        if (pickup) {
          const point = [pickup.lat, pickup.lng];
          bounds.push(point);
          L.circleMarker(point, {
            radius: 9,
            color: "#166534",
            fillColor: "#22c55e",
            fillOpacity: 0.95,
          })
            .addTo(map)
            .bindPopup(
              `<strong>Điểm lấy hàng</strong><br>${escapePopupText(pickupAddress)}`,
            );
        }

        if (dropoff) {
          const point = [dropoff.lat, dropoff.lng];
          bounds.push(point);
          L.circleMarker(point, {
            radius: 9,
            color: "#9a3412",
            fillColor: "#fb923c",
            fillOpacity: 0.95,
          })
            .addTo(map)
            .bindPopup(
              `<strong>Điểm giao hàng</strong><br>${escapePopupText(dropoffAddress)}`,
            );
        }

        if (driver) {
          const point = [driver.lat, driver.lng];
          bounds.push(point);
          L.circleMarker(point, {
            radius: 7,
            color: "#1d4ed8",
            fillColor: "#60a5fa",
            fillOpacity: 0.95,
          })
            .addTo(map)
            .bindPopup("Vị trí tài xế");
        }

        if (pickup && dropoff) {
          const routeUrl =
            `https://router.project-osrm.org/route/v1/driving/` +
            `${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}` +
            "?overview=full&geometries=geojson";
          try {
            const response = await fetch(routeUrl);
            if (!response.ok) throw new Error("Không tải được tuyến đường.");
            const routeData = await response.json();
            const route = routeData.routes?.[0]?.geometry;
            if (!route || cancelled) {
              throw new Error("Dịch vụ bản đồ không tìm thấy tuyến đường.");
            }

            const routeLayer = L.geoJSON(route, {
              style: { color: "#16803c", weight: 5, opacity: 0.85 },
            }).addTo(map);
            map.fitBounds(routeLayer.getBounds(), { padding: [32, 32] });
          } catch (error) {
            if (!cancelled) {
              setRouteError(
                error.message || "Không thể tải tuyến đường giữa hai địa điểm.",
              );
              map.fitBounds(bounds, { padding: [32, 32] });
            }
          }
        } else {
          map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
        }
      } catch (error) {
        if (!cancelled) {
          setMapError(error.message || "Không thể tải bản đồ.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initializeMap();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [
    hasCoordinates,
    pickup?.lat,
    pickup?.lng,
    dropoff?.lat,
    dropoff?.lng,
    driver?.lat,
    driver?.lng,
    pickupAddress,
    dropoffAddress,
  ]);

  const directionsUrl =
    pickup && dropoff
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${pickup.lat}%2C${pickup.lng}%3B${dropoff.lat}%2C${dropoff.lng}`
      : "";

  if (!hasCoordinates) {
    return (
      <section className="rounded-xl border border-border bg-muted/40 p-4">
        <h3 className="text-sm font-bold text-foreground">{routeTitle}</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-card p-3">
            <p className="text-xs font-semibold text-primary">Điểm lấy hàng</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{pickupAddress}</p>
          </div>
          <div className="rounded-lg bg-card p-3">
            <p className="text-xs font-semibold text-orange-700">Điểm giao hàng</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{dropoffAddress}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Chưa có tọa độ thực tế cho đơn này nên chưa thể hiển thị marker hoặc tuyến đường.
        </p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/40 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{routeTitle}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Điểm lấy hàng: {pickupAddress} · Điểm giao: {dropoffAddress}
          </p>
        </div>
        {directionsUrl && (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Mở chỉ đường
          </a>
        )}
      </div>

      {loading && (
        <div className="px-4 py-2 text-xs text-muted-foreground">Đang tải bản đồ...</div>
      )}
      {mapError && (
        <p role="alert" className="px-4 py-3 text-xs text-destructive">{mapError}</p>
      )}
      {!mapError && routeError && (
        <p role="status" className="px-4 py-2 text-xs text-muted-foreground">
          {routeError} Các marker vẫn hiển thị theo tọa độ đã lưu.
        </p>
      )}
      <div
        ref={mapContainerRef}
        className="h-64 w-full bg-secondary/50"
        aria-label="Bản đồ vị trí giao hàng"
      />
      <p className="border-t border-border px-4 py-2 text-[10px] text-muted-foreground">
        Bản đồ © OpenStreetMap · Tuyến đường Open Source Routing Machine (OSRM)
      </p>
      {(!pickup || !dropoff) && (
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          {!pickup && `Chưa có tọa độ điểm lấy hàng. ${pickupAddress} `}
          {!dropoff && `Chưa có tọa độ điểm giao hàng. ${dropoffAddress}`}
        </p>
      )}
    </section>
  );
}

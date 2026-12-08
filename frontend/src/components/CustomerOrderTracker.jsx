import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clock3,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Link, useSearchParams } from "react-router";
import Brand from "./Brand";
import { trackOrderByCode } from "../services/deliveryApi";
import DeliveryMap from "./DeliveryMap";
import DeliveryProgress from "./DeliveryProgress";

const STATUS_LABELS = {
  PENDING: "Đang chờ tài xế nhận đơn",
  ASSIGNED: "Tài xế đang tới quán",
  READY_FOR_PICKUP: "Nhà hàng đang chuẩn bị đơn",
  PICKED_UP: "Tài xế đã lấy đơn",
  DELIVERING: "Tài xế đang giao đến bạn",
  DELIVERED: "Đơn hàng đã được giao",
  FAILED: "Giao hàng chưa thành công",
  RETURNING: "Đơn hàng đang được hoàn trả",
  RETURNED: "Đơn hàng đã được hoàn trả về quán",
  CANCELLED: "Đơn hàng đã bị hủy",
  REJECTED: "Nhà hàng đã từ chối đơn hàng",
};

const formatMoney = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;

export default function CustomerOrderTracker() {
  const [searchParams] = useSearchParams();
  const [orderCode, setOrderCode] = useState("");
  const [orderInfo, setOrderInfo] = useState(null);
  const [trackedOrderCode, setTrackedOrderCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const code = searchParams.get("orderCode")?.trim();
    if (!code) return;
    setOrderCode(code);
    let active = true;
    setLoading(true);
    setError("");
    trackOrderByCode(code)
      .then((result) => {
        if (!active) return;
        setOrderInfo(result);
        const normalizedCode = result.orderCode || code.toUpperCase();
        setOrderCode(normalizedCode);
        setTrackedOrderCode(normalizedCode);
      })
      .catch((trackError) => {
        if (!active) return;
        setOrderInfo(null);
        setError(trackError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

  async function handleTrack(event) {
    event.preventDefault();
    const code = orderCode.trim();
    if (!code) {
      setError("Vui lòng nhập mã đơn hàng.");
      return;
    }

    setLoading(true);
    setError("");
    setTrackedOrderCode("");
    try {
      const result = await trackOrderByCode(code);
      setOrderInfo(result);
      const normalizedCode = result.orderCode || code.toUpperCase();
      setOrderCode(normalizedCode);
      setTrackedOrderCode(normalizedCode);
    } catch (trackError) {
      setOrderInfo(null);
      setError(trackError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (
      !trackedOrderCode ||
      ["DELIVERED", "RETURNED", "CANCELLED", "REJECTED"].includes(orderInfo?.status)
    ) {
      return undefined;
    }

    const timer = window.setInterval(async () => {
      try {
        const latest = await trackOrderByCode(trackedOrderCode);
        setOrderInfo(latest);
        setError("");
      } catch (refreshError) {
        setError(`Không thể cập nhật tiến độ: ${refreshError.message}`);
      }
    }, 15000);

    return () => window.clearInterval(timer);
  }, [orderInfo?.status, trackedOrderCode]);

  const status = orderInfo?.status || orderInfo?.deliveryStatus || "";
  const history = orderInfo?.statusHistory || orderInfo?.history || [];
  const isException = ["FAILED", "RETURNING", "RETURNED", "CANCELLED", "REJECTED"].includes(status);
  const dropoffAddress = orderInfo?.dropoffAddress || orderInfo?.deliveryAddress || "";
  const isActive = !["DELIVERED", "RETURNED", "CANCELLED", "FAILED", "REJECTED"].includes(status);
  const summaryItems = (orderInfo?.itemsSummary || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-muted/40 text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-primary"
          >
            <ArrowLeft size={16} />
            Quay lại
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <section>
          <p className="text-sm font-semibold text-primary">ĐƠN HÀNG CỦA BẠN</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Theo dõi đơn hàng
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Nhập mã đơn hàng để xem trạng thái giao hàng mới nhất.
          </p>
          <form onSubmit={handleTrack} className="mt-4 flex gap-2">
            <label className="relative min-w-0 flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="text"
                value={orderCode}
                onChange={(event) => setOrderCode(event.target.value)}
                placeholder="Nhập mã đơn hàng"
                aria-label="Mã đơn hàng"
                className="h-11 w-full rounded-xl border border-input bg-card pl-10 pr-3 text-sm outline-none transition focus:ring-2 focus:ring-ring"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60 sm:px-5"
            >
              <Search size={16} />
              <span className="hidden sm:inline">{loading ? "Đang tìm..." : "Theo dõi"}</span>
            </button>
          </form>
          {error && (
            <p role="alert" className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
              {error}
            </p>
          )}
        </section>

        {!orderInfo ? (
          <section className="rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Truck size={28} />
            </div>
            <h2 className="mt-4 font-semibold">Đơn hàng sẽ hiển thị tại đây</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tra cứu bằng mã đơn để xem tiến trình và thông tin tài xế.
            </p>
          </section>
        ) : (
          <>
            <section className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:grid-cols-[minmax(0,1fr)_280px]">
              <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">MÃ ĐƠN HÀNG</p>
                  <h2 className="mt-1 text-xl font-bold">{orderInfo.orderCode}</h2>
                  <p className="mt-1 text-sm font-semibold text-primary">
                    {STATUS_LABELS[status] || status}
                  </p>
                </div>
                {isActive && (
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-primary">
                      <Clock3 size={14} />
                      Đang theo dõi đơn hàng
                    </span>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Tự động cập nhật tiến độ
                    </p>
                  </div>
                )}
                {isException && (orderInfo.failureReason || orderInfo.rejectionReason) && (
                  <p className="w-full rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                    Lý do: {orderInfo.failureReason || orderInfo.rejectionReason}
                  </p>
                )}
              </div>
              <div className="border-t border-border p-4 sm:p-5 lg:border-l lg:border-t-0">
                <DeliveryProgress
                  status={status}
                  history={history}
                  className="border-0 p-0 shadow-none"
                />
              </div>
            </section>

            {orderInfo.driverName && (
              <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                <div className="flex min-w-0 items-center gap-3">
                  {orderInfo.driverAvatar && (
                    <img
                      src={orderInfo.driverAvatar}
                      alt={orderInfo.driverName}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                        if (event.currentTarget.nextElementSibling) {
                          event.currentTarget.nextElementSibling.style.display = "flex";
                        }
                      }}
                      className="h-12 w-12 rounded-full border border-border object-cover"
                    />
                  )}
                  <span
                    className={`h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/15 bg-secondary font-bold text-primary ${
                      orderInfo.driverAvatar ? "hidden" : "flex"
                    }`}
                    aria-label={orderInfo.driverName}
                  >
                    {orderInfo.driverName
                      .trim()
                      .split(/\s+/)
                      .slice(-2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{orderInfo.driverName}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      Tài xế SPXFood
                    </p>
                    {orderInfo.vehiclePlate && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {orderInfo.vehicleType ? `${orderInfo.vehicleType} · ` : ""}
                        {orderInfo.vehiclePlate}
                      </p>
                    )}
                  </div>
                </div>
                {orderInfo.driverPhone && (
                  <a
                    href={`tel:${orderInfo.driverPhone}`}
                    className="inline-flex items-center gap-2 rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary transition hover:bg-secondary"
                  >
                    <Phone size={17} />
                    Gọi tài xế
                  </a>
                )}
              </section>
            )}

            {isActive && (
              <section className="rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
                <DeliveryMap order={orderInfo} mode="TO_CUSTOMER" />
              </section>
            )}

            <section className="grid gap-5 lg:grid-cols-[1fr_0.85fr]">
              <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                <div>
                  <h3 className="flex items-center gap-2 font-bold">
                    <MapPin size={18} className="text-primary" />
                    Địa chỉ giao hàng
                  </h3>
                  <p className="mt-2 pl-6 text-sm leading-6 text-muted-foreground">
                    {dropoffAddress || "Chưa có thông tin địa chỉ giao hàng"}
                  </p>
                </div>
                {orderInfo.pickupAddress && (
                  <div className="border-t border-border pt-4">
                    <p className="text-xs font-semibold text-muted-foreground">LẤY HÀNG TẠI</p>
                    <p className="mt-1 text-sm">{orderInfo.pickupAddress}</p>
                  </div>
                )}
                {history.length > 0 && (
                  <details className="border-t border-border pt-4">
                    <summary className="cursor-pointer text-sm font-semibold">
                      Lịch sử cập nhật
                    </summary>
                    <ol className="mt-3 space-y-3">
                      {history.map((entry, index) => (
                        <li key={`${entry.status}-${entry.timestamp || index}`} className="flex gap-2 text-xs">
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                            <Check size={10} />
                          </span>
                          <div>
                            <p className="font-semibold">{STATUS_LABELS[entry.status] || entry.status}</p>
                            {entry.note && <p className="mt-0.5 text-muted-foreground">{entry.note}</p>}
                            {(entry.timestamp || entry.changedAt) && (
                              <time className="mt-0.5 block text-muted-foreground">
                                {new Date(entry.timestamp || entry.changedAt).toLocaleString("vi-VN")}
                              </time>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                <h3 className="font-bold">Tóm tắt đơn hàng</h3>
                <div className="mt-4 space-y-3">
                  {summaryItems.length ? (
                    summaryItems.map((item, index) => (
                      <div key={`${item}-${index}`} className="flex items-start gap-2 text-sm">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                          <ShieldCheck size={15} />
                        </span>
                        <span className="pt-1">{item}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">Thông tin món ăn chưa được cập nhật.</p>
                  )}
                </div>
                <div className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
                  <div className="flex justify-between gap-3 text-muted-foreground">
                    <span>Thanh toán</span>
                    <span className="text-right">
                      {orderInfo.isPaid
                        ? "Đã thanh toán"
                        : "Tiền mặt (COD)"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">Tổng tiền</span>
                    <span className="text-xl font-bold text-primary">
                      {formatMoney(orderInfo.codAmount ?? orderInfo.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

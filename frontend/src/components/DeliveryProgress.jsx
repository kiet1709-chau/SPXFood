import { Check, Circle, Clock3, RotateCcw } from "lucide-react";

const DELIVERY_STEPS = [
  {
    status: "PENDING",
    label: "Đơn đã xác nhận",
    description: "Đang tìm tài xế nhận đơn",
  },
  {
    status: "ASSIGNED",
    label: "Tài xế đã nhận đơn",
    description: "Tài xế đang đến nhà hàng",
  },
  {
    status: "READY_FOR_PICKUP",
    label: "Nhà hàng chuẩn bị xong",
    description: "Đơn sẵn sàng để lấy",
  },
  {
    status: "PICKED_UP",
    label: "Tài xế đã lấy món",
    description: "Đơn đang trên đường giao",
  },
  {
    status: "DELIVERING",
    label: "Đang giao hàng",
    description: "Tài xế đang đến địa chỉ nhận",
  },
  {
    status: "DELIVERED",
    label: "Giao hàng thành công",
    description: "Khách đã nhận được đơn",
  },
];

const RETURN_STEPS = [
  { status: "FAILED", label: "Giao không thành công" },
  { status: "RETURNING", label: "Đang hoàn trả về nhà hàng" },
  { status: "RETURNED", label: "Đã hoàn trả về nhà hàng" },
];

const STATUS_LABELS = {
  PENDING: "Đơn đang chờ xác nhận",
  CONFIRMED: "Đơn đã xác nhận",
  PREPARING: "Nhà hàng đang chuẩn bị",
  REJECTED: "Nhà hàng đã từ chối đơn hàng",
  READY_FOR_PICKUP: "Nhà hàng đã chuẩn bị xong",
  ASSIGNED: "Tài xế đang đến nhà hàng",
  READY_FOR_PICKUP: "Nhà hàng đã chuẩn bị xong",
  PICKED_UP: "Tài xế đã lấy món",
  DELIVERING: "Đang giao hàng",
  DELIVERED: "Giao hàng thành công",
  FAILED: "Giao hàng không thành công",
  RETURNING: "Đang hoàn trả đơn",
  RETURNED: "Đã hoàn trả đơn",
  CANCELLED: "Đơn hàng đã bị hủy",
};

function latestTimestamp(history, statuses) {
  const entry = history.filter((item) => statuses.includes(item.status)).slice(-1)[0];
  return entry?.timestamp || entry?.changedAt;
}

function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("vi-VN");
}

function ProgressStep({ label, detail, timestamp, done, current, last }) {
  return (
    <li className="flex gap-3">
      <span className="flex w-5 shrink-0 flex-col items-center">
        <span
          className={`z-10 flex h-5 w-5 items-center justify-center rounded-full ${
            done || current
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-muted-foreground"
          } ${current ? "ring-4 ring-secondary" : ""}`}
        >
          {done ? <Check size={12} strokeWidth={3} /> : current ? <Clock3 size={11} /> : <Circle size={7} />}
        </span>
        {!last && (
          <span
            className={`-mt-px min-h-7 w-0.5 flex-1 ${
              done ? "bg-primary" : "bg-border"
            }`}
          />
        )}
      </span>
      <span className={`min-w-0 pb-4 ${last ? "pb-0" : ""}`}>
        <span
          className={`block text-xs font-semibold ${
            done || current ? "text-foreground" : "text-muted-foreground"
          }`}
        >
          {label}
          {current && (
            <span className="ml-1.5 rounded-full bg-secondary px-1.5 py-0.5 text-[9px] font-bold text-primary">
              HIỆN TẠI
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">
          {timestamp || detail}
        </span>
      </span>
    </li>
  );
}

export default function DeliveryProgress({
  status = "PENDING",
  history = [],
  className = "",
}) {
  const isCancelled = status === "CANCELLED";
  const isRejected = status === "REJECTED";
  const cancelledHistory = isCancelled
    ? history.filter((entry) => entry.status !== "CANCELLED")
    : [];
  const lastBeforeCancel = cancelledHistory[cancelledHistory.length - 1]?.status;
  const resolvedStatus = isCancelled ? lastBeforeCancel || "PENDING" : status;
  const isReturnFlow = RETURN_STEPS.some(
    (step) => step.status === resolvedStatus,
  );
  const returnIndex = RETURN_STEPS.findIndex(
    (step) => step.status === resolvedStatus,
  );
  const statusIndex = {
    PENDING: -1,
    CONFIRMED: 0,
    PREPARING: 0,
    READY_FOR_PICKUP: 1,
    ASSIGNED: 1,
    PICKED_UP: 3,
    DELIVERING: 4,
    DELIVERED: 5,
  };
  const currentStepIndex = isReturnFlow
    ? DELIVERY_STEPS.findIndex((step) => step.status === "DELIVERING")
    : (statusIndex[resolvedStatus] ?? -1);
  const percent = Math.round(
    (Math.max(0, currentStepIndex) / (DELIVERY_STEPS.length - 1)) * 100,
  );
  const currentLabel = STATUS_LABELS[status] || STATUS_LABELS[resolvedStatus];
  const returnPercent = Math.round(
    (Math.max(0, returnIndex) / (RETURN_STEPS.length - 1)) * 100,
  );

  return (
    <aside
      aria-label="Tiến độ giao hàng"
      className={`rounded-2xl border border-border bg-card p-4 shadow-sm ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold">Tiến độ giao hàng</h3>
          <p className="mt-1 text-xs font-medium text-primary">{currentLabel}</p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-primary">
          {isReturnFlow ? "Hoàn trả" : `${percent}%`}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Tiến độ giao đơn đến khách"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      {isCancelled && (
        <p className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
          Đơn hàng đã bị hủy.
        </p>
      )}
      {isRejected && (
        <p className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
          Nhà hàng đã từ chối đơn hàng.
        </p>
      )}

      <ol className="mt-4">
        {DELIVERY_STEPS.map((step, index) => {
          const reached =
            index < currentStepIndex ||
            (isReturnFlow &&
              index <=
                DELIVERY_STEPS.findIndex(
                  (deliveryStep) => deliveryStep.status === "DELIVERING",
                )) ||
            status === "DELIVERED";
          const current =
            !isReturnFlow &&
            !isCancelled &&
            status !== "DELIVERED" &&
            index === currentStepIndex;
          const timestamp = formatTime(
            latestTimestamp(history, [step.status]),
          );
          return (
            <ProgressStep
              key={step.status}
              label={step.label}
              detail={step.description}
              timestamp={timestamp}
              done={reached || (isCancelled && index < currentStepIndex)}
              current={current}
              last={index === DELIVERY_STEPS.length - 1}
            />
          );
        })}
      </ol>

      {isReturnFlow && (
        <div className="mt-4 border-t border-border pt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-destructive">
              <RotateCcw size={14} />
              Luồng hoàn trả
            </h4>
            <span className="text-[10px] font-semibold text-muted-foreground">
              {returnPercent}% hoàn tất
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Tiến độ hoàn trả đơn"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={returnPercent}
            className="mb-4 h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-destructive transition-[width] duration-500"
              style={{ width: `${returnPercent}%` }}
            />
          </div>
          <ol>
            {RETURN_STEPS.map((step, index) => {
              const done = index < returnIndex || status === "RETURNED";
              const current =
                !isCancelled && status !== "RETURNED" && index === returnIndex;
              const timestamp = formatTime(
                latestTimestamp(history, [step.status]),
              );
              return (
                <ProgressStep
                  key={step.status}
                  label={step.label}
                  detail={STATUS_LABELS[step.status]}
                  timestamp={timestamp}
                  done={done}
                  current={current}
                  last={index === RETURN_STEPS.length - 1}
                />
              );
            })}
          </ol>
        </div>
      )}
    </aside>
  );
}

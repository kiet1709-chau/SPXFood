import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Store, CheckCircle2, Clock, XCircle, Power } from "lucide-react";
import api from "@/lib/axios";

const initialForm = {
  name: "",
  category: "Cơm & Món Việt",
  address: "",
  latitude: "",
  longitude: "",
  phone: "",
  email: "",
  deliveryTime: "20-30 phút",
  description: "",
  logo: "",
  coverImage: "",
  isActive: true,
};

const RestaurantProfilePage = () => {
  const [restaurant, setRestaurant] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchMyRestaurant = async () => {
    try {
      setLoading(true);
      const res = await api.get("/restaurants/my-restaurant");
      const data = res.data.data;
      setRestaurant(data);
      setForm({
        name: data.name || "",
        category: data.category || "Cơm & Món Việt",
        address: data.address || "",
        latitude: data.coordinates?.lat == null ? "" : String(data.coordinates.lat),
        longitude: data.coordinates?.lng == null ? "" : String(data.coordinates.lng),
        phone: data.phone || "",
        email: data.email || "",
        deliveryTime: data.deliveryTime || "20-30 phút",
        description: data.description || "",
        logo: data.logo || "",
        coverImage: data.coverImage || "",
        isActive: data.isActive ?? true,
      });
    } catch (err) {
      if (err.response?.status === 404) {
        setRestaurant(null);
      } else {
        toast.error(err.response?.data?.message || "Lỗi tải thông tin nhà hàng.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyRestaurant();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.category.trim() || !form.address.trim()) {
      return toast.error("Vui lòng nhập đầy đủ Tên quán, Danh mục và Địa chỉ.");
    }

    try {
      setSaving(true);
      if ((form.latitude === "") !== (form.longitude === "")) {
        setSaving(false);
        return toast.error("Hãy nhập cả vĩ độ và kinh độ.");
      }
      const coordinates =
        form.latitude === "" && form.longitude === ""
          ? null
          : { lat: Number(form.latitude), lng: Number(form.longitude) };
      if (
        coordinates &&
        (!Number.isFinite(coordinates.lat) ||
          !Number.isFinite(coordinates.lng) ||
          Math.abs(coordinates.lat) > 90 ||
          Math.abs(coordinates.lng) > 180)
      ) {
        setSaving(false);
        return toast.error("Vui lòng nhập tọa độ hợp lệ.");
      }
      const payload = { ...form, coordinates };
      if (restaurant) {
        const res = await api.put("/restaurants/my-restaurant", payload);
        setRestaurant(res.data.data);
        toast.success("Đã cập nhật thông tin nhà hàng!");
      } else {
        const res = await api.post("/restaurants", payload);
        setRestaurant(res.data.data);
        toast.success("Đã đăng ký hồ sơ nhà hàng! Vui lòng chờ Admin phê duyệt.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Lưu thông tin thất bại.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!restaurant) return;
    try {
      const nextStatus = !restaurant.isActive;
      const res = await api.put("/restaurants/my-restaurant", { isActive: nextStatus });
      setRestaurant(res.data.data);
      setForm((prev) => ({ ...prev, isActive: nextStatus }));
      toast.success(nextStatus ? "Quán đã MỞ CỬA nhận đơn!" : "Quán đã TẠM ĐÓNG CỬA.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể đổi trạng thái hoạt động.");
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border bg-white p-8 text-center text-gray-500">
        Đang tải thông tin nhà hàng...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Banner trạng thái duyệt & Mở/Đóng cửa */}
      {restaurant ? (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-500">Trạng thái duyệt:</span>
              {restaurant.approvalStatus === "APPROVED" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                  <CheckCircle2 size={14} /> Đã duyệt hoạt động
                </span>
              )}
              {restaurant.approvalStatus === "PENDING" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                  <Clock size={14} /> Chờ Admin phê duyệt
                </span>
              )}
              {restaurant.approvalStatus === "REJECTED" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                  <XCircle size={14} /> Bị từ chối
                </span>
              )}
            </div>
            {restaurant.approvalStatus === "REJECTED" && restaurant.rejectionReason && (
              <p className="text-xs text-red-600">
                Lý do từ chối: {restaurant.rejectionReason} (Hãy cập nhật lại hồ sơ bên dưới để gửi duyệt lại).
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleActive}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition ${
              restaurant.isActive
                ? "bg-green-600 hover:bg-green-700"
                : "bg-gray-500 hover:bg-gray-600"
            }`}
          >
            <Power size={16} />
            {restaurant.isActive ? "Đang Mở Cửa (Bấm để Đóng)" : "Đang Đóng Cửa (Bấm để Mở)"}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          <p className="font-semibold">Bạn chưa có thông tin cửa hàng trên hệ thống!</p>
          <p className="mt-1">
            Hãy điền biểu mẫu bên dưới để tạo hồ sơ nhà hàng trước khi thêm món ăn.
          </p>
        </div>
      )}

      {/* Form thông tin nhà hàng */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-2 border-b pb-4">
          <Store className="text-green-600" size={22} />
          <h2 className="text-lg font-bold text-gray-800">
            {restaurant ? "Cập nhật thông tin cửa hàng" : "Đăng ký hồ sơ nhà hàng mới"}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Tên nhà hàng / quán ăn <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="VD: Cơm Tấm Sài Gòn 199"
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-green-600 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Danh mục ẩm thực chính <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="category"
              value={form.category}
              onChange={handleChange}
              placeholder="VD: Cơm, Trà sữa, Bún phở, Đồ ăn vặt..."
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-green-600 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Địa chỉ quán <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="VD: 300A Nguyễn Tất Thành, Quận 4, TP.HCM"
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-green-600 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2 rounded-xl border border-green-100 bg-green-50/60 p-4">
            <p className="text-sm font-semibold text-gray-800">Vị trí bản đồ (tùy chọn)</p>
            <p className="mt-1 text-xs text-gray-600">
              Nhập tọa độ chính xác của nhà hàng để hiển thị điểm lấy hàng trên bản đồ tài xế.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-gray-700">
                Vĩ độ
                <input
                  type="number"
                  name="latitude"
                  min="-90"
                  max="90"
                  step="any"
                  value={form.latitude}
                  onChange={handleChange}
                  placeholder="Ví dụ: 10.762622"
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-green-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Kinh độ
                <input
                  type="number"
                  name="longitude"
                  min="-180"
                  max="180"
                  step="any"
                  value={form.longitude}
                  onChange={handleChange}
                  placeholder="Ví dụ: 106.660172"
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-green-600 focus:outline-none"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Số điện thoại liên hệ
            </label>
            <input
              type="text"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="0901234567"
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-green-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Thời gian chuẩn bị dự kiến
            </label>
            <input
              type="text"
              name="deliveryTime"
              value={form.deliveryTime}
              onChange={handleChange}
              placeholder="20-30 phút"
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-green-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Link ảnh Logo quán (URL)
            </label>
            <input
              type="text"
              name="logo"
              value={form.logo}
              onChange={handleChange}
              placeholder="https://..."
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-green-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Link ảnh bìa Cover (URL)
            </label>
            <input
              type="text"
              name="coverImage"
              value={form.coverImage}
              onChange={handleChange}
              placeholder="https://..."
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-green-600 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Mô tả ngắn về nhà hàng
            </label>
            <textarea
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              placeholder="Giới thiệu đôi nét về món đặc trưng của quán..."
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-green-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-green-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : restaurant ? "Lưu thay đổi" : "Tạo hồ sơ nhà hàng"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RestaurantProfilePage;
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search, Tag, X, Utensils } from "lucide-react";
import api from "@/lib/axios";

const DEFAULT_CATEGORIES = ["Bún", "Cơm", "Món Nước", "Bánh Mì", "Thức Uống"];

const emptyFoodForm = {
  name: "",
  category: "Cơm",
  price: "",
  desc: "",
  image: "",
  popular: false,
  isAvailable: true,
};

const RestaurantMenuPage = () => {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [hasRestaurant, setHasRestaurant] = useState(true);

  // Modal Thêm / Sửa món
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [foodForm, setFoodForm] = useState(emptyFoodForm);
  const [submitting, setSubmitting] = useState(false);

  // Modal Đổi tên danh mục
  const [renameModal, setRenameModal] = useState({ open: false, oldName: "", newName: "" });

  const fetchMyFoods = async () => {
    try {
      setLoading(true);
      const res = await api.get("/foods/my-foods");
      setFoods(res.data.data || []);
      setCategories(res.data.categories || []);
      setHasRestaurant(true);
    } catch (err) {
      if (err.response?.status === 404) {
        setHasRestaurant(false);
      } else {
        toast.error(err.response?.data?.message || "Lỗi tải danh sách thực đơn.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyFoods();
  }, []);

  const openAddModal = () => {
    setEditingFood(null);
    setFoodForm({
      ...emptyFoodForm,
      category: selectedCategory !== "ALL" ? selectedCategory : "Cơm",
    });
    setModalOpen(true);
  };

  const openEditModal = (food) => {
    setEditingFood(food);
    setFoodForm({
      name: food.name,
      category: food.category,
      price: food.price,
      desc: food.desc || "",
      image: food.image || "",
      popular: Boolean(food.popular),
      isAvailable: food.isAvailable !== false,
    });
    setModalOpen(true);
  };

  const handleSaveFood = async (e) => {
    e.preventDefault();
    if (!foodForm.name.trim() || !foodForm.category.trim() || Number(foodForm.price) <= 0) {
      return toast.error("Tên món, danh mục không được để trống và giá phải lớn hơn 0.");
    }

    try {
      setSubmitting(true);
      if (editingFood) {
        await api.put(`/foods/${editingFood._id}`, foodForm);
        toast.success("Đã cập nhật món ăn!");
      } else {
        await api.post("/foods", foodForm);
        toast.success("Đã thêm món ăn mới!");
      }
      setModalOpen(false);
      fetchMyFoods();
    } catch (err) {
      toast.error(err.response?.data?.message || "Lưu món ăn thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAvailability = async (food) => {
    try {
      const nextState = !(food.isAvailable !== false);
      const res = await api.patch(`/foods/${food._id}/availability`, {
        isAvailable: nextState,
      });
      setFoods((prev) =>
        prev.map((item) => (item._id === food._id ? res.data.data : item))
      );
      toast.success(
        nextState ? `Đã mở bán lại "${food.name}"` : `Đã tạm tắt "${food.name}" (Hết món)`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể đổi trạng thái món.");
    }
  };

  const handleDeleteFood = async (food) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa món "${food.name}" khỏi thực đơn?`)) return;
    try {
      await api.delete(`/foods/${food._id}`);
      toast.success("Đã xóa món ăn.");
      fetchMyFoods();
    } catch (err) {
      toast.error(err.response?.data?.message || "Xóa món ăn thất bại.");
    }
  };

  const handleRenameCategory = async (e) => {
    e.preventDefault();
    if (!renameModal.newName.trim()) return;
    try {
      await api.put("/foods/categories/rename", {
        oldCategory: renameModal.oldName,
        newCategory: renameModal.newName.trim(),
      });
      toast.success("Đã đổi tên danh mục!");
      if (selectedCategory === renameModal.oldName) {
        setSelectedCategory(renameModal.newName.trim());
      }
      setRenameModal({ open: false, oldName: "", newName: "" });
      fetchMyFoods();
    } catch (err) {
      toast.error(err.response?.data?.message || "Đổi tên danh mục thất bại.");
    }
  };

  if (!hasRestaurant && !loading) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-800">
        Bạn cần tạo <strong>Hồ sơ nhà hàng</strong> ở tab đầu tiên trước khi quản lý thực đơn.
      </div>
    );
  }

  const allCategoryOptions = Array.from(new Set([...DEFAULT_CATEGORIES, ...categories]));

  const filteredFoods = foods.filter((food) => {
    const matchCat = selectedCategory === "ALL" || food.category === selectedCategory;
    const matchSearch =
      !searchTerm.trim() ||
      food.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      food.category.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Thanh công cụ trên cùng */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên món hoặc danh mục..."
            className="w-full rounded-xl border border-gray-200 py-2 pl-10 pr-4 text-sm focus:border-green-600 focus:outline-none"
          />
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
        >
          <Plus size={18} /> Thêm món ăn mới
        </button>
      </div>

      {/* Thanh Danh mục món ăn */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedCategory("ALL")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            selectedCategory === "ALL"
              ? "bg-green-600 text-white"
              : "bg-white text-gray-600 border hover:bg-gray-50"
          }`}
        >
          Tất cả ({foods.length})
        </button>

        {categories.map((cat) => (
          <div
            key={cat}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCategory === cat
                ? "bg-green-600 text-white"
                : "bg-white text-gray-700 border hover:bg-gray-50"
            }`}
          >
            <button onClick={() => setSelectedCategory(cat)}>
              {cat} ({foods.filter((f) => f.category === cat).length})
            </button>
            <button
              title="Đổi tên danh mục"
              onClick={() => setRenameModal({ open: true, oldName: cat, newName: cat })}
              className="opacity-70 hover:opacity-100"
            >
              <Pencil size={12} />
            </button>
          </div>
        ))}
      </div>

      {/* Bảng danh sách món ăn */}
      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">Đang tải thực đơn...</div>
        ) : filteredFoods.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            <Utensils className="mx-auto mb-2 text-gray-300" size={36} />
            <p className="text-sm font-medium">Chưa có món ăn nào phù hợp.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Món ăn</th>
                  <th className="px-4 py-3.5">Danh mục</th>
                  <th className="px-4 py-3.5">Giá bán</th>
                  <th className="px-4 py-3.5 text-center">Trạng thái phục vụ</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredFoods.map((food) => {
                  const available = food.isAvailable !== false;
                  return (
                    <tr key={food._id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              food.image ||
                              "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=120&q=80"
                            }
                            alt={food.name}
                            className="h-12 w-12 rounded-xl object-cover border"
                          />
                          <div>
                            <p className="font-semibold text-gray-800">{food.name}</p>
                            {food.desc && (
                              <p className="max-w-xs truncate text-xs text-gray-400">
                                {food.desc}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                          <Tag size={12} /> {food.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-gray-800">
                        {Number(food.price).toLocaleString("vi-VN")} đ
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(food)}
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold transition ${
                            available
                              ? "bg-green-100 text-green-700 hover:bg-green-200"
                              : "bg-red-100 text-red-700 hover:bg-red-200"
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              available ? "bg-green-600" : "bg-red-500"
                            }`}
                          />
                          {available ? "Còn món" : "Hết món"}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditModal(food)}
                            className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                            title="Sửa món"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteFood(food)}
                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                            title="Xóa món"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Thêm / Sửa món */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-gray-800">
                {editingFood ? "Cập nhật món ăn" : "Thêm món ăn mới"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFood} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Tên món ăn <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={foodForm.name}
                  onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
                  placeholder="VD: Cơm tấm sườn bì chả"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Danh mục <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={foodForm.category}
                    onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none"
                    required
                  >
                    {allCategoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Giá bán (VNĐ) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={foodForm.price}
                    onChange={(e) => setFoodForm({ ...foodForm, price: e.target.value })}
                    placeholder="45000"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Link hình ảnh món ăn (URL)
                </label>
                <input
                  type="text"
                  value={foodForm.image}
                  onChange={(e) => setFoodForm({ ...foodForm, image: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Mô tả món ăn
                </label>
                <textarea
                  rows={2}
                  value={foodForm.desc}
                  onChange={(e) => setFoodForm({ ...foodForm, desc: e.target.value })}
                  placeholder="Thành phần, khẩu phần..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={foodForm.isAvailable}
                    onChange={(e) =>
                      setFoodForm({ ...foodForm, isAvailable: e.target.checked })
                    }
                    className="h-4 w-4 accent-green-600"
                  />
                  Đang phục vụ (Còn món)
                </label>

                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={foodForm.popular}
                    onChange={(e) =>
                      setFoodForm({ ...foodForm, popular: e.target.checked })
                    }
                    className="h-4 w-4 accent-green-600"
                  />
                  Món nổi bật
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {submitting ? "Đang lưu..." : "Lưu món ăn"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Đổi tên danh mục */}
      {renameModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-gray-800">Đổi tên danh mục</h3>
            <form onSubmit={handleRenameCategory} className="mt-3 space-y-3">
              <input
                type="text"
                value={renameModal.newName}
                onChange={(e) =>
                  setRenameModal({ ...renameModal, newName: e.target.value })
                }
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameModal({ open: false, oldName: "", newName: "" })}
                  className="rounded-xl border px-3.5 py-1.5 text-sm text-gray-600"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-green-600 px-4 py-1.5 text-sm font-semibold text-white"
                >
                  Cập nhật
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantMenuPage;
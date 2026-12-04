import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { fetchFoods, fetchRestaurants } from '../services/api';
import { useCart } from '../context/CartContext';

const FOOD_CATEGORIES = ['All', 'Bún', 'Cơm', 'Món Nước', 'Bánh Mì', 'Thức Uống'];

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState('');
  const [foods, setFoods] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // State cho màn hình nhỏ (Modal) xem chi tiết món ăn
  const [selectedFood, setSelectedFood] = useState(null);
  const [modalQty, setModalQty] = useState(1);

  const { items, totalAmount, addItem, updateQuantity } = useCart();
  const navigate = useNavigate();

  // Tải danh sách nhà hàng
  useEffect(() => {
    fetchRestaurants().then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setRestaurants(res.data);
      }
    });
  }, []);

  // Tải danh sách món ăn theo nhà hàng, danh mục và từ khóa
  useEffect(() => {
    const categoryParam = activeCategory === 'All' ? '' : activeCategory;
    fetchFoods({
      q: searchQuery,
      category: categoryParam,
      restaurantId: selectedRestaurant
    }).then((res) => {
      if (res.success) setFoods(res.data);
    });
  }, [searchQuery, activeCategory, selectedRestaurant]);

  const currentRestaurantObj = restaurants.find(
    (r) => (r.id || r._id) === selectedRestaurant
  );

  // Phí ship tối thiểu 15.000đ, miễn phí cho đơn từ 100.000đ
  const shippingFee = totalAmount === 0 || totalAmount >= 100000 ? 0 : 15000;
  const finalTotal = totalAmount + shippingFee;
  const remainingForFreeShip = Math.max(0, 100000 - totalAmount);

  const openFoodModal = (food) => {
    setSelectedFood(food);
    setModalQty(1);
  };

  const handleConfirmModalAdd = async () => {
    if (!selectedFood) return;
    const id = selectedFood.id || selectedFood._id;
    await addItem(id, modalQty);
    setSelectedFood(null);
  };

  return (
    <div className="min-h-screen bg-transparent text-gray-900">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* ==================== CỘT TRÁI: THỰC ĐƠN & NHÀ HÀNG (8 cột) ==================== */}
        <div className="space-y-6 lg:col-span-8">
          {/* Thanh tiêu đề nhà hàng + Ô tìm kiếm */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium text-gray-400">
                {new Date().toLocaleDateString('vi-VN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
              <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
                {currentRestaurantObj ? currentRestaurantObj.name : 'Nhà hàng SPXFood'}
              </h1>
            </div>

            <div className="relative w-full sm:w-72">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-gray-400">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M16.65 10.82a5.83 5.83 0 11-11.66 0 5.83 5.83 0 0111.66 0z" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm món ăn..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:border-[#246B4B] focus:outline-none"
              />
            </div>
          </div>

          {/* Thanh chọn nhanh Nhà hàng */}
          {restaurants.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedRestaurant('')}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedRestaurant === ''
                    ? 'bg-[#246B4B] text-white'
                    : 'border border-gray-200 bg-white text-gray-600 hover:border-[#246B4B]'
                }`}
              >
                Tất cả nhà hàng
              </button>
              {restaurants.map((rest) => {
                const restId = rest.id || rest._id;
                const active = selectedRestaurant === restId;
                return (
                  <button
                    key={restId}
                    type="button"
                    onClick={() => setSelectedRestaurant(restId)}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#246B4B] text-white'
                        : 'border border-gray-200 bg-white text-gray-600 hover:border-[#246B4B]'
                    }`}
                  >
                    {rest.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Bộ lọc danh mục */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800">Khám phá món ngon</h2>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setSelectedRestaurant('');
                  setSearchQuery('');
                }}
                className="text-xs font-bold text-[#246B4B] hover:underline"
              >
                Xem tất cả
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {FOOD_CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#246B4B] text-white shadow-sm'
                        : 'bg-white text-gray-600 hover:bg-emerald-50 hover:text-[#246B4B]'
                    }`}
                  >
                    {cat === 'All' ? 'Tất cả' : cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lưới danh sách món ăn 3 cột */}
          {foods.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center text-sm text-gray-500">
              Không tìm thấy món ăn phù hợp.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {foods.map((food) => {
                const id = food.id || food._id;
                return (
                  <div
                    key={id}
                    onClick={() => openFoodModal(food)}
                    className="group flex cursor-pointer flex-col justify-between rounded-2xl bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div>
                      <div className="mb-3 flex justify-center">
                        <img
                          src={food.image}
                          alt={food.name}
                          className="h-32 w-32 rounded-full object-cover shadow-sm transition duration-300 group-hover:scale-105"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <h3 className="line-clamp-1 text-sm font-bold text-gray-900 group-hover:text-[#246B4B]">
                          {food.name}
                        </h3>
                        <span className="shrink-0 text-sm font-extrabold text-[#246B4B]">
                          {Number(food.price).toLocaleString('vi-VN')}đ
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-2 text-[11px] text-gray-400">
                        {food.desc || 'Nguyên liệu tươi ngon chế biến mỗi ngày'}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-500">
                        ★ {(food.rating || 5.0).toFixed(1)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addItem(id, 1);
                        }}
                        className="rounded-lg bg-[#246B4B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1d573d]"
                      >
                        Thêm vào giỏ
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ==================== CỘT PHẢI: BẢNG ĐƠN HÀNG CỦA TÔI (4 cột) ==================== */}
        <aside className="h-fit rounded-3xl border border-gray-100 bg-white p-6 shadow-sm lg:sticky lg:top-20 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <h2 className="text-xl font-extrabold text-gray-900">Đơn hàng của tôi</h2>
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#246B4B]">
              {items.reduce((sum, i) => sum + i.quantity, 0)} món
            </span>
          </div>

          {/* Danh sách món đã thêm vào giỏ */}
          <div className="mt-4 max-h-80 space-y-4 overflow-y-auto pr-1">
            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 py-10 text-center text-xs text-gray-400">
                Chưa có món nào. Bấm <b>Thêm vào giỏ</b> bên trái để thêm món!
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.foodId}
                  className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-12 w-12 shrink-0 rounded-full object-cover"
                    />
                    <div>
                      <h4 className="line-clamp-1 text-xs font-bold text-gray-900">
                        {item.name}
                      </h4>
                      <p className="text-[11px] text-gray-400">Phần tiêu chuẩn</p>
                      <p className="mt-0.5 text-xs font-extrabold text-[#246B4B]">
                        {(item.price * item.quantity).toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.foodId, 0)}
                      className="text-gray-400 hover:text-red-500"
                      title="Xóa món"
                    >
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.foodId, item.quantity + 1)}
                        className="flex h-5 w-5 items-center justify-center rounded border border-gray-300 text-xs font-bold text-gray-700 hover:border-[#246B4B] hover:text-[#246B4B]"
                      >
                        +
                      </button>
                      <span className="w-5 text-center text-xs font-bold">
                        {String(item.quantity).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.foodId, item.quantity - 1)}
                        className="flex h-5 w-5 items-center justify-center rounded border border-gray-300 text-xs font-bold text-gray-700 hover:border-[#246B4B] hover:text-[#246B4B]"
                      >
                        −
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Nhắc nhở phí giao hàng tối thiểu 15.000đ */}
          <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
            <p className="font-semibold">
              Lưu ý: Phí giao hàng tối thiểu là <span className="font-extrabold">15.000đ</span>.
            </p>
            {totalAmount > 0 && remainingForFreeShip > 0 ? (
              <p className="mt-0.5 text-amber-700">
                Mua thêm <span className="font-bold">{remainingForFreeShip.toLocaleString('vi-VN')}đ</span> để được miễn phí vận chuyển.
              </p>
            ) : totalAmount >= 100000 ? (
              <p className="mt-0.5 font-semibold text-[#246B4B]">
                ✓ Đơn hàng từ 100.000đ được miễn phí giao hàng!
              </p>
            ) : (
              <p className="mt-0.5 text-amber-700">
                Miễn phí giao hàng cho đơn từ 100.000đ trở lên.
              </p>
            )}
          </div>

          {/* Tổng tiền Tạm tính / Phí giao hàng / Tổng cộng */}
          <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-xs">
            <div className="flex justify-between text-gray-500">
              <span>Tạm tính</span>
              <span className="font-bold text-gray-800">
                {totalAmount.toLocaleString('vi-VN')}đ
              </span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Phí giao hàng</span>
              <span className="font-bold text-[#246B4B]">
                {totalAmount === 0
                  ? 'Từ 15.000đ'
                  : shippingFee === 0
                  ? 'Miễn phí'
                  : `${shippingFee.toLocaleString('vi-VN')}đ`}
              </span>
            </div>
            <div className="flex justify-between border-t border-gray-100 pt-2.5 text-sm font-extrabold text-gray-900">
              <span>Tổng cộng</span>
              <span className="text-[#246B4B]">{finalTotal.toLocaleString('vi-VN')}đ</span>
            </div>
          </div>

          {/* Phương thức thanh toán: Chỉ giữ Tiền mặt */}
          <div className="mt-5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">
              Phương thức thanh toán
            </h3>
            <div className="mt-2 flex items-center justify-between rounded-xl border border-gray-900 bg-gray-900 px-4 py-2.5 text-xs font-semibold text-white">
              <span>💵 Tiền mặt (COD)</span>
              <span className="rounded bg-white/15 px-2 py-0.5 text-[10px]">Mặc định</span>
            </div>
          </div>

          {/* Nút Thanh toán */}
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => navigate('/cart')}
            className="mt-5 w-full rounded-xl bg-[#246B4B] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1d573d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Thanh toán
          </button>
        </aside>
      </div>

      {/* ==================== MÀN HÌNH NHỎ (MODAL) CHI TIẾT MÓN ĂN ==================== */}
      {selectedFood && (
        <div
          onClick={() => setSelectedFood(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setSelectedFood(null)}
              className="absolute right-3.5 top-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-gray-100 hover:text-gray-900"
              title="Đóng"
            >
              ✕
            </button>

            <img
              src={selectedFood.image}
              alt={selectedFood.name}
              className="h-56 w-full object-cover"
            />

            <div className="space-y-4 p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-[#246B4B]">
                    {selectedFood.category}
                  </span>
                  <span className="text-xs font-bold text-amber-500">
                    ★ {(selectedFood.rating || 5.0).toFixed(1)}
                  </span>
                </div>

                <h3 className="mt-2 text-xl font-extrabold text-gray-900">
                  {selectedFood.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
                  {selectedFood.desc || 'Nguyên liệu tươi ngon, chế biến nóng hổi mỗi ngày theo công thức chuẩn vị SPXFood.'}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                <div>
                  <span className="text-xs text-gray-400">Đơn giá</span>
                  <p className="text-lg font-extrabold text-[#246B4B]">
                    {Number(selectedFood.price).toLocaleString('vi-VN')}đ
                  </p>
                </div>

                {/* Bộ chọn số lượng */}
                <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1">
                  <button
                    type="button"
                    onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-gray-700 shadow-sm hover:text-[#246B4B]"
                  >
                    −
                  </button>
                  <span className="w-7 text-center text-sm font-bold">{modalQty}</span>
                  <button
                    type="button"
                    onClick={() => setModalQty((q) => q + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#246B4B] text-sm font-bold text-white shadow-sm hover:bg-[#1d573d]"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirmModalAdd}
                className="w-full rounded-xl bg-[#246B4B] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1d573d]"
              >
                Thêm vào giỏ • {(selectedFood.price * modalQty).toLocaleString('vi-VN')}đ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
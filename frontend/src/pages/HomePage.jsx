import { useEffect, useState } from "react";
import { Link } from "react-router";
import { fetchFoods } from "../services/api";
import { useCart } from "../context/CartContext";

const CATEGORIES = [
  {
    name: "Pizza",
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=200&q=80"
  },
  {
    name: "Burger",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200&q=80"
  },
  {
    name: "Noodle",
    image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=200&q=80"
  },
  {
    name: "Rice",
    image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=200&q=80"
  },
  {
    name: "Sushi",
    image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=200&q=80"
  },
  {
    name: "Salad",
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200&q=80"
  },
  {
    name: "Drink",
    image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=200&q=80"
  },
  {
    name: "Dessert",
    image: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=200&q=80"
  }
];

const WHY_CHOOSE_SPXFOOD = [
  {
    title: "Nhanh nhất",
    desc: "SPXFood kết nối trực tiếp với bếp nhà hàng và đội ngũ giao hàng tốc hành, đảm bảo món ăn luôn nóng hổi khi đến tay bạn."
  },
  {
    title: "Dễ dàng nhất",
    desc: "Chỉ với vài cú nhấp chuột trên website SPXFood, bạn đã có thể tìm kiếm thực đơn, chọn món và đặt đơn ngay lập tức mà không cần thao tác rườm rà."
  },
  {
    title: "Đáp ứng mọi nhu cầu",
    desc: "Từ Pizza, Burger, Sushi đến Cơm, Mì, Salad thanh đạm hay Đồ uống tráng miệng — thực đơn đa dạng luôn sẵn sàng chiều lòng mọi khẩu vị."
  },
  {
    title: "Thanh toán dễ dàng",
    desc: "Giao và nhận đồ ăn linh hoạt với nhiều hình thức thanh toán tiện lợi: Tiền mặt (COD), Chuyển khoản VietQR hoặc Ví điện tử (MoMo / ZaloPay)."
  },
  {
    title: "Nhiều ưu đãi hơn",
    desc: "Tự động miễn phí giao hàng cho các đơn từ 100.000đ cùng nhiều chương trình giảm giá hấp dẫn từ hệ thống nhà hàng đối tác SPXFood."
  }
];

export default function HomePage() {
  const [foods, setFoods] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [favorites, setFavorites] = useState({});
  const { addItem } = useCart();

  useEffect(() => {
    fetchFoods({ category: selectedCategory }).then((res) => {
      if (res.success) setFoods(res.data);
    });
  }, [selectedCategory]);

  const toggleFavorite = (id) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-transparent text-gray-900">
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-6 sm:px-6 pb-16">
        {/* Hero Banner */}
        <section className="flex flex-col justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#E6F3EC] to-[#D5ECE0] p-8 md:flex-row md:items-center">
          <div className="max-w-lg space-y-4">
            <h1 className="text-4xl font-black leading-tight text-[#246B4B] md:text-5xl">
              Good Food, <br /> Good Mood!
            </h1>
            <p className="text-gray-600">
              Order your favorite meals from top restaurants, delivered fast to your door.
            </p>
            <Link
              to="/restaurants"
              className="inline-flex items-center gap-2 rounded-full bg-[#246B4B] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1d573d]"
            >
              Order Now →
            </Link>
          </div>
          <img
            src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600"
            alt="Featured meal"
            className="h-56 w-full rounded-2xl object-cover shadow-md md:w-80"
          />
        </section>

        {/* Browse by Category có hình ảnh minh họa */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="border-l-4 border-[#246B4B] pl-3 text-xl font-bold text-gray-800">
              Browse by Category
            </h2>
            {selectedCategory ? (
              <button
                onClick={() => setSelectedCategory("")}
                className="text-sm font-semibold text-[#246B4B] hover:underline"
              >
                Clear filter ({selectedCategory})
              </button>
            ) : (
              <Link to="/restaurants" className="text-sm font-semibold text-[#246B4B] hover:underline">
                View All →
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 md:grid-cols-8">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(active ? "" : cat.name)}
                  className={`group flex flex-col items-center justify-center rounded-2xl border p-3.5 text-center transition ${
                    active
                      ? "border-[#246B4B] bg-[#246B4B] text-white shadow-md"
                      : "border-gray-100 bg-white text-gray-700 shadow-sm hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/60"
                  }`}
                >
                  <div
                    className={`mb-2.5 h-14 w-14 overflow-hidden rounded-full border-2 shadow-sm transition ${
                      active ? "border-white" : "border-emerald-50 group-hover:border-emerald-200"
                    }`}
                  >
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
                    />
                  </div>
                  <span className="text-sm font-bold">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Popular Foods */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="border-l-4 border-[#246B4B] pl-3 text-xl font-bold text-gray-800">
              Popular Foods
            </h2>
            <Link to="/restaurants" className="text-sm font-semibold text-[#246B4B] hover:underline">
              View All →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {foods.map((food) => {
              const id = food.id || food._id;
              return (
                <div
                  key={id}
                  className="flex flex-col justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="relative mb-3">
                      <img
                        src={food.image}
                        alt={food.name}
                        className="h-40 w-full rounded-xl object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => toggleFavorite(id)}
                        className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-500 shadow-sm hover:text-red-500"
                      >
                        {favorites[id] ? "♥" : "♡"}
                      </button>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-gray-900">{food.name}</h3>
                      <span className="shrink-0 text-sm font-extrabold text-[#246B4B]">
                        {Number(food.price).toLocaleString("vi-VN")}đ
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-gray-500">{food.desc}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between pt-2">
                    <span className="text-xs font-semibold text-amber-500">
                      ★ {(food.rating || 5.0).toFixed(1)}
                    </span>
                    <button
                      onClick={() => addItem(id, 1)}
                      className="rounded-lg bg-[#246B4B] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1d573d]"
                    >
                      Add to cart
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ==================== PHẦN GIỚI THIỆU & CÂU HỎI THƯỜNG GẶP CUỐI TRANG ==================== */}
        <section className="space-y-10 rounded-3xl border border-gray-100 bg-white p-6 sm:p-10 shadow-sm">
          {/* Khối 1: Vì sao bạn nên Order trên SPXFood? */}
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
              Vì sao bạn nên Order trên <span className="text-[#246B4B]">SPXFood</span>?
            </h2>

            <ul className="space-y-3.5 text-sm sm:text-base text-gray-700 leading-relaxed">
              {WHY_CHOOSE_SPXFOOD.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-1 shrink-0 font-bold text-[#246B4B]">✓</span>
                  <p>
                    <strong className="font-bold text-gray-900">{item.title}</strong> - {item.desc}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <hr className="border-gray-100" />

          {/* Khối 2: Những câu hỏi thường gặp */}
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
              Những câu hỏi thường gặp
            </h2>

            <div className="space-y-2.5 pt-1">
              <h3 className="text-lg font-bold text-[#246B4B]">
                SPXFood là gì?
              </h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                <strong>SPXFood</strong> là nền tảng đặt đồ ăn trực tuyến và giao hàng nhanh tiện lợi, giúp kết nối thực khách với hàng loạt nhà hàng và quán ăn chất lượng. Chúng tôi sắp xếp khoa học tất cả các món ăn, danh mục ẩm thực và thực đơn yêu thích của bạn để việc tìm kiếm và đặt món diễn ra nhanh chóng nhất có thể. Chỉ với vài thao tác đơn giản trên <strong>SPXFood</strong>, bạn đã có thể thưởng thức trọn vẹn từ bữa sáng năng lượng, bữa trưa văn phòng đến những món ăn vặt và tráng miệng hấp dẫn được giao tận nơi.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

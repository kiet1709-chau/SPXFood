import { Link } from "react-router";

export default function Footer() {
  return (
    <footer className="border-t border-emerald-900/40 bg-[oklch(0.18_0.02_150)] text-gray-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Cột 1: Thương hiệu */}
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/logo.svg"
                alt="SPXFood Logo"
                className="h-9 w-9 rounded-lg bg-white/10 p-1 object-contain"
              />
              <span className="text-xl font-black tracking-tight text-white">
                SPX<span className="text-emerald-400">Food</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-gray-400">
              Nền tảng đặt đồ ăn trực tuyến và giao hàng tốc hành. Kết nối thực khách với hàng trăm món ngon chất lượng mỗi ngày.
            </p>
          </div>

          {/* Cột 2: Khám phá */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Khám phá
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition hover:text-emerald-400">
                  Trang chủ
                </Link>
              </li>
              <li>
                <Link to="/restaurants" className="transition hover:text-emerald-400">
                  Danh sách nhà hàng
                </Link>
              </li>
              <li>
                <Link to="/search" className="transition hover:text-emerald-400">
                  Thực đơn món ăn
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition hover:text-emerald-400">
                  Giỏ hàng & Thanh toán
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 3: Tài khoản & Đối tác */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Tài khoản & Đối tác
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/profile" className="transition hover:text-emerald-400">
                  Thông tin tài khoản
                </Link>
              </li>
              <li>
                <Link to="/signin" className="transition hover:text-emerald-400">
                  Đăng nhập hệ thống
                </Link>
              </li>
              <li>
                <Link to="/signup" className="transition hover:text-emerald-400">
                  Đăng ký khách hàng / đối tác
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 4: Hỗ trợ khách hàng */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Liên hệ hỗ trợ
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-gray-400">
              <li>Hoạt động: 07:00 – 22:30 hằng ngày</li>
              <li>
                Hotline: <span className="font-semibold text-emerald-400">1900 6868</span>
              </li>
              <li>Email: support@spxfood.vn</li>
              <li>TP. Hồ Chí Minh, Việt Nam</li>
            </ul>
          </div>
        </div>

        {/* Dòng bản quyền dưới cùng */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-gray-400 sm:flex-row">
          <p>© {new Date().getFullYear()} SPXFood. All rights reserved.</p>
          <div className="flex gap-5">
            <span>Miễn phí giao hàng đơn từ 100.000đ</span>
            <span>•</span>
            <span>Hỗ trợ COD & VietQR</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
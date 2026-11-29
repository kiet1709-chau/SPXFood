import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { totalCount } = useCart();
  const [keyword, setKeyword] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(keyword.trim())}`);
  };

  const isActive = (path) =>
    path === "/"
      ? location.pathname === "/"
      : location.pathname.startsWith(path);

  const getNavLinkClass = (path) =>
    isActive(path)
      ? "inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#246B4B] text-white text-sm font-semibold shadow-sm transition"
      : "inline-flex items-center gap-2 px-4 py-2 rounded-full text-gray-600 hover:bg-emerald-50 hover:text-[#246B4B] text-sm font-medium transition";

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* 1. Bên trái: Logo + Tên thương hiệu SPXFood */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/logo.svg"
            alt="SPXFood Logo"
            className="h-9 w-9 object-contain"
          />
          <span className="text-xl font-black tracking-tight text-gray-900">
            SPX<span className="text-[#246B4B]">Food</span>
          </span>
        </Link>

        {/* 2. Ở giữa: Menu điều hướng kèm icon */}
        <nav className="hidden md:flex items-center gap-2">
          <Link to="/" className={getNavLinkClass("/")}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l9-9 9 9M5 10v10h14V10" />
            </svg>
            <span>Trang chủ</span>
          </Link>

          <Link to="/restaurants" className={getNavLinkClass("/restaurants")}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />
            </svg>
            <span> Nhà hàng</span>
          </Link>

          <Link to="/search" className={getNavLinkClass("/search")}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span>Thực đơn</span>
          </Link>
        </nav>

        {/* 3. Bên phải: Ô tìm kiếm có kính lúp + Giỏ hàng + Tài khoản */}
        <div className="flex items-center gap-3 sm:gap-4">
          <form onSubmit={handleSearch} className="relative hidden sm:block">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-gray-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M16.65 10.82a5.83 5.83 0 11-11.66 0 5.83 5.83 0 0111.66 0z" />
              </svg>
            </span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search for food..."
              className="w-48 lg:w-64 rounded-full border border-gray-200 bg-gray-50 pl-10 pr-4 py-1.5 text-sm focus:border-[#246B4B] focus:bg-white focus:outline-none"
            />
          </form>

          {/* Icon Giỏ hàng */}
          <Link
            to="/cart"
            className="relative p-2 text-gray-700 hover:text-[#246B4B] transition"
            title="Giỏ hàng & Thanh toán"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-1.5 6h13M10 21a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z" />
            </svg>
            {totalCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">
                {totalCount}
              </span>
            )}
          </Link>

          {/* Nút Tài khoản tròn xanh lá + mũi tên */}
          <Link
            to="/profile"
            className="flex items-center gap-1 group"
            title="Thông tin tài khoản"
          >
            <div className="w-9 h-9 rounded-full bg-[#246B4B] group-hover:bg-[#1d573d] text-white flex items-center justify-center shadow-sm transition">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
              </svg>
            </div>
            <svg className="w-3.5 h-3.5 text-gray-500 group-hover:text-[#246B4B]" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
import axios from "axios";
import { useAuthStore } from "@/stores/useAuthStore";
import { withSharedRefresh } from "@/lib/authRefresh";

const api = axios.create({
  baseURL:
    import.meta.env.MODE === "development"
      ? "http://localhost:5001/api"
      : "/api",
  withCredentials: true,
});

// Các API không cần tự động refresh khi nhận lỗi 401
const excludedAuthEndpoints = [
  "/auth/signin",
  "/auth/signup",
  "/auth/signout",
  "/auth/refresh",
  "/auth/forgot-password",
  "/auth/reset-password",
];

// Gắn Access Token vào header của request
api.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

// Tự động refresh Access Token khi hết hạn
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    // Không xử lý nếu không có request gốc
    if (!originalRequest) {
      return Promise.reject(error);
    }

    const isExcludedEndpoint = excludedAuthEndpoints.some((endpoint) =>
      originalRequest.url?.includes(endpoint),
    );

    // Chỉ refresh khi nhận 401 và request chưa được thử lại
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isExcludedEndpoint
    ) {
      return Promise.reject(error);
    }

    // Đánh dấu request đã thử refresh
    originalRequest._retry = true;

    try {
      const newAccessToken = await withSharedRefresh(async () => {
        const res = await api.post(
          "/auth/refresh",
          {},
          { withCredentials: true },
        );
        const token = res.data.accessToken;
        useAuthStore.getState().setAccessToken(token);
        return token;
      });

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      // Gửi lại request ban đầu
      return api(originalRequest);
    } catch (refreshError) {
      if (refreshError.response?.status === 401) {
        useAuthStore.getState().clearState();
      } else {
        useAuthStore.setState({
          authStatus: "error",
          authError:
            refreshError.response?.data?.message ||
            "Không thể kết nối để khôi phục phiên đăng nhập.",
        });
      }

      return Promise.reject(refreshError);
    }
  },
);

export default api;

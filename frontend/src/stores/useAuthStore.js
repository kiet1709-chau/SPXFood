import { create } from "zustand";
import { toast } from "sonner";
import { authService } from "@/services/useAuthService";

let authInitializationPromise = null;
let authGeneration = 0;

export const useAuthStore = create((set, get) => ({
  accessToken: null,
  user: null,
  loading: false,
  authStatus: "unknown",
  authError: null,

  // Lưu Access Token
  setAccessToken: (accessToken) => {
    set({ accessToken, authError: null });
  },

  setUser: (user) => {
    set({ user });
  },

  // Xóa trạng thái đăng nhập
  clearState: () => {
    authGeneration += 1;
    set({
      accessToken: null,
      user: null,
      loading: false,
      authStatus: "anonymous",
      authError: null,
    });
  },

  // Đăng ký
  signUp: async ({ displayName, email, phone, role, password }) => {
    try {
      set({ loading: true });

      await authService.signUp({
        displayName,
        email,
        phone,
        role,
        password,
      });

      toast.success("Đăng ký thành công! Vui lòng đăng nhập để tiếp tục.");
    } catch (error) {
      console.error("Sign up error:", error);

      toast.error(error.response?.data?.message || "Đăng ký không thành công!");

      throw error;
    } finally {
      set({ loading: false });
    }
  },

  // Đăng nhập
  signIn: async (email, password) => {
    try {
      authGeneration += 1;
      set({ loading: true, authStatus: "loading", authError: null });

      const { accessToken } = await authService.signIn(email, password);

      get().setAccessToken(accessToken);

      const user = await get().fetchMe();

      toast.success("Chào mừng bạn quay lại với SPXFood!");

      return user;
    } catch (error) {
      console.error("Sign in error:", error);

      get().clearState();

      toast.error(
        error.response?.data?.message || "Đăng nhập không thành công!",
      );

      throw error;
    } finally {
      set({ loading: false });
    }
  },

  // Quên mật khẩu
  forgotPassword: async (email) => {
    try {
      set({ loading: true });

      const res = await authService.forgotPassword(email);

      toast.success(
        res.message || "Vui lòng kiểm tra email để đặt lại mật khẩu!",
      );

      return res;
    } catch (error) {
      console.error("Forgot password error:", error);

      toast.error(
        error.response?.data?.message ||
          "Không thể gửi yêu cầu đặt lại mật khẩu!",
      );

      throw error;
    } finally {
      set({ loading: false });
    }
  },

  // Đặt lại mật khẩu
  resetPassword: async ({ token, password, confirmPassword }) => {
    try {
      set({ loading: true });

      const res = await authService.resetPassword({
        token,
        password,
        confirmPassword,
      });

      get().clearState();

      toast.success(res.message || "Đặt lại mật khẩu thành công!");

      return res;
    } catch (error) {
      console.error("Reset password error:", error);

      toast.error(
        error.response?.data?.message || "Không thể đặt lại mật khẩu!",
      );

      throw error;
    } finally {
      set({ loading: false });
    }
  },

  // Đăng xuất
  signOut: async () => {
    try {
      await authService.signOut();

      get().clearState();

      toast.success("Đăng xuất thành công!");
    } catch (error) {
      console.error("Sign out error:", error);

      get().clearState();

      toast.error("Có lỗi xảy ra khi đăng xuất!");
    }
  },

  // Lấy thông tin người dùng hiện tại
  fetchMe: async (expectedGeneration = null) => {
    try {
      const user = await authService.fetchMe();

      if (
        expectedGeneration !== null &&
        expectedGeneration !== authGeneration
      ) {
        return get().user;
      }

      set({ user, authStatus: "authenticated", authError: null });

      return user;
    } catch (error) {
      if (
        expectedGeneration !== null &&
        expectedGeneration !== authGeneration
      ) {
        return get().user;
      }

      console.error("Fetch user error:", error);

      if ([401, 403].includes(error.response?.status)) {
        get().clearState();
      } else {
        set({
          authStatus: "error",
          authError:
            error.response?.data?.message ||
            "Không thể tải thông tin tài khoản.",
        });
      }

      throw error;
    }
  },

  initializeAuth: async () => {
    const current = get();
    if (
      current.authStatus === "authenticated" &&
      current.accessToken &&
      current.user
    ) {
      return current.user;
    }

    if (authInitializationPromise) return authInitializationPromise;

    const generation = authGeneration;
    set({ authStatus: "loading", authError: null });
    authInitializationPromise = (async () => {
      try {
        let accessToken = get().accessToken;
        if (!accessToken) {
          accessToken = await authService.refresh();
          if (generation !== authGeneration) return get().user;
          get().setAccessToken(accessToken);
        }

        const user = await get().fetchMe(generation);
        if (generation !== authGeneration) return get().user;
        set({ authStatus: "authenticated", authError: null });
        return user;
      } catch (error) {
        if (generation !== authGeneration) return get().user;

        if ([401, 403].includes(error.response?.status)) {
          get().clearState();
        } else {
          set({
            authStatus: "error",
            authError:
              error.response?.data?.message ||
              "Không thể kết nối để khôi phục phiên đăng nhập.",
          });
        }
        return null;
      } finally {
        if (generation === authGeneration) set({ loading: false });
        authInitializationPromise = null;
      }
    })();

    return authInitializationPromise;
  },

  updateProfile: async (profile) => {
    const user = await authService.updateProfile(profile);

    set({ user });

    return user;
  },

  // Làm mới Access Token
  refresh: async () => {
    try {
      set({ loading: true, authStatus: "loading", authError: null });

      const { user, fetchMe, setAccessToken } = get();

      const accessToken = await authService.refresh();

      setAccessToken(accessToken);

      if (!user) {
        await fetchMe();
      }

      set({ authStatus: "authenticated", authError: null });
      return accessToken;
    } catch (error) {
      console.error("Refresh token error:", error);

      if (error.response?.status === 401) {
        get().clearState();
      } else {
        set({
          authStatus: "error",
          authError:
            error.response?.data?.message ||
            "Không thể kết nối để khôi phục phiên đăng nhập.",
        });
      }

      throw error;
    } finally {
      set({ loading: false });
    }
  },
}));

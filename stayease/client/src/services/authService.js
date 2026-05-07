import api from "./api";

const authService = {
  register: async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    return data;
  },
  login: async (payload) => {
    const { data } = await api.post("/auth/login", payload);
    return data;
  },
  sendOtp: async (payload) => {
    const { data } = await api.post("/auth/send-otp", payload);
    return data;
  },
  verifyOtp: async (payload) => {
    const { data } = await api.post("/auth/verify-otp", payload);
    return data;
  },
  logout: async (refreshToken) => {
    const { data } = await api.post("/auth/logout", { refreshToken });
    return data;
  },
  forgotPassword: async (email) => {
    const { data } = await api.post("/auth/forgot-password", { email });
    return data;
  },
  resetPassword: async (token, password) => {
    const { data } = await api.post(`/auth/reset-password/${token}`, {
      password,
    });
    return data;
  },
  changePassword: async (payload) => {
    const { data } = await api.post("/auth/change-password", payload);
    return data;
  },
  me: async () => {
    const { data } = await api.get("/auth/me");
    return data;
  },
};

export default authService;

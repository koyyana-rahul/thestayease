import api from "./api";

const userService = {
  getProfile: async () => {
    const { data } = await api.get("/users/profile");
    return data;
  },
  updateProfile: async (payload) => {
    const { data } = await api.put("/users/profile", payload);
    return data;
  },
  uploadAvatar: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append("avatar", file);
    const { data } = await api.post("/users/upload-avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    });
    return data;
  },
  changeEmail: async (email) => {
    const { data } = await api.post("/users/change-email", { email });
    return data;
  },
  verifyNewEmail: async (token) => {
    const { data } = await api.get(`/users/verify-new-email/${token}`);
    return data;
  },
  changePhone: async (phone) => {
    const { data } = await api.post("/users/change-phone", { phone });
    return data;
  },
  verifyNewPhone: async (payload) => {
    const body = typeof payload === "string" ? { otp: payload } : payload || {};
    const { data } = await api.post("/users/verify-new-phone", body);
    return data;
  },
  getSessions: async (currentToken) => {
    const { data } = await api.get("/users/sessions", {
      headers: currentToken ? { "x-session-token": currentToken } : {},
    });
    return data;
  },
  logoutSession: async (tokenId) => {
    const { data } = await api.delete(`/users/sessions/${tokenId}`);
    return data;
  },
  logoutOtherSessions: async (currentRefreshToken) => {
    const { data } = await api.delete("/users/sessions", {
      data: { currentRefreshToken },
    });
    return data;
  },
  deleteAccount: async () => {
    const { data } = await api.delete("/users/account");
    return data;
  },
};

export default userService;

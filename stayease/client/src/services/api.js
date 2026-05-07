import axios from "axios";
import store from "../store";
import { clearCredentials, setCredentials } from "../store/authSlice";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// request interceptor to attach token
api.interceptors.request.use((config) => {
  const token =
    store.getState().auth.accessToken || localStorage.getItem("accessToken");
  if (token) config.headers["Authorization"] = `Bearer ${token}`;
  return config;
});

let isRefreshing = false;
let pendingQueue = [];

const processQueue = (error, token = null) => {
  pendingQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  pendingQueue = [];
};

const forceLogout = () => {
  store.dispatch(clearCredentials());
  const returnUrl = `${window.location.pathname}${window.location.search}`;
  window.location.href = `/login?returnUrl=${encodeURIComponent(returnUrl)}`;
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    const apiErrorCode = error?.response?.data?.error;
    const isTokenExpired =
      error?.response?.status === 401 && apiErrorCode === "TOKEN_EXPIRED";

    if (
      !isTokenExpired ||
      originalRequest._retry ||
      originalRequest.url?.includes("/auth/refresh-token")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      })
        .then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    isRefreshing = true;
    try {
      const refreshToken =
        store.getState().auth.refreshToken ||
        localStorage.getItem("refreshToken");

      if (!refreshToken) {
        forceLogout();
        return Promise.reject(error);
      }

      const response = await api.post("/auth/refresh-token", { refreshToken });
      const { accessToken, refreshToken: nextRefreshToken } = response.data;

      const currentUser =
        store.getState().auth.user ||
        JSON.parse(localStorage.getItem("user") || "null");

      store.dispatch(
        setCredentials({
          user: currentUser,
          accessToken,
          refreshToken: nextRefreshToken,
        }),
      );

      processQueue(null, accessToken);
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      forceLogout();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default api;

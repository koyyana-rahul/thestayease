import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { clearCredentials, setCredentials } from "../store/authSlice";
import authService from "../services/authService";

export default function useAuth() {
  const dispatch = useDispatch();
  const auth = useSelector((state) => state.auth);

  const login = async (payload) => {
    const data = await authService.login(payload);
    dispatch(
      setCredentials({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      }),
    );
    return data;
  };

  const logout = async () => {
    try {
      if (auth.refreshToken) {
        await authService.logout(auth.refreshToken);
      }
    } finally {
      dispatch(clearCredentials());
    }
  };

  const role = auth.user?.role || null;

  return useMemo(
    () => ({
      user: auth.user,
      isAuthenticated: auth.isAuthenticated,
      role,
      isOwner: role === "owner",
      isTenant: role === "tenant",
      isAdmin: role === "admin",
      login,
      logout,
    }),
    [auth.user, auth.isAuthenticated, role],
  );
}

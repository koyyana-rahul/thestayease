import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import authService from "../../services/authService";
import { setCredentials } from "../../store/authSlice";

const pageMotion = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, ease: "easeOut" },
};

const EyeIcon = ({ open }) => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    {open ? (
      <>
        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ) : (
      <>
        <path d="M3 3l18 18" />
        <path d="M10.58 10.58a2 2 0 102.83 2.83" />
        <path d="M9.88 5.09A9.77 9.77 0 0112 5c7 0 11 7 11 7a21.86 21.86 0 01-4.35 5.04" />
        <path d="M6.61 6.61A21.75 21.75 0 001 12s4 7 11 7a10.94 10.94 0 005.23-1.32" />
      </>
    )}
  </svg>
);

const redirectByRole = (role) => {
  if (role === "owner") return "/owner/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/tenant/dashboard";
};

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const params = new URLSearchParams(location.search);
  const returnUrl = params.get("returnUrl");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const isEmail = useMemo(() => identifier.includes("@"), [identifier]);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const formatTime = (secs) => {
    const minutes = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${minutes}:${String(rem).padStart(2, "0")}`;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setBanner(null);

    try {
      const payload = { password, identifier: identifier.trim() };
      if (isEmail) payload.email = identifier.trim();
      else payload.phone = identifier.trim();

      const data = await authService.login(payload);
      dispatch(
        setCredentials({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        }),
      );

      if (!rememberMe) {
        sessionStorage.setItem("tempAccessToken", data.accessToken);
      }

      toast.success("Welcome back!");
      navigate(returnUrl || redirectByRole(data.user?.role), { replace: true });
    } catch (error) {
      const data = error?.response?.data;

      if (data?.error === "suspended") {
        setBanner({
          type: "warning",
          message: `Your account is suspended. Reason: ${data.reason || "N/A"}`,
        });
      } else if (data?.error === "locked") {
        const unlockAt = new Date(data.unlocksAt).getTime();
        const remaining = Math.max(
          0,
          Math.ceil((unlockAt - Date.now()) / 1000),
        );
        setSecondsLeft(remaining);
        setBanner({
          type: "danger",
          message: "Too many failed attempts. Account locked temporarily.",
        });
      } else {
        toast.error(data?.message || "Login failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10 dark:bg-gray-900">
      <motion.div
        {...pageMotion}
        className="mx-auto w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800"
      >
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Welcome back
        </h1>

        {banner?.type === "warning" && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-600 dark:bg-amber-900/30 dark:text-amber-200">
            {banner.message}
          </div>
        )}

        {banner?.type === "danger" && (
          <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-600 dark:bg-red-900/30 dark:text-red-200">
            <p>{banner.message}</p>
            {secondsLeft > 0 && (
              <p className="mt-1 font-semibold">
                Try again in {formatTime(secondsLeft)}
              </p>
            )}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Email or phone"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 pr-12 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-300"
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-300">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="font-medium text-[#534AB7]">
              Forgot password?
            </Link>
          </div>

          <button
            disabled={loading}
            className="w-full rounded-xl bg-[#534AB7] px-6 py-3 font-semibold text-white transition-all hover:bg-[#3C3489] active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-300">
          New here?{" "}
          <Link to="/register" className="font-semibold text-[#534AB7]">
            Create account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import authService from "../../services/authService";
import PasswordStrengthMeter from "../../components/PasswordStrengthMeter";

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

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "tenant",
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const addError = (field, message) => {
    setErrors((prev) => ({ ...prev, [field]: message }));
  };

  const validateLocal = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Name is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email))
      nextErrors.email = "Enter a valid email";
    const fullPhone = `+91${form.phone.replace(/\D/g, "")}`;
    if (!/^\+91\d{10}$/.test(fullPhone))
      nextErrors.phone = "Enter 10-digit Indian mobile number";
    if (form.password !== form.confirmPassword)
      nextErrors.confirmPassword = "Passwords do not match";
    setErrors(nextErrors);
    return { ok: Object.keys(nextErrors).length === 0, fullPhone };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { ok, fullPhone } = validateLocal();
    if (!ok) return;

    setLoading(true);
    setErrors({});
    try {
      await authService.register({
        name: form.name,
        email: form.email,
        phone: fullPhone,
        password: form.password,
        role: form.role,
      });
      toast.success("Verification sent to email and phone");
      navigate("/verify-otp", { state: { phone: fullPhone, role: form.role } });
    } catch (error) {
      const serverErrors = error?.response?.data?.errors || [];
      if (serverErrors.length) {
        serverErrors.forEach((err) =>
          addError(err.field || "general", err.message),
        );
      } else {
        toast.error(error?.response?.data?.message || "Registration failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10 dark:bg-gray-900">
      <motion.div
        {...pageMotion}
        className="mx-auto w-full max-w-xl rounded-2xl border border-gray-100 bg-white p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800"
      >
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Create your StayEase account
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-300">
          Join as a tenant or hostel owner.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Full name"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <AnimatePresence>
              {errors.name && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-1 text-sm text-[#E24B4A]"
                >
                  {errors.name}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <input
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Email"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <AnimatePresence>
              {errors.email && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-1 text-sm text-[#E24B4A]"
                >
                  {errors.email}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <div className="flex items-center rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-700">
              <span className="mr-2 text-sm text-gray-500 dark:text-gray-300">
                🇮🇳 +91
              </span>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="10-digit phone"
                maxLength={10}
                className="w-full bg-transparent text-gray-900 outline-none dark:text-white"
              />
            </div>
            <AnimatePresence>
              {errors.phone && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-1 text-sm text-[#E24B4A]"
                >
                  {errors.phone}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <div className="relative">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={handleChange}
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
            <div className="mt-2">
              <PasswordStrengthMeter password={form.password} />
            </div>
            <AnimatePresence>
              {errors.password && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-1 text-sm text-[#E24B4A]"
                >
                  {errors.password}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <div className="relative">
              <input
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 pr-12 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-300"
              >
                <EyeIcon open={showConfirmPassword} />
              </button>
            </div>
            <AnimatePresence>
              {errors.confirmPassword && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-1 text-sm text-[#E24B4A]"
                >
                  {errors.confirmPassword}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { label: "I'm looking for PG", value: "tenant" },
              { label: "I'm a hostel owner", value: "owner" },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  setForm((prev) => ({ ...prev, role: item.value }))
                }
                className={`rounded-xl border p-4 text-left transition ${
                  form.role === item.value
                    ? "border-[#534AB7] bg-indigo-50 ring-2 ring-[#534AB7]/30 dark:bg-[#534AB7]/20"
                    : "border-gray-300 hover:border-[#534AB7]/60 dark:border-gray-600"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                    {item.label}
                  </span>
                  {form.role === item.value && (
                    <span className="text-[#534AB7]">✓</span>
                  )}
                </div>
              </button>
            ))}
          </div>

          {errors.general && (
            <p className="text-sm text-[#E24B4A]">{errors.general}</p>
          )}

          <button
            disabled={loading}
            className="w-full rounded-xl bg-[#534AB7] px-6 py-3 font-semibold text-white transition-all hover:bg-[#3C3489] active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-300">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[#534AB7]">
            Login
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

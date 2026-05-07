import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import authService from "../../services/authService";

const pageMotion = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, ease: "easeOut" },
};

const redirectByRole = (role) => {
  if (role === "owner") return "/owner/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/tenant/dashboard";
};

function maskPhone(phone = "") {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return phone;
  return `+91 ${digits.slice(0, 2)}****${digits.slice(-4)}`;
}

export default function OTPVerify() {
  const navigate = useNavigate();
  const location = useLocation();
  const phone = location.state?.phone || "";
  const role = location.state?.role || "tenant";
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [shake, setShake] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const id = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [timer]);

  const otp = useMemo(() => digits.join(""), [digits]);

  const onChangeDigit = (value, index) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...digits];
    next[index] = value;
    setDigits(next);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const onKeyDown = (e, index) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const onPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (pasted.length !== 6) return;
    const next = pasted.split("");
    setDigits(next);
    inputRefs.current[5]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error("Enter 6-digit OTP");
      return;
    }
    setLoading(true);
    try {
      await authService.verifyOtp({ phone, otp });
      toast.success("Phone verified");
      navigate(redirectByRole(role), { replace: true });
    } catch (error) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      toast.error(error?.response?.data?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    try {
      await authService.sendOtp({ phone });
      setTimer(60);
      toast.success("OTP resent");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not resend OTP");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10 dark:bg-gray-900">
      <motion.div
        {...pageMotion}
        animate={
          shake
            ? { x: [0, -12, 12, -8, 8, 0], opacity: 1, y: 0 }
            : pageMotion.animate
        }
        className="mx-auto w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800"
      >
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Verify OTP
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-300">
          Code sent to {maskPhone(phone)}
        </p>

        <form
          onSubmit={handleVerify}
          className="mt-6 space-y-5"
          onPaste={onPaste}
        >
          <div className="flex items-center justify-between gap-2">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (inputRefs.current[idx] = el)}
                value={digit}
                onChange={(e) => onChangeDigit(e.target.value, idx)}
                onKeyDown={(e) => onKeyDown(e, idx)}
                maxLength={1}
                className="h-12 w-12 rounded-xl border border-gray-300 text-center text-lg font-semibold focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            ))}
          </div>

          <button
            disabled={loading}
            className="w-full rounded-xl bg-[#534AB7] px-6 py-3 font-semibold text-white transition-all hover:bg-[#3C3489] active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>

          <div className="text-center text-sm text-gray-600 dark:text-gray-300">
            {timer > 0 ? (
              <span>Resend OTP in {timer}s</span>
            ) : (
              <button
                type="button"
                onClick={resendOtp}
                className="font-semibold text-[#534AB7]"
              >
                Resend OTP
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
}

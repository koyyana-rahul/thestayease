import React, { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import authService from "../../services/authService";

const pageMotion = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, ease: "easeOut" },
};

function SuccessState() {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#1D9E75]/10 text-[#1D9E75]">
        ✉️
      </div>
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
        Check your inbox
      </h2>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
        If the account exists, we sent a password reset link.
      </p>
    </div>
  );
}

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.forgotPassword(email);
    } catch {
      // Intentionally ignore to prevent email enumeration.
    } finally {
      setSubmitted(true);
      setLoading(false);
      toast.success("If the email exists, reset instructions were sent");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10 dark:bg-gray-900">
      <motion.div
        {...pageMotion}
        className="mx-auto w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800"
      >
        {submitted ? (
          <SuccessState />
        ) : (
          <>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Forgot password
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-300">
              Enter your email and we’ll send reset instructions.
            </p>
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
              <button
                disabled={loading}
                className="w-full rounded-xl bg-[#534AB7] px-6 py-3 font-semibold text-white transition-all hover:bg-[#3C3489] active:scale-[0.98] disabled:opacity-60"
              >
                {loading ? "Sending..." : "Send reset link"}
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}

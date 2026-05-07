import React from "react";

const rules = [
  (p) => p.length >= 8,
  (p) => /[A-Z]/.test(p),
  (p) => /\d/.test(p),
  (p) => /[^A-Za-z0-9]/.test(p),
];

const labels = ["Weak", "Fair", "Good", "Strong"];
const colors = ["bg-red-500", "bg-orange-500", "bg-yellow-400", "bg-green-500"];

export default function PasswordStrengthMeter({ password = "" }) {
  const score = rules.reduce((acc, test) => acc + (test(password) ? 1 : 0), 0);
  const level = Math.max(0, score - 1);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`h-2 rounded-full transition-colors ${
              idx < score ? colors[level] : "bg-gray-200 dark:bg-gray-700"
            }`}
          />
        ))}
      </div>
      <p className="text-xs font-medium text-gray-600 dark:text-gray-300">
        Strength: {score === 0 ? "Too weak" : labels[level]}
      </p>
    </div>
  );
}

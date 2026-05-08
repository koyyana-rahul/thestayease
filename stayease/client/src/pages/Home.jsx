import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function Home() {
  const [filters, setFilters] = useState({
    city: "all",
    budget: "all",
    occupancy: "all",
  });

  const vacancies = [
    {
      id: 1,
      name: "Sunrise PG",
      city: "Indore",
      price: 7200,
      occupancy: "Double Sharing",
      meal: "3 meals/day",
      rating: 4.8,
      tags: ["Wi-Fi", "Laundry", "Power Backup"],
      highlight: "2 beds left",
      image:
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    },
    {
      id: 2,
      name: "Nova Hostel",
      city: "Bengaluru",
      price: 9800,
      occupancy: "Single Sharing",
      meal: "Breakfast + Dinner",
      rating: 4.9,
      tags: ["AC", "Gym", "CCTV"],
      highlight: "Verified owner",
      image:
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80",
    },
    {
      id: 3,
      name: "Harbor Living",
      city: "Pune",
      price: 8600,
      occupancy: "Triple Sharing",
      meal: "All meals included",
      rating: 4.7,
      tags: ["Study Desk", "Terrace", "Housekeeping"],
      highlight: "Move-in ready",
      image:
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
    },
    {
      id: 4,
      name: "Cozy Nest PG",
      city: "Indore",
      price: 6500,
      occupancy: "Twin Sharing",
      meal: "Lunch + Dinner",
      rating: 4.6,
      tags: ["Washing Machine", "RO Water", "Parking"],
      highlight: "Best budget",
      image:
        "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=80",
    },
  ];

  const filteredVacancies = useMemo(
    () =>
      vacancies.filter((item) => {
        const cityMatch = filters.city === "all" || item.city === filters.city;
        const occupancyMatch =
          filters.occupancy === "all" || item.occupancy === filters.occupancy;
        const budgetMatch =
          filters.budget === "all" ||
          (filters.budget === "under-8k" && item.price < 8000) ||
          (filters.budget === "8k-10k" &&
            item.price >= 8000 &&
            item.price <= 10000) ||
          (filters.budget === "10k-plus" && item.price > 10000);

        return cityMatch && occupancyMatch && budgetMatch;
      }),
    [filters],
  );

  const stats = [
    { label: "Verified properties", value: "1,200+" },
    { label: "Cities covered", value: "25" },
    { label: "Avg. response time", value: "< 10 min" },
    { label: "Happy residents", value: "18k+" },
  ];

  const highlights = [
    {
      title: "Real-time vacancy board",
      description:
        "See live availability, pricing, and owner updates without endless back-and-forth.",
    },
    {
      title: "Secure bookings",
      description:
        "Reserve rooms, pay advance, and keep agreements in one place with transparent tracking.",
    },
    {
      title: "Owner-friendly tools",
      description:
        "Let hostel owners manage tenants, payments, complaints, and renewals from a single dashboard.",
    },
  ];

  const pageMotion = {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.35, ease: "easeOut" },
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-100 text-gray-800 dark:from-gray-900 dark:via-gray-900 dark:to-gray-950 dark:text-gray-100">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(83,74,183,0.18),transparent_35%),radial-gradient(circle_at_left,rgba(29,158,117,0.14),transparent_28%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-20">
          <motion.div {...pageMotion} className="space-y-8">
            <span className="inline-flex rounded-full border border-[#534AB7]/20 bg-[#534AB7]/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#534AB7] dark:border-[#534AB7]/40 dark:bg-[#534AB7]/20">
              StayEase • Hostel & PG management
            </span>

            <div className="space-y-5">
              <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Find your next stay without the usual hostel chaos.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-gray-600 dark:text-gray-300 sm:text-lg">
                Explore verified PGs and hostels, compare rent, amenities, and
                occupancy at a glance, and book with confidence.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/register"
                className="rounded-xl bg-[#534AB7] px-6 py-3 font-semibold text-white transition-all hover:bg-[#3C3489] active:scale-[0.98]"
              >
                Get started
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-gray-300 bg-white px-6 py-3 font-semibold text-gray-800 transition hover:border-[#534AB7] hover:text-[#534AB7] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                Sign in
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/60 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-gray-700 dark:bg-gray-800/80"
                >
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div {...pageMotion} className="relative">
            <div className="rounded-[2rem] border border-white/70 bg-white/90 p-5 shadow-2xl backdrop-blur dark:border-gray-700 dark:bg-gray-800/90 sm:p-6">
              <div className="rounded-[1.5rem] bg-gradient-to-br from-[#534AB7] to-[#3C3489] p-6 text-white shadow-lg">
                <p className="text-sm uppercase tracking-[0.2em] text-white/75">
                  Top-rated vacancy board
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  Shortlist your stay in minutes.
                </h2>
                <p className="mt-3 text-sm text-white/85">
                  Use smart filters, real photos, and transparent pricing to
                  narrow down the right room faster.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-2xl bg-white/15 p-3">
                    <p className="text-white/70">Starting from</p>
                    <p className="text-lg font-semibold">₹6,500/mo</p>
                  </div>
                  <div className="rounded-2xl bg-white/15 p-3">
                    <p className="text-white/70">Verified listings</p>
                    <p className="text-lg font-semibold">100%</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {[
                  ["Instant availability", "Live vacancy updates from owners"],
                  ["Secure payments", "Pay advance rent safely"],
                  ["Complaints tracking", "Resolve issues without follow-ups"],
                  ["Subscription ready", "Owners can scale with premium tools"],
                ].map(([title, desc]) => (
                  <div
                    key={title}
                    className="rounded-2xl border border-gray-200 p-4 dark:border-gray-700"
                  >
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {title}
                    </p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      {desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 lg:py-8">
        <motion.div
          {...pageMotion}
          className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 lg:p-6"
        >
          <div className="grid gap-4 md:grid-cols-4">
            <select
              value={filters.city}
              onChange={(e) =>
                setFilters((p) => ({ ...p, city: e.target.value }))
              }
              className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700"
            >
              <option value="all">All cities</option>
              <option value="Indore">Indore</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Pune">Pune</option>
            </select>

            <select
              value={filters.budget}
              onChange={(e) =>
                setFilters((p) => ({ ...p, budget: e.target.value }))
              }
              className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700"
            >
              <option value="all">Any budget</option>
              <option value="under-8k">Under ₹8k</option>
              <option value="8k-10k">₹8k - ₹10k</option>
              <option value="10k-plus">Above ₹10k</option>
            </select>

            <select
              value={filters.occupancy}
              onChange={(e) =>
                setFilters((p) => ({ ...p, occupancy: e.target.value }))
              }
              className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#534AB7] dark:border-gray-600 dark:bg-gray-700"
            >
              <option value="all">Any occupancy</option>
              <option value="Single Sharing">Single Sharing</option>
              <option value="Double Sharing">Double Sharing</option>
              <option value="Triple Sharing">Triple Sharing</option>
              <option value="Family">Family</option>
            </select>

            <button className="rounded-xl bg-[#534AB7] px-6 py-3 font-semibold text-white transition-all hover:bg-[#3C3489] active:scale-[0.98]">
              Search vacancies
            </button>
          </div>
        </motion.div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          {...pageMotion}
          className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500">
              Featured vacancies
            </p>
            <h2 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
              Rooms that are ready when you are
            </h2>
          </div>
          <p className="max-w-xl text-sm text-gray-600 dark:text-gray-300">
            These are sample public vacancy cards. Connect them to your room API
            later and they’ll become live listings.
          </p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {filteredVacancies.map((item, index) => (
            <motion.article
              key={item.id}
              {...pageMotion}
              transition={{
                duration: 0.25,
                ease: "easeOut",
                delay: index * 0.06,
              }}
              className="group overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                  {item.highlight}
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        {item.name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-300">
                        {item.city} • {item.occupancy}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#1D9E75]/10 px-3 py-1 text-sm font-semibold text-[#1D9E75]">
                      ★ {item.rating}
                    </div>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-gray-900 dark:text-white">
                    ₹{item.price.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-300">
                    {item.meal}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button className="flex-1 rounded-xl bg-[#534AB7] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3C3489]">
                    View details
                  </button>
                  <button className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:border-[#534AB7] hover:text-[#534AB7] dark:border-gray-600 dark:text-gray-200">
                    Save
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          {highlights.map((item) => (
            <div
              key={item.title}
              className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="mb-4 h-11 w-11 rounded-2xl bg-[#534AB7]/10" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="rounded-[2rem] bg-[#534AB7] px-6 py-10 text-white shadow-xl sm:px-10">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-white/70">
                Start today
              </p>
              <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
                Own, manage, or move into a better stay.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/85">
                Whether you're a tenant searching for a PG or a hostel owner
                managing rooms, bookings, and payments—StayEase keeps the
                workflow simple.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                to="/register"
                className="rounded-xl bg-white px-6 py-3 text-center font-semibold text-[#534AB7] transition hover:bg-gray-100"
              >
                Create account
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-white/30 px-6 py-3 text-center font-semibold text-white transition hover:bg-white/10"
              >
                Login now
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

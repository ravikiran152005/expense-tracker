"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isClient, setIsClient] = useState(false);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const router = useRouter();
  const cursorRef = useRef(null);
  const ringRef = useRef(null);

  const [expenses, setExpenses] = useState([
    { id: 1, category: "Food", amount: 45.99, date: "2026-02-16", description: "Lunch" },
    { id: 2, category: "Transport", amount: 20.00, date: "2026-02-16", description: "Taxi" },
    { id: 3, category: "Entertainment", amount: 15.50, date: "2026-02-15", description: "Movie" },
    { id: 4, category: "Utilities", amount: 120.00, date: "2026-02-14", description: "Internet" },
  ]);

  const stats = [
    { label: "Total Spent", value: "$201.49", change: "+12% from last week" },
    { label: "Budget Remaining", value: "$798.51", change: "of $1000" },
    { label: "Avg Daily Spend", value: "$50.37", change: "per day" },
  ];

  useEffect(() => {
    setIsClient(true);

    // Fetch user session and profile
    const fetchUserData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();

        if (session) {
          setUserEmail(session.user.email || "");

          // Get full name from user metadata
          const fullName = session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "User";
          setUserName(fullName);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchUserData();

    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });

      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX}px`;
        cursorRef.current.style.top = `${e.clientY}px`;
      }

      if (ringRef.current) {
        ringRef.current.style.left = `${e.clientX}px`;
        ringRef.current.style.top = `${e.clientY}px`;
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      // Redirect to login
      window.location.href = "/login";
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0f0f] via-[#1a1a1a] to-[#0f0f0f] text-white flex flex-col cursor-none">
      {/* Custom cursor */}
      {isClient && (
        <>
          <div
            ref={cursorRef}
            className="fixed w-4 h-4 bg-red-500 rounded-full pointer-events-none z-[9999]"
            style={{
              transform: "translate(-50%, -50%)",
              boxShadow: "0 0 20px rgba(239, 68, 68, 0.8), 0 0 40px rgba(239, 68, 68, 0.4)",
            }}
          />
          <div
            ref={ringRef}
            className="fixed w-8 h-8 border-2 border-red-400 rounded-full pointer-events-none z-[9998]"
            style={{
              transform: "translate(-50%, -50%)",
              opacity: 0.5,
            }}
          />
        </>
      )}

      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-red-500/5 rounded-full blur-3xl opacity-30 -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-red-500/5 rounded-full blur-3xl opacity-30 translate-x-1/2 translate-y-1/2"></div>

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-12 py-6 backdrop-blur-sm bg-black/20 border-b border-[#2a2a2a] flex-shrink-0">
        <Link href="/dashboard">
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center shadow-lg shadow-red-500/50">
              <span className="font-bold text-white text-lg">₹</span>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              ExpenseAI
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-lg bg-white/5 border border-white/10">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center text-xs font-bold">
              {userName ? userName.charAt(0).toUpperCase() : "U"}
            </div>
            <div className="text-sm">
              <p className="font-medium text-white">{userName || "User"}</p>
              <p className="text-xs text-gray-400">Active</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm px-4 py-2 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main content */}
      <main className="relative z-10 flex-1 px-6 md:px-12 py-8 w-full">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Welcome Section */}
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-white">
              Welcome back, {userName || "User"}! 👋
            </h1>
            <p className="text-gray-300">Here's your expense summary for this month</p>
          </div>

          {/* Stats Grid */}
          <div className="grid md:grid-cols-3 gap-4">
            {stats.map((stat, idx) => (
              <div key={idx} className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-red-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-red-500/10">
                <p className="text-sm text-gray-400 mb-2">{stat.label}</p>
                <h3 className="text-3xl font-bold text-white mb-2">{stat.value}</h3>
                <p className="text-xs text-gray-500">{stat.change}</p>
              </div>
            ))}
          </div>

          {/* Actions Section */}
          <div className="flex gap-4">
            <button className="group relative inline-block">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-red-500 via-red-500 to-red-600 rounded-lg blur-lg opacity-75 group-hover:opacity-100 transition-opacity duration-300 group-hover:blur-xl shadow-2xl"></div>
              <div className="relative px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-all duration-300">
                + Add Expense
              </div>
            </button>
            <button className="px-6 py-3 rounded-lg bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition-all duration-300">
              View Reports
            </button>
          </div>

          {/* Expenses Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Recent Expenses</h2>
              <Link href="/dashboard">
                <button className="text-sm text-red-400 hover:text-red-300 transition-colors cursor-pointer">
                  View All →
                </button>
              </Link>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm overflow-hidden">
              <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/10 bg-black/40 font-semibold text-gray-300 text-sm">
                <div className="col-span-3">Category</div>
                <div className="col-span-3">Description</div>
                <div className="col-span-3">Date</div>
                <div className="col-span-3 text-right">Amount</div>
              </div>

              <div className="divide-y divide-white/10">
                {expenses.map((expense) => (
                  <div key={expense.id} className="grid grid-cols-12 gap-4 p-4 hover:bg-white/5 transition-colors duration-300">
                    <div className="col-span-3">
                      <span className="px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-sm text-red-400">
                        {expense.category}
                      </span>
                    </div>
                    <div className="col-span-3 text-gray-300">{expense.description}</div>
                    <div className="col-span-3 text-gray-400">{expense.date}</div>
                    <div className="col-span-3 text-right font-semibold text-white">${expense.amount.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Budget Overview */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Budget Progress */}
            <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-white mb-4">Monthly Budget</h3>
              <div className="space-y-4">
                {[
                  { category: "Food & Dining", spent: 120, budget: 300 },
                  { category: "Transport", spent: 60, budget: 150 },
                  { category: "Entertainment", spent: 45, budget: 200 },
                ].map((item, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-sm text-gray-300">{item.category}</p>
                      <p className="text-sm font-semibold text-gray-400">${item.spent} / ${item.budget}</p>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-red-500 to-red-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${(item.spent / item.budget) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-white mb-4">Insights</h3>
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                  <p className="text-sm text-gray-300 mb-1">Highest Spending Day</p>
                  <p className="text-lg font-bold text-red-400">February 16 - $81.49</p>
                </div>
                <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/30">
                  <p className="text-sm text-gray-300 mb-1">Largest Category</p>
                  <p className="text-lg font-bold text-green-400">Food & Dining</p>
                </div>
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                  <p className="text-sm text-gray-300 mb-1">Budget Status</p>
                  <p className="text-lg font-bold text-blue-400">79.9% Used</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-4 border-t border-[#2a2a2a] backdrop-blur-sm bg-black/20 flex-shrink-0 w-full mt-auto">
        <p className="text-xs text-gray-500">
          Built with Next.js • Designed for modern finance
        </p>
      </footer>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

// Simple bar chart implementation
function BarChart({ data }) {
  if (!data || data.length === 0) {
    return <div className="text-center text-gray-400 py-8">No data to display</div>;
  }

  const maxValue = Math.max(...data.map((d) => d.amount), 1);
  const scale = 100 / maxValue;

  return (
    <div className="space-y-4">
      {data.map((item, idx) => (
        <div key={idx} className="space-y-2">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-300 font-medium">{item.date}</p>
            <p className="text-lg font-bold text-white">₹{item.amount.toFixed(2)}</p>
          </div>
          <div className="w-full bg-white/10 rounded-full h-8 overflow-hidden">
            <div
              className={`h-8 rounded-full flex items-center justify-end pr-3 transition-all duration-300 ${
                item.type === "DEBIT"
                  ? "bg-gradient-to-r from-red-500 to-red-600"
                  : "bg-gradient-to-r from-green-500 to-green-600"
              }`}
              style={{ width: `${Math.max(item.amount * scale, 5)}%` }}
            >
              {item.amount * scale > 15 && (
                <span className="text-xs font-semibold text-white">
                  {Math.round(item.amount * scale)}%
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isClient, setIsClient] = useState(false);
  const [userName, setUserName] = useState("");
  const [dailySpending, setDailySpending] = useState([]);
  const [weeklySpending, setWeeklySpending] = useState([]);
  const [categorySpending, setCategorySpending] = useState([]);
  const [monthlySpending, setMonthlySpending] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState("daily"); // daily, weekly, monthly, category

  const router = useRouter();
  const cursorRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    setIsClient(true);

    const fetchData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
          router.push("/login");
          return;
        }

        // Get user name
        const fullName = session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "User";
        setUserName(fullName);

        // Fetch all transactions for current month (for daily, weekly, category views)
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        const startDate = firstDay.toISOString().split('T')[0];
        const endDate = lastDay.toISOString().split('T')[0];

        // Fetch last 12 months for monthly view
        const twoelveMonthsAgo = new Date();
        twoelveMonthsAgo.setMonth(twoelveMonthsAgo.getMonth() - 11);
        const monthlyStartDate = new Date(twoelveMonthsAgo.getFullYear(), twoelveMonthsAgo.getMonth(), 1).toISOString().split('T')[0];
        const monthlyEndDate = endDate;

        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", session.user.id)
          .gte("value_date", startDate)
          .lte("value_date", endDate)
          .order("value_date", { ascending: true });

        const { data: monthlyData, error: monthlyError } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", session.user.id)
          .gte("value_date", monthlyStartDate)
          .lte("value_date", monthlyEndDate)
          .order("value_date", { ascending: true });

        if (!error && data) {
          // Process daily spending
          const dailyData = {};
          data.forEach((t) => {
            if (!dailyData[t.value_date]) {
              dailyData[t.value_date] = { DEBIT: 0, CREDIT: 0 };
            }
            if (t.type === "DEBIT") {
              dailyData[t.value_date].DEBIT += t.amount || 0;
            } else {
              dailyData[t.value_date].CREDIT += t.amount || 0;
            }
          });

          const daily = Object.entries(dailyData)
            .map(([date, amounts]) => ({
              date,
              amount: amounts.DEBIT,
              type: "DEBIT",
              income: amounts.CREDIT,
            }))
            .filter((d) => d.amount > 0);

          setDailySpending(daily);

          // Process weekly spending
          const weeklyData = {};
          data.forEach((t) => {
            const date = new Date(t.value_date);
            const weekStart = new Date(date);
            weekStart.setDate(date.getDate() - date.getDay());
            const weekKey = weekStart.toISOString().split('T')[0];

            if (!weeklyData[weekKey]) {
              weeklyData[weekKey] = { DEBIT: 0, CREDIT: 0 };
            }
            if (t.type === "DEBIT") {
              weeklyData[weekKey].DEBIT += t.amount || 0;
            } else {
              weeklyData[weekKey].CREDIT += t.amount || 0;
            }
          });

          const weekly = Object.entries(weeklyData)
            .map(([date, amounts]) => ({
              date: `Week of ${date}`,
              amount: amounts.DEBIT,
              type: "DEBIT",
              income: amounts.CREDIT,
            }))
            .filter((d) => d.amount > 0);

          setWeeklySpending(weekly);

          // Process category spending (using reference field as category indicator)
          const categoryData = {};
          data
            .filter((t) => t.type === "DEBIT")
            .forEach((t) => {
              const category = t.reference?.substring(0, 15) || "Other";
              if (!categoryData[category]) {
                categoryData[category] = 0;
              }
              categoryData[category] += t.amount || 0;
            });

          const categories = Object.entries(categoryData)
            .map(([name, amount]) => ({
              date: name,
              amount,
              type: "DEBIT",
            }))
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 10);

          setCategorySpending(categories);

          // Process monthly spending (last 12 months)
          if (monthlyData && monthlyData.length > 0) {
            const monthlyDataObj = {};
            monthlyData.forEach((t) => {
              const date = new Date(t.value_date);
              const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
              
              if (!monthlyDataObj[monthKey]) {
                monthlyDataObj[monthKey] = { DEBIT: 0, CREDIT: 0 };
              }
              if (t.type === "DEBIT") {
                monthlyDataObj[monthKey].DEBIT += t.amount || 0;
              } else {
                monthlyDataObj[monthKey].CREDIT += t.amount || 0;
              }
            });

            const monthly = Object.entries(monthlyDataObj)
              .map(([date, amounts]) => ({
                date: date,
                amount: amounts.DEBIT,
                type: "DEBIT",
                income: amounts.CREDIT,
              }))
              .filter((d) => d.amount > 0)
              .sort((a, b) => a.date.localeCompare(b.date));

            setMonthlySpending(monthly);
          }
        }
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();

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
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [router]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      window.location.href = "/login";
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const getDisplayData = () => {
    switch (viewMode) {
      case "weekly":
        return weeklySpending;
      case "monthly":
        return monthlySpending;
      case "category":
        return categorySpending;
      default:
        return dailySpending;
    }
  };

  const getTotalAmount = () => {
    return getDisplayData().reduce((sum, d) => sum + d.amount, 0);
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
            style={{ transform: "translate(-50%, -50%)", opacity: 0.5 }}
          />
        </>
      )}

      {/* Decorative background */}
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
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white">Spending Report</h1>
              <p className="text-gray-300 mt-2">Analysis of your monthly expenses</p>
            </div>
            <Link href="/dashboard">
              <button className="px-6 py-3 rounded-lg bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition-all duration-300">
                ← Back to Dashboard
              </button>
            </Link>
          </div>

          {/* View Mode Toggle */}
          <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <h2 className="text-lg font-bold text-white mb-4">Report View</h2>
            <div className="flex gap-4 flex-wrap">
              <button
                onClick={() => setViewMode("daily")}
                className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 ${
                  viewMode === "daily"
                    ? "bg-red-500 text-white shadow-lg shadow-red-500/50"
                    : "bg-white/10 border border-white/20 text-white hover:bg-white/20"
                }`}
              >
                📅 Daily Spending
              </button>
              <button
                onClick={() => setViewMode("weekly")}
                className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 ${
                  viewMode === "weekly"
                    ? "bg-red-500 text-white shadow-lg shadow-red-500/50"
                    : "bg-white/10 border border-white/20 text-white hover:bg-white/20"
                }`}
              >
                📊 Weekly Spending
              </button>
              <button
                onClick={() => setViewMode("monthly")}
                className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 ${
                  viewMode === "monthly"
                    ? "bg-red-500 text-white shadow-lg shadow-red-500/50"
                    : "bg-white/10 border border-white/20 text-white hover:bg-white/20"
                }`}
              >
                📈 Monthly Spending
              </button>
              <button
                onClick={() => setViewMode("category")}
                className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 ${
                  viewMode === "category"
                    ? "bg-red-500 text-white shadow-lg shadow-red-500/50"
                    : "bg-white/10 border border-white/20 text-white hover:bg-white/20"
                }`}
              >
                🏷️ By Reference
              </button>
            </div>
          </div>

          {/* Summary Card */}
          <div className="p-6 rounded-xl bg-gradient-to-br from-red-500/20 to-red-500/10 border border-red-500/30 backdrop-blur-sm">
            <p className="text-sm text-gray-300 mb-2">Total {viewMode === "daily" ? "Daily" : viewMode === "weekly" ? "Weekly" : viewMode === "monthly" ? "Monthly" : "Category"} Spending</p>
            <h2 className="text-5xl font-bold text-white">₹{getTotalAmount().toFixed(2)}</h2>
            <p className="text-sm text-red-400 mt-2">{getDisplayData().length} entries</p>
          </div>

          {/* Chart */}
          <div className="p-8 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-white mb-8">
              {viewMode === "daily" && "Daily Spending Breakdown"}
              {viewMode === "weekly" && "Weekly Spending Breakdown"}
              {viewMode === "monthly" && "Monthly Spending Breakdown"}
              {viewMode === "category" && "Top Spending by Reference"}
            </h2>

            {isLoading ? (
              <div className="text-center text-gray-400 py-8">Loading...</div>
            ) : (
              <BarChart data={getDisplayData()} />
            )}
          </div>

          {/* Stats Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <p className="text-sm text-gray-400 mb-2">Average Spending</p>
              <h3 className="text-3xl font-bold text-white">
                ₹
                {getDisplayData().length > 0
                  ? (getTotalAmount() / getDisplayData().length).toFixed(2)
                  : "0.00"}
              </h3>
              <p className="text-xs text-gray-500 mt-2">Per {viewMode}</p>
            </div>

            <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <p className="text-sm text-gray-400 mb-2">Highest Spending</p>
              <h3 className="text-3xl font-bold text-white">
                ₹
                {getDisplayData().length > 0
                  ? Math.max(...getDisplayData().map((d) => d.amount)).toFixed(2)
                  : "0.00"}
              </h3>
              <p className="text-xs text-gray-500 mt-2">Single {viewMode === "daily" ? "day" : viewMode === "weekly" ? "week" : "reference"}</p>
            </div>

            <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <p className="text-sm text-gray-400 mb-2">Lowest Spending</p>
              <h3 className="text-3xl font-bold text-white">
                ₹
                {getDisplayData().length > 0
                  ? Math.min(...getDisplayData().map((d) => d.amount)).toFixed(2)
                  : "0.00"}
              </h3>
              <p className="text-xs text-gray-500 mt-2">Single {viewMode === "daily" ? "day" : viewMode === "weekly" ? "week" : "reference"}</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-4 border-t border-[#2a2a2a] backdrop-blur-sm bg-black/20 flex-shrink-0 w-full mt-auto">
        <p className="text-xs text-gray-500">Comprehensive spending analysis and reports</p>
      </footer>
    </div>
  );
}

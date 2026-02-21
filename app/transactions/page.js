"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function TransactionsPage() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isClient, setIsClient] = useState(false);
  const [userName, setUserName] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filters
  const [filters, setFilters] = useState({
    type: "ALL", // ALL, DEBIT, CREDIT
    startDate: "",
    endDate: "",
    minAmount: "",
    maxAmount: "",
    searchReference: "",
  });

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

        // Fetch all transactions for current month
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        const startDate = firstDay.toISOString().split('T')[0];
        const endDate = lastDay.toISOString().split('T')[0];

        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", session.user.id)
          .gte("value_date", startDate)
          .lte("value_date", endDate)
          .order("value_date", { ascending: false });

        if (!error && data) {
          setTransactions(data);
          setFilteredTransactions(data);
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

  // Apply filters
  useEffect(() => {
    let result = [...transactions];

    // Type filter
    if (filters.type !== "ALL") {
      result = result.filter((t) => t.type === filters.type);
    }

    // Date filters
    if (filters.startDate) {
      result = result.filter((t) => t.value_date >= filters.startDate);
    }
    if (filters.endDate) {
      result = result.filter((t) => t.value_date <= filters.endDate);
    }

    // Amount filters
    if (filters.minAmount) {
      result = result.filter((t) => (t.amount || 0) >= parseFloat(filters.minAmount));
    }
    if (filters.maxAmount) {
      result = result.filter((t) => (t.amount || 0) <= parseFloat(filters.maxAmount));
    }

    // Reference search
    if (filters.searchReference) {
      result = result.filter((t) =>
        (t.reference || "").toLowerCase().includes(filters.searchReference.toLowerCase())
      );
    }

    setFilteredTransactions(result);
  }, [filters, transactions]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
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
              <h1 className="text-4xl font-bold text-white">All Transactions</h1>
              <p className="text-gray-300 mt-2">Total: {filteredTransactions.length} transactions</p>
            </div>
            <Link href="/dashboard">
              <button className="px-6 py-3 rounded-lg bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition-all duration-300">
                ← Back to Dashboard
              </button>
            </Link>
          </div>

          {/* Filters */}
          <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <h2 className="text-lg font-bold text-white mb-4">Filters</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {/* Type Filter */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">Transaction Type</label>
                <select
                  name="type"
                  value={filters.type}
                  onChange={handleFilterChange}
                  className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:border-red-500 outline-none transition-colors"
                >
                  <option value="ALL" className="bg-[#1a1a1a]">All Types</option>
                  <option value="DEBIT" className="bg-[#1a1a1a]">Debit (Spent)</option>
                  <option value="CREDIT" className="bg-[#1a1a1a]">Credit (Income)</option>
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">Start Date</label>
                <input
                  type="date"
                  name="startDate"
                  value={filters.startDate}
                  onChange={handleFilterChange}
                  className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:border-red-500 outline-none transition-colors"
                />
              </div>

              {/* End Date */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">End Date</label>
                <input
                  type="date"
                  name="endDate"
                  value={filters.endDate}
                  onChange={handleFilterChange}
                  className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:border-red-500 outline-none transition-colors"
                />
              </div>

              {/* Min Amount */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">Min Amount (₹)</label>
                <input
                  type="number"
                  name="minAmount"
                  value={filters.minAmount}
                  onChange={handleFilterChange}
                  placeholder="0"
                  className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:border-red-500 outline-none transition-colors"
                />
              </div>

              {/* Max Amount */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">Max Amount (₹)</label>
                <input
                  type="number"
                  name="maxAmount"
                  value={filters.maxAmount}
                  onChange={handleFilterChange}
                  placeholder="No limit"
                  className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:border-red-500 outline-none transition-colors"
                />
              </div>

              {/* Search Reference */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">Search Reference</label>
                <input
                  type="text"
                  name="searchReference"
                  value={filters.searchReference}
                  onChange={handleFilterChange}
                  placeholder="Search..."
                  className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:border-red-500 outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm overflow-hidden">
            <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/10 bg-black/40 font-semibold text-gray-300 text-sm">
              <div className="col-span-2">Type</div>
              <div className="col-span-2">Date</div>
              <div className="col-span-3">Reference</div>
              <div className="col-span-2">Currency</div>
              <div className="col-span-3 text-right">Amount</div>
            </div>

            <div className="divide-y divide-white/10 max-h-[600px] overflow-y-auto">
              {isLoading ? (
                <div className="p-8 text-center text-gray-400">Loading...</div>
              ) : filteredTransactions.length === 0 ? (
                <div className="p-8 text-center text-gray-400">No transactions found</div>
              ) : (
                filteredTransactions.map((transaction) => (
                  <div key={transaction.id} className="grid grid-cols-12 gap-4 p-4 hover:bg-white/5 transition-colors duration-300">
                    <div className="col-span-2">
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        transaction.type === "DEBIT"
                          ? "bg-red-500/10 border border-red-500/30 text-red-400"
                          : "bg-green-500/10 border border-green-500/30 text-green-400"
                      }`}>
                        {transaction.type}
                      </span>
                    </div>
                    <div className="col-span-2 text-gray-400">{transaction.value_date}</div>
                    <div className="col-span-3 text-gray-300 truncate" title={transaction.reference || "N/A"}>
                      {transaction.reference || "N/A"}
                    </div>
                    <div className="col-span-2 text-gray-400">{transaction.currency}</div>
                    <div className={`col-span-3 text-right font-semibold ${
                      transaction.type === "DEBIT" ? "text-red-400" : "text-green-400"
                    }`}>
                      ₹{transaction.amount?.toFixed(2) || "0.00"}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-4 border-t border-[#2a2a2a] backdrop-blur-sm bg-black/20 flex-shrink-0 w-full mt-auto">
        <p className="text-xs text-gray-500">View and filter all your transactions</p>
      </footer>
    </div>
  );
}

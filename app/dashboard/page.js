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
  const [session, setSession] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [allTransactions, setAllTransactions] = useState([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const router = useRouter();
  const cursorRef = useRef(null);
  const ringRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setIsClient(true);

    // Fetch user session and profile
    const fetchUserData = async () => {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();

        if (currentSession) {
          setSession(currentSession);
          setUserEmail(currentSession.user.email || "");

          // Get full name from user metadata
          const fullName = currentSession.user.user_metadata?.full_name || currentSession.user.email?.split("@")[0] || "User";
          setUserName(fullName);

          // Fetch transactions for this user
          await fetchTransactions(currentSession);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    const fetchTransactions = async (currentSession) => {
      try {
        setIsLoadingTransactions(true);
        
        // Get current month date range
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        const startDate = firstDay.toISOString().split('T')[0];
        const endDate = lastDay.toISOString().split('T')[0];

        // Fetch ALL transactions for stats calculation
        const { data: allData, error: allError } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", currentSession.user.id)
          .gte("value_date", startDate)
          .lte("value_date", endDate)
          .order("value_date", { ascending: false });

        if (allError) {
          console.error("Error fetching transactions:", allError);
          setAllTransactions([]);
          setTransactions([]);
        } else {
          setAllTransactions(allData || []);
          // Display only 10 transactions
          setTransactions((allData || []).slice(0, 10));
        }
      } catch (error) {
        console.error("Error:", error);
        setAllTransactions([]);
        setTransactions([]);
      } finally {
        setIsLoadingTransactions(false);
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

  const handleMT950Upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.name.endsWith(".txt")) {
      setUploadMessage("Please upload a .txt file");
      setUploadSuccess(false);
      return;
    }

    setIsUploading(true);
    setUploadMessage("");

    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (!currentSession) {
        setUploadMessage("Session expired. Please login again.");
        setUploadSuccess(false);
        setIsUploading(false);
        return;
      }

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload-mt950", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${currentSession.access_token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        setUploadMessage(`Upload failed: ${result.error || "Unknown error"}`);
        setUploadSuccess(false);
      } else {
        setUploadMessage(`Successfully imported ${result.processed} transactions!`);
        setUploadSuccess(true);
        
        // Refresh transactions after successful upload
        setTimeout(async () => {
          // Get current month date range
          const now = new Date();
          const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
          const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          
          const startDate = firstDay.toISOString().split('T')[0];
          const endDate = lastDay.toISOString().split('T')[0];

          const { data, error } = await supabase
            .from("transactions")
            .select("*")
            .eq("user_id", currentSession.user.id)
            .gte("value_date", startDate)
            .lte("value_date", endDate)
            .order("value_date", { ascending: false });
          
          if (!error) {
            setAllTransactions(data || []);
            setTransactions((data || []).slice(0, 10));
          }
          // Clear message after 3 seconds
          setTimeout(() => {
            setUploadMessage("");
          }, 3000);
        }, 500);
      }
    } catch (error) {
      console.error("Upload error:", error);
      setUploadMessage("An error occurred during upload");
      setUploadSuccess(false);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Calculate stats from ALL transactions in the month
  const calculateStats = () => {
    if (allTransactions.length === 0) {
      return [
        { label: "Total Spent", value: "₹0", change: "No transactions yet" },
        { label: "Total Income", value: "₹0", change: "No transactions yet" },
        { label: "Net Balance", value: "₹0", change: "Import MT950 files" },
      ];
    }

    const debits = allTransactions
      .filter((t) => t.type === "DEBIT")
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const credits = allTransactions
      .filter((t) => t.type === "CREDIT")
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const net = credits - debits;

    return [
      { label: "Total Spent", value: `₹${debits.toFixed(2)}`, change: `${allTransactions.filter(t => t.type === "DEBIT").length} debits` },
      { label: "Total Income", value: `₹${credits.toFixed(2)}`, change: `${allTransactions.filter(t => t.type === "CREDIT").length} credits` },
      { label: "Net Balance", value: `₹${net.toFixed(2)}`, change: net >= 0 ? "Positive balance" : "Negative balance" },
    ];
  };

  const stats = calculateStats();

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
          <div className="flex flex-col gap-4">
            <div className="flex gap-4">
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="group relative inline-block"
              >
                <div className="absolute -inset-0.5 bg-gradient-to-r from-red-500 via-red-500 to-red-600 rounded-lg blur-lg opacity-75 group-hover:opacity-100 transition-opacity duration-300 group-hover:blur-xl shadow-2xl"></div>
                <div className="relative px-6 py-3 bg-red-500 hover:bg-red-600 disabled:bg-red-500/50 text-white font-semibold rounded-lg transition-all duration-300 cursor-pointer">
                  {isUploading ? "Uploading..." : "📄 Import MT950"}
                </div>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt"
                onChange={handleMT950Upload}
                disabled={isUploading}
                className="hidden"
              />
              <Link href="/reports">
                <button className="px-6 py-3 rounded-lg bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition-all duration-300">
                  View Reports
                </button>
              </Link>
            </div>

            {/* Upload Status Message */}
            {uploadMessage && (
              <div className={`p-4 rounded-lg border ${uploadSuccess ? "bg-green-500/10 border-green-500/30 text-green-400" : "bg-red-500/10 border-red-500/30 text-red-400"}`}>
                {uploadMessage}
              </div>
            )}
          </div>

          {/* Expenses Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Recent Transactions</h2>
              <Link href="/transactions">
                <button className="text-sm text-red-400 hover:text-red-300 transition-colors cursor-pointer">
                  View All →
                </button>
              </Link>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm overflow-hidden">
              <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/10 bg-black/40 font-semibold text-gray-300 text-sm">
                <div className="col-span-2">Type</div>
                <div className="col-span-3">Reference</div>
                <div className="col-span-3">Date</div>
                <div className="col-span-2">Currency</div>
                <div className="col-span-2 text-right">Amount</div>
              </div>

              <div className="divide-y divide-white/10">
                {isLoadingTransactions ? (
                  <div className="p-8 text-center text-gray-400">
                    Loading transactions...
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="p-8 text-center text-gray-400">
                    No transactions yet. Import an MT950 file to get started!
                  </div>
                ) : (
                  transactions.map((transaction) => (
                    <div key={transaction.id} className="grid grid-cols-12 gap-4 p-4 hover:bg-white/5 transition-colors duration-300">
                      <div className="col-span-2">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${transaction.type === "DEBIT" ? "bg-red-500/10 border border-red-500/30 text-red-400" : "bg-green-500/10 border border-green-500/30 text-green-400"}`}>
                          {transaction.type}
                        </span>
                      </div>
                      <div className="col-span-3 text-gray-300 truncate">{transaction.reference || "N/A"}</div>
                      <div className="col-span-3 text-gray-400">{transaction.value_date}</div>
                      <div className="col-span-2 text-gray-400">{transaction.currency}</div>
                      <div className={`col-span-2 text-right font-semibold ${transaction.type === "DEBIT" ? "text-red-400" : "text-green-400"}`}>
                        ₹{transaction.amount?.toFixed(2) || "0.00"}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Budget Overview */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Transaction Summary */}
            <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-white mb-4">Transaction Summary</h3>
              <div className="space-y-4">
                {[
                  { 
                    label: "Total Debits", 
                    value: transactions.filter(t => t.type === "DEBIT").reduce((sum, t) => sum + (t.amount || 0), 0),
                    color: "red"
                  },
                  { 
                    label: "Total Credits", 
                    value: transactions.filter(t => t.type === "CREDIT").reduce((sum, t) => sum + (t.amount || 0), 0),
                    color: "green"
                  },
                  { 
                    label: "Transaction Count", 
                    value: transactions.length,
                    isCount: true,
                    color: "blue"
                  },
                ].map((item, idx) => (
                  <div key={idx} className={`p-4 rounded-lg bg-${item.color}-500/10 border border-${item.color}-500/30`}>
                    <p className={`text-sm text-gray-300 mb-1`}>{item.label}</p>
                    <p className={`text-lg font-bold text-${item.color}-400`}>
                      {item.isCount ? item.value : `₹${item.value.toFixed(2)}`}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-white mb-4">Insights</h3>
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                  <p className="text-sm text-gray-300 mb-1">Highest Debit</p>
                  <p className="text-lg font-bold text-red-400">
                    ₹{Math.max(0, ...transactions.filter(t => t.type === "DEBIT").map(t => t.amount || 0)).toFixed(2)}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/30">
                  <p className="text-sm text-gray-300 mb-1">Highest Credit</p>
                  <p className="text-lg font-bold text-green-400">
                    ₹{Math.max(0, ...transactions.filter(t => t.type === "CREDIT").map(t => t.amount || 0)).toFixed(2)}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                  <p className="text-sm text-gray-300 mb-1">Latest Transaction</p>
                  <p className="text-lg font-bold text-blue-400">
                    {transactions.length > 0 ? transactions[0].value_date : "No transactions"}
                  </p>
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

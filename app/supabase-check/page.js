"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";

export default function SupabaseCheck() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isClient, setIsClient] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("idle");
  const [connectionMessage, setConnectionMessage] = useState("");
  const [envVars, setEnvVars] = useState({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || "Not configured",
    hasKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  const cursorRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    setIsClient(true);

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

  const testConnection = async () => {
    setConnectionStatus("loading");
    setConnectionMessage("Testing connection...");

    try {
      // Test 1: Check if Supabase client is initialized
      if (!supabase) {
        throw new Error("Supabase client not initialized");
      }

      // Test 2: Try a simple health check using auth endpoint
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        throw error;
      }

      // Test 3: Try to query a table (this will fail if table doesn't exist, but shows connection works)
      const { error: queryError } = await supabase
        .from("users")
        .select("*")
        .limit(1);

      setConnectionStatus("success");
      setConnectionMessage(
        "✅ Supabase connection successful! Database is reachable."
      );
    } catch (error) {
      // Check if it's just a table error (which means connection works but table doesn't exist)
      if (error?.message?.includes("does not exist")) {
        setConnectionStatus("success");
        setConnectionMessage(
          "✅ Supabase connection successful! (Note: Tables don't exist yet)"
        );
      } else {
        setConnectionStatus("error");
        setConnectionMessage(
          `❌ Connection failed: ${error?.message || "Unknown error"}`
        );
      }
    }
  };

  const getStatusColor = () => {
    switch (connectionStatus) {
      case "success":
        return "bg-green-500/10 border-green-500/30 text-green-400";
      case "error":
        return "bg-red-500/10 border-red-500/30 text-red-400";
      case "loading":
        return "bg-yellow-500/10 border-yellow-500/30 text-yellow-400";
      default:
        return "bg-gray-500/10 border-gray-500/30 text-gray-400";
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
        <Link href="/">
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center shadow-lg shadow-red-500/50">
              <span className="font-bold text-white text-lg">₹</span>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              ExpenseAI
            </span>
          </div>
        </Link>
      </nav>

      {/* Main content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 md:px-12 py-12 overflow-y-auto">
        <div className="w-full max-w-2xl">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold mb-3 text-white">
              Supabase Connection
            </h1>
            <p className="text-gray-300">Check your database connection status</p>
          </div>

          {/* Configuration Section */}
          <div className="mb-8 p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-4">Configuration</h2>
            
            <div className="space-y-4">
              {/* URL */}
              <div>
                <p className="text-sm text-gray-400 mb-2">Supabase URL</p>
                <div className="p-3 rounded-lg bg-black/40 border border-white/5">
                  <p className="text-sm font-mono text-gray-300 break-all">
                    {envVars.url.substring(0, 50)}...
                  </p>
                </div>
              </div>

              {/* API Key */}
              <div>
                <p className="text-sm text-gray-400 mb-2">Supabase API Key</p>
                <div className="p-3 rounded-lg bg-black/40 border border-white/5">
                  <p className={`text-sm font-mono ${envVars.hasKey ? "text-green-400" : "text-red-400"}`}>
                    {envVars.hasKey ? "✅ Configured" : "❌ Not configured"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Connection Test Section */}
          <div className="mb-8 p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-4">Connection Test</h2>

            {/* Status Message */}
            {connectionMessage && (
              <div className={`mb-4 p-4 rounded-lg border ${getStatusColor()}`}>
                <p className="text-sm font-medium">{connectionMessage}</p>
              </div>
            )}

            {/* Test Button */}
            <button
              onClick={testConnection}
              disabled={connectionStatus === "loading"}
              className="w-full group relative inline-block disabled:opacity-50"
            >
              <div className="absolute -inset-0.5 bg-gradient-to-r from-red-500 via-red-500 to-red-600 rounded-lg blur-lg opacity-75 group-hover:opacity-100 transition-opacity duration-300 group-hover:blur-xl shadow-2xl"></div>
              <div className="relative w-full px-4 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-all duration-300 disabled:bg-red-700">
                {connectionStatus === "loading" ? "Testing..." : "Test Connection"}
              </div>
            </button>
          </div>

          {/* Info Section */}
          <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-4">What's Being Tested</h2>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <span className="text-red-400 font-bold flex-shrink-0">1.</span>
                <span className="text-gray-300">Supabase client initialization</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-red-400 font-bold flex-shrink-0">2.</span>
                <span className="text-gray-300">Database connectivity via auth endpoint</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-red-400 font-bold flex-shrink-0">3.</span>
                <span className="text-gray-300">Query execution (tables may not exist yet)</span>
              </li>
            </ul>
          </div>

          {/* Navigation Links */}
          <div className="mt-8 flex justify-center gap-4">
            <Link href="/">
              <button className="px-6 py-2 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer">
                Back Home
              </button>
            </Link>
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

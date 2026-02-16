"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";

export default function Home() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isClient, setIsClient] = useState(false);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0f0f] via-[#1a1a1a] to-[#0f0f0f] text-white flex flex-col cursor-none">
      {/* Custom cursor - only render on client */}
      {isClient && (
        <>
          {/* Main cursor dot */}
          <div
            ref={cursorRef}
            className="fixed w-4 h-4 bg-red-500 rounded-full pointer-events-none z-[9999]"
            style={{
              transform: "translate(-50%, -50%)",
              boxShadow: "0 0 20px rgba(239, 68, 68, 0.8), 0 0 40px rgba(239, 68, 68, 0.4)",
            }}
          />
          {/* Outer cursor ring */}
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
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center shadow-lg shadow-red-500/50">
            <span className="font-bold text-white text-lg">₹</span>
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
            ExpenseAI
          </span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          <a href="#features" className="text-sm text-gray-300 hover:text-white transition-colors cursor-pointer">
            Features
          </a>
          <a href="#about" className="text-sm text-gray-300 hover:text-white transition-colors cursor-pointer">
            About
          </a>
          <a href="#contact" className="text-sm text-gray-300 hover:text-white transition-colors cursor-pointer">
            Contact
          </a>
          <Link href="/login">
            <button className="text-sm px-4 py-2 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer">
              Sign In
            </button>
          </Link>
        </div>
      </nav>

      {/* Main content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 md:px-12 py-12">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          {/* AI Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/30 rounded-full backdrop-blur-sm">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            <span className="text-sm font-medium text-red-400">Powered by Advanced AI</span>
          </div>

          {/* Main headline */}
          <h1 className="text-5xl md:text-7xl font-bold leading-tight tracking-tight">
            <span className="block text-white">Smart Expense</span>
            <span className="block bg-gradient-to-r from-red-400 via-red-500 to-red-600 bg-clip-text text-transparent">
              Management
            </span>
          </h1>

          {/* Subheading */}
          <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
            Track, analyze, and optimize your spending with AI-powered insights. Understand your finances like never before and make smarter financial decisions.
          </p>

          {/* Features highlight */}
          <div className="grid md:grid-cols-3 gap-4 py-8 max-w-2xl mx-auto">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-red-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-red-500/10 cursor-pointer">
              <div className="text-2xl mb-2">🤖</div>
              <p className="text-sm font-medium text-gray-300">AI Analysis</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-red-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-red-500/10 cursor-pointer">
              <div className="text-2xl mb-2">📊</div>
              <p className="text-sm font-medium text-gray-300">Smart Insights</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-red-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-red-500/10 cursor-pointer">
              <div className="text-2xl mb-2">⚡</div>
              <p className="text-sm font-medium text-gray-300">Instant Reports</p>
            </div>
          </div>

          {/* CTA Button */}
          <div className="pt-8">
            <Link href="/login">
              <div className="group relative inline-block cursor-pointer">
                <div className="absolute -inset-1 bg-gradient-to-r from-red-500 via-red-500 to-red-600 rounded-lg blur-lg opacity-75 group-hover:opacity-100 transition-opacity duration-300 group-hover:blur-xl shadow-2xl"></div>
                <div className="relative px-8 md:px-12 py-4 md:py-5 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg inline-block transition-all duration-300 flex items-center gap-2 group-hover:gap-3">
                  Get Started
                  <span className="text-xl">→</span>
                </div>
              </div>
            </Link>
          </div>

          {/* Secondary CTA */}
          <p className="text-sm text-gray-400 pt-4">
            No credit card required • Free to get started
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-4 border-t border-[#2a2a2a] backdrop-blur-sm bg-black/20 flex-shrink-0 w-full">
        <p className="text-xs text-gray-500">
          Built with Next.js • Designed for modern finance
        </p>
      </footer>
    </div>
  );
}

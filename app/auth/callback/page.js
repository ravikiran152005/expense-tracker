"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function AuthCallback() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const handleEmailConfirmation = async () => {
      try {
        // Supabase SDK automatically processes the hash from the URL
        // and creates a session if the email confirmation is valid
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          setError(error.message);
          setIsLoading(false);
          return;
        }

        if (data.session) {
          // Email was successfully confirmed and session is created
          setSuccess(true);
          setIsLoading(false);

          // Redirect to login after brief delay so user can see the message
          setTimeout(() => {
            router.push("/login");
          }, 2000);
        } else {
          // Session wasn't created, email might already be confirmed
          setSuccess(true);
          setIsLoading(false);

          setTimeout(() => {
            router.push("/login");
          }, 2000);
        }
      } catch (err) {
        console.error("Confirmation error:", err);
        setError("An error occurred during email confirmation. Please try again.");
        setIsLoading(false);
      }
    };

    // Small delay to ensure Supabase SDK has processed the URL
    const timer = setTimeout(() => {
      handleEmailConfirmation();
    }, 500);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0f0f] via-[#1a1a1a] to-[#0f0f0f] text-white flex flex-col items-center justify-center">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-red-500/5 rounded-full blur-3xl opacity-30 -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-red-500/5 rounded-full blur-3xl opacity-30 translate-x-1/2 translate-y-1/2"></div>

      <div className="relative z-10 text-center max-w-md mx-auto px-6">
        {isLoading && (
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center">
              <div className="w-12 h-12 border-4 border-white/20 rounded-full border-t-red-500 animate-spin"></div>
            </div>
            <h1 className="text-2xl font-bold text-white">Confirming your email...</h1>
            <p className="text-gray-300">Please wait while we verify your email address</p>
          </div>
        )}

        {success && !isLoading && (
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/10 border border-green-500/30">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white">Email confirmed!</h1>
            <p className="text-gray-300">Your account is now active. Redirecting to login...</p>
          </div>
        )}

        {error && (
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white">Confirmation failed</h1>
            <p className="text-gray-300 mb-4">{error}</p>
            <a
              href="/login"
              className="inline-block px-6 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors"
            >
              Back to Login
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

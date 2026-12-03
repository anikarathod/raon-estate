"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push("/admin");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-charcoal px-4">
      <div className="max-w-md w-full bg-warm-white p-8 shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif text-charcoal tracking-widest">
            RAON <span className="font-light">ESTATE</span>
          </h1>
          <p className="text-gray-500 text-sm mt-2 uppercase tracking-wider">Admin Portal</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 mb-6 text-sm border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne transition-colors text-charcoal"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne transition-colors text-charcoal"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-charcoal text-warm-white py-3 uppercase tracking-widest text-sm hover:bg-champagne hover:text-charcoal transition-all duration-300"
          >
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
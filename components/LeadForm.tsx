"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LeadForm({ propertyId }: { propertyId: string }) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const message = formData.get("message") as string;

    const { error: dbError } = await supabase
      .from("inquiries")
      .insert([
        {
          property_id: propertyId,
          name,
          email,
          phone,
          message,
          source: "property_detail",
        },
      ]);

    setLoading(false);

    if (dbError) {
      setError("Failed to send inquiry. Please try again.");
      console.error(dbError);
    } else {
      setSuccess(true);
    }
  };

  if (success) {
    return (
      <div className="bg-green-900/50 border border-green-500/50 p-6 text-center">
        <h4 className="text-xl font-serif text-white mb-2">Inquiry Sent!</h4>
        <p className="text-sm text-gray-300 font-light">
          Thank you for your interest. Our team will contact you shortly.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="text-red-400 text-sm">{error}</div>}
      
      <div>
        <input 
          type="text" 
          name="name" 
          required 
          placeholder="Full Name" 
          className="w-full bg-transparent border-b border-gray-600 py-3 text-white placeholder-gray-500 outline-none focus:border-champagne transition-colors" 
        />
      </div>
      <div>
        <input 
          type="email" 
          name="email" 
          required 
          placeholder="Email Address" 
          className="w-full bg-transparent border-b border-gray-600 py-3 text-white placeholder-gray-500 outline-none focus:border-champagne transition-colors" 
        />
      </div>
      <div>
        <input 
          type="tel" 
          name="phone" 
          required 
          placeholder="Phone Number" 
          className="w-full bg-transparent border-b border-gray-600 py-3 text-white placeholder-gray-500 outline-none focus:border-champagne transition-colors" 
        />
      </div>
      <div>
        <textarea 
          name="message" 
          rows={3} 
          placeholder="Message (Optional)" 
          className="w-full bg-transparent border-b border-gray-600 py-3 text-white placeholder-gray-500 outline-none focus:border-champagne transition-colors resize-none"
        ></textarea>
      </div>
      <button 
        type="submit" 
        disabled={loading}
        className="w-full bg-champagne text-charcoal py-4 mt-4 uppercase tracking-widest text-sm font-medium hover:bg-white transition-colors"
      >
        {loading ? "Sending..." : "Request Details"}
      </button>
    </form>
  );
}
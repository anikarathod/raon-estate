"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

export default function ContactPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      message: formData.get("message") as string,
      source: "contact_page", // Differentiate from property leads
    };

    // Note: property_id is null here, which is allowed by our database schema
    const { error: dbError } = await supabase.from("inquiries").insert([data]);

    setLoading(false);

    if (dbError) {
      setError("Failed to send message. Please try again.");
      console.error(dbError);
    } else {
      setSuccess(true);
    }
  };

  return (
    <main className="min-h-screen bg-beige pt-32 pb-24 px-8">
      <div className="max-w-7xl mx-auto">
        
        <div className="text-center mb-16">
          <p className="text-champagne text-sm tracking-widest uppercase mb-4">Get in Touch</p>
          <h1 className="text-5xl md:text-6xl font-serif text-charcoal mb-6">Contact Us</h1>
          <p className="text-gray-500 font-light text-lg max-w-2xl mx-auto">
            Whether you are buying, selling, or just exploring the market, our team is here to assist you.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 bg-warm-white shadow-xl overflow-hidden">
          
          {/* Left Side: Contact Info */}
          <div className="bg-charcoal text-warm-white p-12 lg:p-16">
            <h2 className="text-3xl font-serif mb-8">Our Offices</h2>
            
            <div className="space-y-8">
              <div>
                <h3 className="text-champagne text-sm tracking-widest uppercase mb-2">Goa</h3>
                <p className="font-light text-gray-300">Assagao, North Goa<br />+91 98765 43210</p>
              </div>
              <div>
                <h3 className="text-champagne text-sm tracking-widest uppercase mb-2">Hyderabad</h3>
                <p className="font-light text-gray-300">Jubilee Hills, Hyderabad<br />+91 98765 43211</p>
              </div>
              <div>
                <h3 className="text-champagne text-sm tracking-widest uppercase mb-2">Bengaluru</h3>
                <p className="font-light text-gray-300">Whitefield, Bengaluru<br />+91 98765 43212</p>
              </div>
              <div className="pt-8 border-t border-gray-700">
                <h3 className="text-champagne text-sm tracking-widest uppercase mb-2">Email</h3>
                <p className="font-light text-gray-300">contact@raonestate.com</p>
              </div>
            </div>
          </div>

          {/* Right Side: Form */}
          <div className="p-12 lg:p-16">
            {success ? (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-2xl mb-6">✓</div>
                <h2 className="text-3xl font-serif text-charcoal mb-4">Message Sent</h2>
                <p className="text-gray-500 font-light mb-8">Thank you for reaching out. A member of our team will contact you shortly.</p>
                <Link href="/" className="bg-charcoal text-warm-white px-8 py-3 uppercase tracking-widest text-sm hover:bg-champagne hover:text-charcoal transition-colors">
                  Return Home
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <h2 className="text-3xl font-serif text-charcoal mb-8">Send a Message</h2>
                {error && <div className="text-red-500 text-sm">{error}</div>}
                
                <div>
                  <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2">Full Name</label>
                  <input type="text" name="name" required className="w-full p-4 border border-gray-300 bg-transparent outline-none focus:border-champagne transition-colors text-charcoal" />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2">Email</label>
                    <input type="email" name="email" required className="w-full p-4 border border-gray-300 bg-transparent outline-none focus:border-champagne transition-colors text-charcoal" />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2">Phone</label>
                    <input type="tel" name="phone" required className="w-full p-4 border border-gray-300 bg-transparent outline-none focus:border-champagne transition-colors text-charcoal" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2">Message</label>
                  <textarea name="message" required rows={5} className="w-full p-4 border border-gray-300 bg-transparent outline-none focus:border-champagne transition-colors text-charcoal resize-none"></textarea>
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-charcoal text-warm-white py-4 mt-4 uppercase tracking-widest text-sm hover:bg-champagne hover:text-charcoal transition-all duration-300"
                >
                  {loading ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </main>
  );
}
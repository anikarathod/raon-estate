"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminDashboard() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"properties" | "inquiries" | "seller_leads">("properties");
  
  const [properties, setProperties] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [sellerLeads, setSellerLeads] = useState<any[]>([]);
  
  const router = useRouter();

  useEffect(() => {
    const checkUserAndFetch = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push("/admin/login");
        return;
      } 
      
      setSession(session);
      
      // Fetch Properties
      const { data: propData } = await supabase.from("properties").select("*").order("created_at", { ascending: false });
      if (propData) setProperties(propData);

      // Fetch Inquiries (Leads)
      const { data: inqData } = await supabase.from("inquiries").select(`*, properties ( title )`).order("created_at", { ascending: false });
      if (inqData) setInquiries(inqData);

      // Fetch Seller Leads
      const { data: sellerData } = await supabase.from("seller_leads").select("*").order("created_at", { ascending: false });
      if (sellerData) setSellerLeads(sellerData);

      setLoading(false);
    };

    checkUserAndFetch();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
  };

  const handleDeleteProperty = async (id: string) => {
    if (!confirm("Are you sure you want to delete this property?")) return;
    const { error } = await supabase.from("properties").delete().eq("id", id);
    if (!error) setProperties(properties.filter(p => p.id !== id));
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-beige text-charcoal font-serif text-2xl">Loading Dashboard...</div>;
  }

  return (
    <div className="min-h-screen bg-beige">
      {/* Admin Navbar */}
      <nav className="bg-charcoal text-warm-white px-8 py-4 flex justify-between items-center">
        <div className="text-xl font-serif tracking-widest">
          RAON <span className="font-light">ADMIN</span>
        </div>
        <div className="flex items-center space-x-6 text-sm">
          <Link href="/" className="hover:text-champagne transition-colors">View Website</Link>
          <button onClick={handleLogout} className="bg-champagne text-charcoal px-4 py-2 font-medium hover:bg-white transition-colors">
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-12">
        
        {/* Header & Tabs */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-8 gap-4 border-b border-gray-200 pb-4">
          <div>
            <h1 className="text-3xl font-serif text-charcoal">Dashboard</h1>
            <p className="text-gray-500">Manage your real estate portfolio and leads.</p>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => setActiveTab("properties")}
              className={`px-4 py-2 uppercase tracking-widest text-sm transition-colors border-b-2 ${activeTab === "properties" ? "border-charcoal text-charcoal font-medium" : "border-transparent text-gray-400 hover:text-charcoal"}`}
            >
              Properties
            </button>
            <button 
              onClick={() => setActiveTab("inquiries")}
              className={`px-4 py-2 uppercase tracking-widest text-sm transition-colors border-b-2 ${activeTab === "inquiries" ? "border-charcoal text-charcoal font-medium" : "border-transparent text-gray-400 hover:text-charcoal"}`}
            >
              Buyer Leads ({inquiries.length})
            </button>
            <button 
              onClick={() => setActiveTab("seller_leads")}
              className={`px-4 py-2 uppercase tracking-widest text-sm transition-colors border-b-2 ${activeTab === "seller_leads" ? "border-charcoal text-charcoal font-medium" : "border-transparent text-gray-400 hover:text-charcoal"}`}
            >
              Seller Leads ({sellerLeads.length})
            </button>
          </div>

          {activeTab === "properties" && (
            <Link 
              href="/admin/add" 
              className="bg-charcoal text-warm-white px-6 py-3 uppercase tracking-widest text-sm hover:bg-champagne hover:text-charcoal transition-colors whitespace-nowrap"
            >
              + Add New Property
            </Link>
          )}
        </div>

        {/* TAB 1: PROPERTIES */}
        {activeTab === "properties" && (
          <div className="bg-warm-white shadow-sm border border-gray-200 overflow-x-auto">
            {properties.length > 0 ? (
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-sm uppercase tracking-wider text-gray-500">
                    <th className="p-4 font-medium">Property</th>
                    <th className="p-4 font-medium">Location</th>
                    <th className="p-4 font-medium">Price</th>
                    <th className="p-4 font-medium">Status</th>
                    <th className="p-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {properties.map((prop) => (
                    <tr key={prop.id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center space-x-4">
                          {prop.images && prop.images[0] ? (
                            <img src={prop.images[0]} alt={prop.title} className="w-16 h-12 object-cover" />
                          ) : (
                            <div className="w-16 h-12 bg-gray-200 flex items-center justify-center text-xs text-gray-400">No Img</div>
                          )}
                          <span className="font-medium text-charcoal">{prop.title}</span>
                        </div>
                      </td>
                      <td className="p-4 text-gray-600">{prop.location_area}, {prop.location_city}</td>
                      <td className="p-4 text-gray-600">{prop.price_label}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 text-xs uppercase tracking-wider ${prop.status === 'available' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                          {prop.status || 'Available'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button 
                          onClick={() => handleDeleteProperty(prop.id)}
                          className="text-red-500 hover:text-red-700 text-sm font-medium"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center"><p className="text-gray-500 mb-4">No properties added yet.</p></div>
            )}
          </div>
        )}

        {/* TAB 2: BUYER INQUIRIES */}
        {activeTab === "inquiries" && (
          <div className="bg-warm-white shadow-sm border border-gray-200 overflow-x-auto">
            {inquiries.length > 0 ? (
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-sm uppercase tracking-wider text-gray-500">
                    <th className="p-4 font-medium">Date</th>
                    <th className="p-4 font-medium">Customer</th>
                    <th className="p-4 font-medium">Contact</th>
                    <th className="p-4 font-medium">Property</th>
                    <th className="p-4 font-medium">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {inquiries.map((inq) => (
                    <tr key={inq.id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-4 text-sm text-gray-500 whitespace-nowrap">{new Date(inq.created_at).toLocaleDateString()}</td>
                      <td className="p-4 font-medium text-charcoal">{inq.name}</td>
                      <td className="p-4 text-sm text-gray-600">
                        <div>{inq.email}</div>
                        <div>{inq.phone}</div>
                      </td>
                      <td className="p-4 text-sm text-gray-600">{inq.properties?.title || "General Inquiry"}</td>
                      <td className="p-4 text-sm text-gray-600 max-w-xs truncate" title={inq.message}>{inq.message || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center"><p className="text-gray-500">No buyer leads yet.</p></div>
            )}
          </div>
        )}

        {/* TAB 3: SELLER LEADS */}
        {activeTab === "seller_leads" && (
          <div className="bg-warm-white shadow-sm border border-gray-200 overflow-x-auto">
            {sellerLeads.length > 0 ? (
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-sm uppercase tracking-wider text-gray-500">
                    <th className="p-4 font-medium">Date</th>
                    <th className="p-4 font-medium">Owner</th>
                    <th className="p-4 font-medium">Contact</th>
                    <th className="p-4 font-medium">Property Details</th>
                    <th className="p-4 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {sellerLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-4 text-sm text-gray-500 whitespace-nowrap">{new Date(lead.created_at).toLocaleDateString()}</td>
                      <td className="p-4 font-medium text-charcoal">{lead.name}</td>
                      <td className="p-4 text-sm text-gray-600">
                        <div>{lead.email}</div>
                        <div>{lead.phone}</div>
                      </td>
                      <td className="p-4 text-sm text-gray-600">
                        <div className="capitalize">{lead.property_type} in {lead.location}</div>
                        <div className="text-charcoal font-medium">{lead.expected_price}</div>
                      </td>
                      <td className="p-4 text-sm text-gray-600 max-w-xs truncate" title={lead.message}>{lead.message || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center"><p className="text-gray-500">No seller leads yet.</p></div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
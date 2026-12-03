"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AddProperty() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "apartment",
    listing_type: "buy",
    price_label: "",
    bedrooms: "",
    bathrooms: "",
    area_sqft: "",
    location_city: "Goa",
    location_area: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let uploadedImageUrl = null;

      // 1. Upload Image to Supabase Storage (if an image was selected)
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("property-images")
          .upload(filePath, imageFile);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from("property-images")
          .getPublicUrl(filePath);
          
        uploadedImageUrl = publicUrl;
      }

      // 2. Generate a URL-friendly slug from the title
      const slug = formData.title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');

      // 3. Insert into Database
      const { error: dbError } = await supabase
        .from("properties")
        .insert([
          {
            title: formData.title,
            slug: slug,
            description: formData.description,
            category: formData.category,
            listing_type: formData.listing_type,
            price_label: formData.price_label,
            bedrooms: parseInt(formData.bedrooms) || 0,
            bathrooms: parseInt(formData.bathrooms) || 0,
            area_sqft: parseInt(formData.area_sqft) || 0,
            location_city: formData.location_city,
            location_area: formData.location_area,
            images: uploadedImageUrl ? [uploadedImageUrl] : [],
          }
        ]);

      if (dbError) throw dbError;

      // Success! Redirect back to dashboard
      router.push("/admin");
      router.refresh();

    } catch (err: any) {
      setError(err.message || "An error occurred");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-beige py-12 px-4">
      <div className="max-w-3xl mx-auto bg-warm-white p-8 shadow-lg">
        <div className="flex justify-between items-center mb-8 border-b pb-4">
          <h1 className="text-3xl font-serif text-charcoal">Add New Property</h1>
          <Link href="/admin" className="text-sm text-gray-500 hover:text-charcoal">
            Cancel
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 mb-6 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title & Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">Property Title</label>
              <input type="text" name="title" required onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne" placeholder="e.g. The Azure Villa" />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">Category</label>
              <select name="category" onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne">
                <option value="apartment">Apartment</option>
                <option value="villa">Luxury Villa</option>
                <option value="independent_house">Independent House</option>
                <option value="plot">Residential Plot</option>
                <option value="commercial">Commercial</option>
                <option value="new_project">New Project</option>
              </select>
            </div>
          </div>

          {/* Price & Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">Price Label (e.g. ₹4.50 Cr)</label>
              <input type="text" name="price_label" required onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne" />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">Listing Type</label>
              <select name="listing_type" onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne">
                <option value="buy">For Sale (Buy)</option>
              </select>
            </div>
          </div>

          {/* Specs */}
          <div className="grid grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">Bedrooms</label>
              <input type="number" name="bedrooms" onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne" />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">Bathrooms</label>
              <input type="number" name="bathrooms" onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne" />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">Area (sq.ft)</label>
              <input type="number" name="area_sqft" onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne" />
            </div>
          </div>

          {/* Location */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">City</label>
              <select name="location_city" onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne">
                <option value="Goa">Goa</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Bengaluru">Bengaluru</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">Locality / Area</label>
              <input type="text" name="location_area" required onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne" placeholder="e.g. Assagao" />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">Description</label>
            <textarea name="description" rows={4} onChange={handleChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne"></textarea>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">Property Image</label>
            <input type="file" accept="image/*" onChange={handleImageChange} className="w-full p-3 border border-gray-300 bg-transparent outline-none focus:border-champagne file:mr-4 file:py-2 file:px-4 file:border-0 file:text-sm file:font-semibold file:bg-charcoal file:text-warm-white hover:file:bg-champagne hover:file:text-charcoal cursor-pointer" />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-charcoal text-warm-white py-4 uppercase tracking-widest text-sm hover:bg-champagne hover:text-charcoal transition-all duration-300"
          >
            {loading ? "Saving Property..." : "Save Property"}
          </button>
        </form>
      </div>
    </div>
  );
}
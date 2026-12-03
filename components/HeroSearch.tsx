"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HeroSearch() {
  const router = useRouter();
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Build the query string based on selected filters
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (category) params.set("category", category);

    router.push(`/properties?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="bg-warm-white p-2 flex flex-col md:flex-row gap-2 max-w-3xl mx-auto shadow-2xl">
      <select 
        value={city}
        onChange={(e) => setCity(e.target.value)}
        className="flex-1 p-4 bg-transparent border-b md:border-b-0 md:border-r border-gray-300 text-charcoal outline-none cursor-pointer"
      >
        <option value="">Any Location</option>
        <option value="Goa">Goa</option>
        <option value="Hyderabad">Hyderabad</option>
        <option value="Bengaluru">Bengaluru</option>
      </select>
      
      <select 
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="flex-1 p-4 bg-transparent border-b md:border-b-0 md:border-r border-gray-300 text-charcoal outline-none cursor-pointer"
      >
        <option value="">Any Property Type</option>
        <option value="apartment">Apartment</option>
        <option value="villa">Luxury Villa</option>
        <option value="independent_house">Independent House</option>
        <option value="plot">Residential Plot</option>
        <option value="new_project">New Project</option>
      </select>
      
      <button type="submit" className="bg-charcoal text-warm-white px-10 py-4 uppercase tracking-widest text-sm hover:bg-champagne hover:text-charcoal transition-all duration-300 font-medium">
        Search
      </button>
    </form>
  );
}
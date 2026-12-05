"use client";

import { useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle"; // <-- Import

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <nav className="absolute top-0 w-full z-50 flex items-center justify-between px-6 py-6 md:px-8 text-foreground">
        <Link href="/" className="text-xl md:text-2xl font-serif tracking-widest font-bold z-50 relative">
          RAON <span className="font-light">ESTATE</span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center space-x-8 text-sm uppercase tracking-widest">
          <Link href="/properties" className="hover:text-champagne transition-colors">Properties</Link>
          <Link href="/properties?category=new_project" className="hover:text-champagne transition-colors">New Projects</Link>
          <Link href="/about" className="hover:text-champagne transition-colors">About</Link>
          <Link href="/contact" className="hover:text-champagne transition-colors">Contact</Link>
          <ThemeToggle /> {/* <-- Add Toggle Here */}
        </div>

        {/* Mobile Hamburger Button */}
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden z-50 relative w-8 h-8 flex flex-col justify-center items-center space-y-1.5 focus:outline-none"
        >
          <span className={`block w-6 h-[2px] bg-foreground transition-transform duration-300 ${isOpen ? 'rotate-45 translate-y-[8px]' : ''}`}></span>
          <span className={`block w-6 h-[2px] bg-foreground transition-opacity duration-300 ${isOpen ? 'opacity-0' : ''}`}></span>
          <span className={`block w-6 h-[2px] bg-foreground transition-transform duration-300 ${isOpen ? '-rotate-45 -translate-y-[8px]' : ''}`}></span>
        </button>
      </nav>

      {/* Mobile Menu Overlay */}
      <div className={`fixed inset-0 bg-background z-40 flex flex-col items-center justify-center transition-transform duration-500 ease-in-out md:hidden ${isOpen ? 'translate-y-0' : '-translate-y-full'}`}>
        <div className="flex flex-col space-y-8 text-center text-2xl font-serif text-foreground uppercase tracking-widest">
          <Link href="/properties" onClick={() => setIsOpen(false)} className="hover:text-champagne transition-colors">Properties</Link>
          <Link href="/properties?category=new_project" onClick={() => setIsOpen(false)} className="hover:text-champagne transition-colors">New Projects</Link>
          <Link href="/about" onClick={() => setIsOpen(false)} className="hover:text-champagne transition-colors">About</Link>
          <Link href="/contact" onClick={() => setIsOpen(false)} className="hover:text-champagne transition-colors">Contact</Link>
          <ThemeToggle />
        </div>
      </div>
    </>
  );
}
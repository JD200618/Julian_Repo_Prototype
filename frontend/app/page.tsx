"use client";
// app/page.tsx  — Homepage
// Non-technical: First thing visitors see — a slideshow of product photos and
// a section introducing the GLH farmers cooperative.
// Technical: HeroCarousel auto-advances every 5s, pauses on hover.
// FarmerSection shows a circular farmer photo with a text description.
// Replace the Lorem Ipsum text with real GLH content before submission.

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/solid';
import { Navbar, Footer } from './components/NavbarFooter';

export default function Page() {
  return (
    <main className="min-h-screen bg-[#4c8435] flex flex-col relative">
      <Navbar />
      <HeroCarousel />
      <FarmerSection />
      <Footer />
    </main>
  );
}

function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused,    setIsPaused]    = useState(false);

  const slides = [
    { id: 0, src: '/greenveg.jpg' },
    { id: 1, src: '/fruitsveg.jpg' },
    { id: 2, src: '/vegshelf.jpg' },
    { id: 3, src: '/colourproduct.png' },
    { id: 4, src: '/productmix.jpg' },
  ];

  const nextSlide = () => setActiveIndex(prev => (prev + 1) % slides.length);
  const prevSlide = () => setActiveIndex(prev => (prev === 0 ? slides.length - 1 : prev - 1));

  // Auto-advance every 5 seconds; restarts the timer each time the index changes
  useEffect(() => {
    if (!isPaused) {
      const interval = setInterval(nextSlide, 5000);
      return () => clearInterval(interval);
    }
  }, [activeIndex, isPaused]);

  return (
    <section
      className="relative w-full h-[760px] overflow-hidden group bg-[#4c8435]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Slide images — all stacked; only the active one is visible */}
      <div className="absolute inset-0 z-0">
        {slides.map((slide, index) => (
          <div key={slide.id} className={`absolute inset-0 transition-opacity duration-1000 ${index === activeIndex ? 'opacity-100' : 'opacity-0'}`}>
            <Image src={slide.src} alt={`Slide ${index}`} fill className="object-cover" priority={index === 0} />
          </div>
        ))}
      </div>

      {/* Prev/Next arrows — hidden at rest, appear on hover */}
      <button onClick={prevSlide} className="absolute left-8 top-[60%] -translate-y-1/2 z-20 transition-all opacity-0 group-hover:opacity-100 hover:scale-110 bg-white/40 hover:bg-white/60 p-2 rounded-full backdrop-blur-sm">
        <ChevronLeftIcon className="w-16 h-16 text-black" />
      </button>
      <button onClick={nextSlide} className="absolute right-8 top-[60%] -translate-y-1/2 z-20 transition-all opacity-0 group-hover:opacity-100 hover:scale-110 bg-white/40 hover:bg-white/60 p-2 rounded-full backdrop-blur-sm">
        <ChevronRightIcon className="w-16 h-16 text-black" />
      </button>

      {/* Navigation dots at the bottom of the carousel */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex space-x-4 z-20">
        {slides.map((_, index) => (
          <button key={index} onClick={() => setActiveIndex(index)}
            className={`w-4 h-4 rounded-full border-2 border-white transition-all duration-300 ${activeIndex === index ? 'bg-black scale-125 border-black' : 'bg-white/70 hover:bg-white'}`}
          />
        ))}
      </div>
    </section>
  );
}

function FarmerSection() {
  return (
    <section className="relative bg-[#4c8435] pt-20 pb-32 px-10">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-12 relative z-10">
        {/* Circular farmer photo — replace /farmer.png with the actual image */}
        <div className="relative w-64 h-64 md:w-96 md:h-96 shrink-0">
          <div className="absolute inset-0 rounded-full border-4 border-black overflow-hidden bg-[#d1e2a5] shadow-xl">
            <Image src="/farmer.png" alt="Farmer" fill className="object-cover scale-110" />
          </div>
        </div>
        {/* Replace this Lorem Ipsum with real GLH cooperative description */}
        <div className="text-center md:text-left">
          <p className="text-black text-xl md:text-2xl font-bold leading-relaxed max-w-2xl">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
          </p>
        </div>
      </div>
    </section>
  );
}

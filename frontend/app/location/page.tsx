"use client";
import React from "react";
import Image from "next/image";
import { Navbar, Footer } from "../components/NavbarFooter";
import { MapPinIcon, PhoneIcon, EnvelopeIcon, ClockIcon } from "@heroicons/react/24/solid";

export default function LocationPage() {
  return (
    <main className="min-h-screen bg-[#8aaa45] flex flex-col">
      <Navbar />

      {/* Spacer to clear the navbar's overflowing wave SVG */}
      <div className="h-1" />

      {/* Hero title strip */}
      <div className="bg-[#4c8435] px-8 py-6 flex items-center gap-4 border-b-4 border-black">
        <MapPinIcon className="w-10 h-10 text-[#e8530d] shrink-0" />
        <h1 className="text-5xl font-black text-black tracking-tight">Find Us</h1>
      </div>

      {/* Main content: map left, info right */}
      <div className="flex flex-col lg:flex-row gap-0">

        {/* ── Map ── */}
        <div className="relative lg:w-2/3 h-[420px] lg:h-[1100px] border-r-4 border-black overflow-hidden">
          {/* 
            Replace the src below with your own map screenshot or a real map embed.
            We're using an OpenStreetMap static tile centred on the fake postcode area.
          */}
          <Image
            src={`https://maps.geoapify.com/v1/staticmap?style=osm-bright&width=1200&height=800&center=lonlat:-1.5491,53.8008&zoom=14&marker=lonlat:-1.5491,53.8008;color:%23e8530d;size=large&apiKey=YOUR_KEY`}
            alt="Map showing Greenfield Local Hub location"
            fill
            className="object-cover"
            unoptimized
            /* Fallback: show a styled placeholder if image fails */
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />

          {/* Stylised fallback map background (always visible behind the image) */}
          <div className="absolute inset-0 -z-0 bg-[#d1e2a5] flex items-center justify-center">
            {/* Decorative road grid */}
            <svg viewBox="0 0 800 600" className="absolute inset-0 w-full h-full opacity-40" preserveAspectRatio="xMidYMid slice">
              {/* Grid roads */}
              {[80,160,240,320,400,480,560,640,720].map(x => (
                <line key={`v${x}`} x1={x} y1="0" x2={x} y2="600" stroke="#a5b467" strokeWidth="6"/>
              ))}
              {[60,120,180,240,300,360,420,480,540].map(y => (
                <line key={`h${y}`} x1="0" y1={y} x2="800" y2={y} stroke="#a5b467" strokeWidth="6"/>
              ))}
              {/* A few "main roads" */}
              <line x1="0" y1="200" x2="800" y2="220" stroke="#8aaa45" strokeWidth="14"/>
              <line x1="0" y1="400" x2="800" y2="380" stroke="#8aaa45" strokeWidth="14"/>
              <line x1="320" y1="0" x2="300" y2="600" stroke="#8aaa45" strokeWidth="14"/>
              <line x1="560" y1="0" x2="540" y2="600" stroke="#8aaa45" strokeWidth="14"/>
              {/* Park blobs */}
              <ellipse cx="160" cy="320" rx="70" ry="45" fill="#4c8435" opacity="0.5"/>
              <ellipse cx="640" cy="140" rx="55" ry="40" fill="#4c8435" opacity="0.5"/>
              <rect x="420" y="280" width="90" height="70" rx="10" fill="#4c8435" opacity="0.4"/>
            </svg>

            {/* Pin */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="bg-[#e8530d] border-4 border-black rounded-full w-20 h-20 flex items-center justify-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] animate-bounce">
                <MapPinIcon className="w-10 h-10 text-white"/>
              </div>
              <div className="mt-3 bg-white border-4 border-black rounded-2xl px-5 py-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <p className="font-black text-black text-lg">Greenfield Local Hub</p>
                <p className="font-bold text-gray-600 text-sm text-center">LS1 4AP · Leeds</p>
              </div>
            </div>
          </div>

          {/* Map label badge */}
          <div className="absolute top-4 left-4 z-20 bg-[#4c8435] border-4 border-black rounded-2xl px-4 py-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <p className="font-black text-white text-sm">📍 Leeds, West Yorkshire</p>
          </div>
        </div>

        {/* ── Info Panel ── */}
        <div className="lg:w-1/3 bg-[#4c8435] border-l-0 lg:border-l-4 border-black flex flex-col gap-0">

          {/* Address card */}
          <div className="bg-[#e8530d] border-b-4 border-black p-8">
            <h2 className="text-3xl font-black text-black mb-4 underline underline-offset-4">Our Address</h2>
            <div className="flex gap-3 items-start">
              <MapPinIcon className="w-7 h-7 text-black shrink-0 mt-1"/>
              <div>
                <p className="font-black text-black text-xl leading-snug">Greenfield Local Hub</p>
                <p className="font-bold text-black text-lg">14 Harvest Lane</p>
                <p className="font-bold text-black text-lg">Headingley</p>
                <p className="font-bold text-black text-lg">Leeds</p>
                <p className="font-black text-black text-2xl mt-2 tracking-widest">LS6 2AP</p>
                <p className="font-bold text-black text-lg">West Yorkshire, UK</p>
              </div>
            </div>
          </div>

          {/* Opening hours */}
          <div className="bg-[#f0c030] border-b-4 border-black p-8">
            <div className="flex items-center gap-3 mb-4">
              <ClockIcon className="w-7 h-7 text-black shrink-0"/>
              <h2 className="text-3xl font-black text-black underline underline-offset-4">Opening Hours</h2>
            </div>
            <div className="space-y-2">
              {[
                { day: "Monday – Friday", hours: "8:00 AM – 7:00 PM" },
                { day: "Saturday",        hours: "8:00 AM – 6:00 PM" },
                { day: "Sunday",          hours: "10:00 AM – 4:00 PM" },
              ].map(({ day, hours }) => (
                <div key={day} className="flex justify-between items-center border-b-2 border-black/20 pb-2 last:border-0 last:pb-0">
                  <span className="font-black text-black text-base">{day}</span>
                  <span className="font-bold text-black text-base bg-white/50 rounded-full px-3 py-0.5">{hours}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div className="bg-[#d1e2a5] border-b-4 border-black p-8">
            <h2 className="text-3xl font-black text-black mb-4 underline underline-offset-4">Contact Us</h2>
            <div className="space-y-4">
              <div className="flex gap-3 items-center">
                <PhoneIcon className="w-6 h-6 text-[#4c8435] shrink-0"/>
                <span className="font-black text-black text-lg">+44 113 496 0022</span>
              </div>
              <div className="flex gap-3 items-center">
                <EnvelopeIcon className="w-6 h-6 text-[#4c8435] shrink-0"/>
                <span className="font-black text-black text-lg">hello@greenfieldhub.co.uk</span>
              </div>
            </div>
          </div>

          {/* Get Directions button */}
          <div className="p-8 flex flex-col gap-4 flex-1 justify-end">
            <a
              href="https://maps.google.com/?q=LS6+2AP+Leeds"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-black text-white border-4 border-black rounded-full py-4 font-black text-xl text-center hover:bg-[#e8530d] hover:border-black transition-all shadow-[4px_4px_0px_0px_rgba(255,255,255,0.3)] active:scale-95"
            >
              📍 Get Directions
            </a>
            <a
              href="https://maps.google.com/?q=LS6+2AP+Leeds"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-white text-black border-4 border-black rounded-full py-4 font-black text-xl text-center hover:bg-[#d1e2a5] transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,0.3)] active:scale-95"
            >
              🗺 Open in Google Maps
            </a>
          </div>

        </div>
      </div>

      {/* Bottom transport strip */}
      <div className="bg-[#667538] border-t-4 border-black px-8 py-5 flex flex-wrap gap-6 items-center mb-32">
        <span className="font-black text-white text-lg">How to reach us:</span>
        {[
          { icon: "🚌", label: "Bus 6 & 28 — stop at Headingley Lane" },
          { icon: "🚆", label: "Leeds City Station — 15 min taxi" },
          { icon: "🚗", label: "Free parking on Harvest Lane" },
          { icon: "🚲", label: "Cycle rack at front entrance" },
        ].map(({ icon, label }) => (
          <div key={label} className="flex items-center gap-2 bg-white/10 border-2 border-white/30 rounded-full px-4 py-2">
            <span className="text-xl">{icon}</span>
            <span className="font-bold text-white text-sm">{label}</span>
          </div>
        ))}
      </div>

      <Footer />
    </main>
  );
}

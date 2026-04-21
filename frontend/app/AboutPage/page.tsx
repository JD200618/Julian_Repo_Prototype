"use client";
// app/AboutPage/page.tsx
// Non-technical: The About Us page — covers the GLH story, sustainability,
// producer methods, and the vision for the future.
// Technical: Static page — no API calls. Replace Lorem Ipsum with real content.

import React from 'react';
import { Navbar, Footer } from '../components/NavbarFooter';

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#d1e2a5] flex flex-col relative">
      <Navbar />
      <section className="max-w-7xl mx-auto px-10 py-24 text-black flex-grow relative z-10">
        <h1 className="text-6xl font-black text-center underline mb-20 tracking-tight">About & Sustainability</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-20 gap-y-16">
          <div className="space-y-12">
            <div>
              <h2 className="text-4xl font-black underline italic mb-4">Our story</h2>
              <p className="text-lg font-medium leading-snug">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Pretium tellus duis convallis tempus leo eu aenean. Iaculis massa nisl malesuada lacinia integer nunc posuere.</p>
            </div>
            <div>
              <h2 className="text-4xl font-black underline italic mb-4 leading-tight">Sustainability &<br />Environmental impacts</h2>
              <p className="text-lg font-medium leading-snug">Lorem ipsum dolor sit amet consectetur adipiscing elit. Placerat in id cursus mi pretium tellus duis. Urna tempor pulvinar vivamus fringilla lacus nec metus.</p>
            </div>
          </div>
          <div className="space-y-12">
            <div>
              <h2 className="text-4xl font-black underline italic mb-4">Producer Methods</h2>
              <p className="text-lg font-medium leading-snug">Lorem ipsum dolor sit amet consectetur adipiscing elit. Ex sapien vitae pellentesque sem placerat in id. Pretium tellus duis convallis tempus leo eu aenean.</p>
            </div>
            <div className="flex flex-col items-end text-right">
              <h2 className="text-4xl font-black underline italic mb-4">Social & Economic benefits</h2>
              <p className="text-lg font-medium leading-snug mb-8">Lorem ipsum dolor sit amet consectetur adipiscing elit. Sapien vitae pellentesque sem placerat in id cursus.</p>
              <div className="mt-4">
                <h3 className="text-2xl font-black underline italic mb-2">How to contact us</h3>
                <p className="text-2xl font-black uppercase">Email: Lorem Ipsum</p>
                <p className="text-2xl font-black uppercase">Phone: Lorem Ipsum</p>
                <p className="text-2xl font-black uppercase">Location: Lorem Ipsum</p>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-40">
          <h1 className="text-6xl font-black text-center underline mb-20 tracking-tight">Our Vision & Future</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-20 gap-y-16">
            <div className="space-y-12">
              <div>
                <h2 className="text-4xl font-black underline italic mb-4">Expanding Horizons</h2>
                <p className="text-lg font-medium leading-snug">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
              </div>
              <div>
                <h2 className="text-4xl font-black underline italic mb-4">Community Growth</h2>
                <p className="text-lg font-medium leading-snug">Mauris sem velit, porta nec faucibus quis, varius vel nibh. Donec et nisl sit amet justo finibus pretium.</p>
              </div>
            </div>
            <div>
              <h2 className="text-4xl font-black underline italic mb-4">Digital Innovation</h2>
              <p className="text-lg font-medium leading-snug">Proin feugiat, augue non elementum posuere, metus purus iaculis lectus, et tristique ligula justo vitae magna.</p>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}

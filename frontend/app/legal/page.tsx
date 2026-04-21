"use client";
// app/legal/page.tsx
// Non-technical: Legal commitments — food safety, privacy, ethical sourcing, accessibility.
// Technical: Static page — no API calls. Linked from Footer on every page.

import React from 'react';
import { Navbar, Footer } from '../components/NavbarFooter';

export default function LegalPage() {
  const sections = [
    { title: 'Introduction: Our Commitment to You', text: 'Greenfield Local Hub (GLH) is committed to transparency and the highest standards of food safety and customer care. We ensure our platform remains a safe, fair, and accessible marketplace.' },
    { title: 'How We Guarantee Food Quality', text: 'We comply with the Food Safety Act 1990 and FIC Guidelines. Every product is tracked from the producer to your door to ensure full product traceability.' },
    { title: 'Your Privacy & The Loyalty Scheme', text: 'Under the Data Protection Act 2018, we keep your account and order history encrypted. We only use your data to manage your orders and provide discounts.' },
    { title: 'Our Commitment to Ethical Sourcing', text: 'GLH is a cooperative that values people as much as produce. We strictly adhere to the Modern Slavery Act 2015 to ensure fair treatment and safe working conditions.' },
    { title: 'Transparent Pricing & Your Rights', text: 'All items are sold with transparent pricing according to the Weights and Measures Act 1985. You have a right to cancel orders for non-perishable goods.' },
    { title: 'The Producer Dashboard & Stock', text: 'Local producers using our dashboard are responsible for maintaining accurate stock levels. Data must be accurate to maintain the hub\'s safety standards.' },
    { title: 'How We Secure Your Digital Experience', text: 'Our platform is built following the Cyber Essentials scheme. Payments are handled via PCI DSS compliant systems so your card details are never stored by us.' },
    { title: 'A Platform for Everyone', text: 'Our digital solution follows WCAG 2.1 standards. We provide large links and buttons for easier navigation and ensure all images have alternative text.' },
    { title: 'Intellectual Property', text: 'All software code and digital designs are property of the Greenfield Local Hub. Unauthorized reproduction is strictly prohibited under the Copyright Act 1988.' },
    { title: 'How We Handle Problems', text: 'If a dispute arises, we prefer to resolve it through local mediation. Our liability is limited to the value of the goods purchased under the Consumer Rights Act 2015.' },
  ];

  return (
    <main className="min-h-screen bg-[#d1e2a5] flex flex-col relative">
      <Navbar />
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-20 text-black flex-grow relative z-10">
        <h1 className="text-6xl md:text-7xl font-black text-center underline mb-20 tracking-tight">Legal & Regulatory</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-20 max-w-6xl mx-auto">
          {sections.map(({ title, text }) => (
            <div key={title} className="space-y-4">
              <h2 className="text-3xl font-black">{title}</h2>
              <p className="font-medium leading-tight text-lg">{text}</p>
            </div>
          ))}
          <div className="space-y-4 italic text-gray-800 md:col-span-2 text-center pt-10">
            <h2 className="text-2xl font-black underline">Accessibility Feedback</h2>
            <p className="font-medium leading-tight">If you encounter any barriers, please contact our technical support team immediately at help@greenfieldlocalhub.co.uk.</p>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}

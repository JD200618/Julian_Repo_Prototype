"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Navbar, Footer } from '../components/NavbarFooter';

export default function ForgotPasswordPage() {
  const [emailSent, setEmailSent] = useState(false);
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost/api/reset_password.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (data.success) { setEmailSent(true); setStatusMessage(data.success); }
      else setStatusMessage(data.error || "An error occurred.");
    } catch (error) {
      setStatusMessage("Could not connect to the server.");
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-white overflow-hidden">
      <Navbar />

      <section className="flex-grow flex flex-col lg:flex-row w-full relative -mt-6 z-0">
        <div className="lg:w-1/2 bg-[#667538] flex flex-col justify-center items-center p-12 md:p-24 text-white rounded-r-[180px] lg:rounded-r-[220px] shadow-2xl z-20 lg:-mr-[170px] relative">
          <h1 className="text-5xl font-black mb-10 tracking-tight text-black text-center">
            {emailSent ? "Check Your Email" : "Forgot Password?"}
          </h1>

          <div className="bg-[#ff5e3a] border-4 border-black p-10 rounded-[60px] w-full max-w-lg shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] mb-10">
            {!emailSent ? (
              <form onSubmit={handleSubmit} className="space-y-8">
                <p className="text-black font-bold text-xl leading-tight">Enter the email address associated with your account and we'll send you a link to reset your password.</p>
                <div className="flex flex-col gap-2">
                  <label htmlFor="email" className="text-2xl font-black text-black">Email Address:</label>
                  <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your Email" className="bg-white/20 border-b-4 border-black outline-none py-2 text-2xl font-black text-black placeholder-black/50 w-full" />
                </div>
                {statusMessage && <p className="text-black font-bold">{statusMessage}</p>}
                <button type="submit" className="w-full bg-[#5da9e9] text-black border-4 border-black py-4 rounded-full font-black text-2xl hover:bg-white transition-all active:scale-95 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">Send Reset Link</button>
              </form>
            ) : (
              <div className="text-center space-y-6">
                <p className="text-black font-black text-2xl leading-snug">{statusMessage || "Success! If that email is in our system, a reset link is on its way."}</p>
                <div className="text-6xl animate-bounce">📧</div>
              </div>
            )}
          </div>

          <Link href="/AuthPage" className="inline-block bg-[#ff5e3a] text-black border-4 border-black px-12 py-3 rounded-full font-black text-xl hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">Back to Login</Link>
        </div>

        <div className="hidden lg:block lg:flex-1 relative z-10 min-h-[600px]">
          <Image src="/farmer.png" alt="background" fill className="object-cover object-center" priority unoptimized />
        </div>
        <div className="lg:hidden h-64 relative w-full z-10">
          <Image src="/farmer.png" fill className="object-cover" alt="mobile-bg" unoptimized />
        </div>
      </section>

      <Footer />
    </main>
  );
}

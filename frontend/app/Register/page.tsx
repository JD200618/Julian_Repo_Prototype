"use client";
// app/Register/page.tsx
// Non-technical: New customer sign-up form. Fill in your details, click Register.
// Technical: POSTs to /api/register.php. Client-side password match check before
// any network request. bcrypt hashing is handled server-side by register.php.

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Navbar, Footer } from '../components/NavbarFooter';

export default function Register() {
  const [formData, setFormData] = useState({ name: '', surname: '', username: '', password: '', repeatPassword: '', email: '' });
  const [status,   setStatus]   = useState({ message: '', isError: false });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ message: '', isError: false });

    // Client-side check: passwords must match before sending to server.
    if (formData.password !== formData.repeatPassword) {
      setStatus({ message: '❌ Passwords do not match!', isError: true });
      return;
    }

    try {
      const res = await fetch('http://localhost/api/register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          surname: formData.surname,
          username: formData.username,
          password: formData.password,
          email: formData.email,
        }),
      });
      const result = await res.json();

      if (result.success) {
        setStatus({ message: '✅ Account Created Successfully!', isError: false });
        setFormData({ name: '', surname: '', username: '', password: '', repeatPassword: '', email: '' });
        return;
      }

      // Duplicate-account errors should read like a normal human message,
      // not like a server/XAMPP failure.
      const rawError = String(result.error || '').toLowerCase();
      if (rawError.includes('already') || rawError.includes('taken') || rawError.includes('duplicate')) {
        setStatus({ message: '❌ Account already exists.', isError: true });
      } else {
        setStatus({ message: `❌ ${result.error || 'Could not create account.'}`, isError: true });
      }
    } catch {
      setStatus({ message: '❌ Could not connect to the server. Check XAMPP/Apache.', isError: true });
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-white overflow-hidden">
      <Navbar />
      <section className="flex-grow flex flex-col lg:flex-row w-full relative -mt-6 z-0">
        <div className="lg:w-1/2 bg-[#667538] flex flex-col justify-center items-center p-12 md:p-24 text-white rounded-r-[180px] lg:rounded-r-[220px] shadow-2xl z-20 lg:-mr-[170px] relative">
          <h1 className="text-5xl font-black mb-10 tracking-tight text-black">Register Account</h1>
          {status.message && (
            <div className={`mb-6 p-4 border-4 border-black font-black text-black rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${status.isError ? 'bg-red-400' : 'bg-green-400'}`}>
              {status.message}
            </div>
          )}
          <form onSubmit={handleRegister} className="bg-[#ff5e3a] border-4 border-black p-8 rounded-[60px] w-full max-w-lg shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] mb-10">
            <div className="space-y-3 mb-8">
              <InputField label="Name:"     name="name"           type="text"     placeholder="Enter your Name"   value={formData.name}           onChange={handleChange} />
              <InputField label="Surname:"  name="surname"        type="text"     placeholder="Enter Your Surname" value={formData.surname}        onChange={handleChange} />
              <InputField label="Username:" name="username"       type="text"     placeholder="Enter Username"    value={formData.username}        onChange={handleChange} />
              <InputField label="Password:" name="password"       type="password" placeholder="Enter Password"    value={formData.password}        onChange={handleChange} />
              <InputField label="Repeat:"   name="repeatPassword" type="password" placeholder="Repeat Password"   value={formData.repeatPassword}  onChange={handleChange} />
              <InputField label="Email:"    name="email"          type="email"    placeholder="Enter Email"       value={formData.email}           onChange={handleChange} />
            </div>
            <button type="submit" className="w-full bg-[#5da9e9] text-black border-4 border-black py-3 rounded-full font-black text-3xl hover:bg-white transition-all active:scale-95 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">Register</button>
          </form>
          <div className="text-center">
            <h3 className="text-2xl font-black text-black mb-2">Already have an Account?</h3>
            <Link href="/AuthPage" className="inline-block bg-[#ff5e3a] text-black border-4 border-black px-12 py-2 rounded-full font-black text-lg hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">Login</Link>
          </div>
        </div>
        <div className="hidden lg:block lg:flex-1 relative z-10 min-h-[600px]">
          <Image src="/farmer.png" alt="background" fill className="object-cover object-center" priority unoptimized />
        </div>
        <div className="lg:hidden h-96 relative w-full z-10">
          <Image src="/farmer.png" fill className="object-cover" alt="mobile-bg" unoptimized />
        </div>
      </section>
      <Footer />
    </main>
  );
}

function InputField({ label, name, type, placeholder, value, onChange }: any) {
  return (
    <div className="flex items-center gap-2">
      <label className="text-xl font-black text-black whitespace-nowrap">{label}</label>
      <input name={name} type={type} required placeholder={placeholder} value={value} onChange={onChange} className="bg-transparent border-none outline-none text-xl font-black text-black placeholder-black/60 w-full" />
    </div>
  );
}

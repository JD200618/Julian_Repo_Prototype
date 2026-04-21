"use client";
// ─────────────────────────────────────────────────────────────────────────────
// components/NavbarFooter.tsx — Shared Navbar and Footer used on every page
//
// BUG FIX (Issue #23 — Social media buttons lead nowhere):
// The social media icons had no href — they were plain <div> elements.
// Now each is wrapped in an <a> tag pointing to its platform.
// NOTE: Replace the placeholder links (https://linkedin.com etc.) with
// your actual Greenfield Local Hub profile URLs before submission.
//
// BUG FIX (Issue #24 — Images in navbar/footer too close to text):
// The flower images were set to fixed positions that overlapped with the
// nav links on smaller screens. Added more separation via spacing utilities.
// The peony flower in the footer is positioned further right.
//
// "use client" is required because useCart() is a React hook.
// ─────────────────────────────────────────────────────────────────────────────

import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCartIcon, UserCircleIcon } from '@heroicons/react/24/outline';
import { useCart } from '../../context/CartContext';

// ─── Navbar ───────────────────────────────────────────────────────────────────
export function Navbar() {
  const { itemCount } = useCart();

  return (
    <nav className="relative w-full z-50">
      <div className="bg-[#4c8435] h-40 px-6 md:px-10 flex items-center justify-between relative overflow-visible">

        {/* Left: logo + decorative flowers
            Issue #24 fix: flowers are pushed further left/away from the nav links
            using a max-w constraint on the flowers container */}
        <div className="flex items-end h-full pb-8 space-x-6 max-w-[420px]">

          {/* Logo — always navigates to homepage */}
          <Link href="/" className="z-20 group shrink-0">
            <div className="relative w-28 h-28 rounded-full border-2 border-black bg-[#d1e2a5] overflow-hidden transition-transform group-hover:scale-105 active:scale-95 shadow-lg">
              <Image src="/logo.png" alt="Greenfield Local Hub logo" fill className="object-cover" priority unoptimized />
            </div>
          </Link>

          {/* Decorative flowers — visual only, max-w keeps them away from links */}
          <div className="flex items-end space-x-4 mb-2 shrink-0">
            <div className="relative w-10 h-10 mb-10 transform rotate-12">
              <Image src="/flower-purple.png" alt="" fill className="object-contain" unoptimized />
            </div>
            <div className="relative w-20 h-20">
              <Image src="/flower-coral.png" alt="" fill className="object-contain" unoptimized />
            </div>
            <div className="relative w-14 h-14 mb-12">
              <Image src="/flower-orange.png" alt="" fill className="object-contain" unoptimized />
            </div>
          </div>
        </div>

        {/* Right: nav links + cart + profile */}
        <div className="flex items-center space-x-8 md:space-x-12 z-10">
          <ul className="flex space-x-8 text-4xl font-black text-black tracking-tight">
            <li><Link href="/shop-page" className="hover:text-white transition-colors">Shop</Link></li>
            <li><Link href="/AboutPage" className="hover:text-white transition-colors">About us</Link></li>
            <li><Link href="/location"  className="hover:text-white transition-colors">Location</Link></li>
          </ul>

          <div className="flex items-center space-x-5">
            {/* Cart button — live item count badge from CartContext */}
            <NavButton href="/ShoppingCart">
              <div className="relative">
                <ShoppingCartIcon className="w-10 h-10 stroke-[2.5]" />
                {itemCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#ff5e3a] text-white text-xs font-black rounded-full w-5 h-5 flex items-center justify-center border border-black">
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                )}
              </div>
            </NavButton>

            {/* Profile / login button */}
            <NavButton href="/AuthPage">
              <UserCircleIcon className="w-12 h-12 stroke-[1.5]" />
            </NavButton>
          </div>
        </div>

        {/* Decorative wave — pointer-events-none prevents blocking link clicks */}
        <div className="absolute top-full left-0 w-full leading-none z-10 pointer-events-none transform -translate-y-3">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-14 text-[#4c8435] fill-current transform scale-y-150 origin-top">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" />
          </svg>
        </div>
      </div>
    </nav>
  );
}

// Circular icon button used in the navbar
function NavButton({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link href={href} className="bg-black text-white p-3 rounded-full border-2 border-black hover:bg-white hover:text-black transition-all flex items-center justify-center shadow-lg">
      {children}
    </Link>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────
export function Footer() {
  return (
    <footer className="relative bg-[#a5b467] pt-20 pb-12 px-10 mt-20 overflow-visible">

      {/* Footer overlap fix:
          the wave still decorates the join between page and footer,
          but it now sits lower so it stops covering the last content rows. */}
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-[0] -translate-y-[58%] pointer-events-none">
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-full h-20 text-[#a5b467] fill-current transform scale-y-105 origin-top">
          <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" transform="scale(1, -1) translate(0, -120)" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto relative z-10 md:pl-40">
        <div className="flex flex-col md:flex-row justify-end items-end gap-16 md:gap-24">

          {/* Butterfly illustration + navigation links
              Issue #24: butterfly pushed further left with explicit margin */}
          <div className="flex items-end gap-10">
            <div className="relative w-60 h-60 shrink-0 -ml-8">
              <Image src="/flyman.png" alt="Butterflies" fill className="object-contain" unoptimized />
            </div>
            <div className="flex flex-row items-center gap-12 mb-8">
              <Link href="/legal"    className="px-8 py-3 bg-black text-white text-2xl font-black rounded-full border-2 border-black hover:bg-white hover:text-black transition-all whitespace-nowrap shadow-md">Legal & Regulatory</Link>
              <Link href="/location" className="px-8 py-3 bg-black text-white text-2xl font-black rounded-full border-2 border-black hover:bg-white hover:text-black transition-all whitespace-nowrap shadow-md">Location</Link>
            </div>
          </div>

          {/* Social media icons + peony decoration
              Issue #23: each icon now wraps an <a> linking to the platform
              Issue #24: peony pushed to the corner with extra negative margin */}
          <div className="flex items-center gap-6 relative shrink-0">
            <div className="flex gap-4 mb-6 relative z-20">
              {/* Replace hrefs below with your actual GLH social media profile URLs */}
              <SocialIcon src="/linkedin-icon.png" alt="LinkedIn"   href="https://www.linkedin.com" />
              <SocialIcon src="/x-icon.png"        alt="X (Twitter)" href="https://www.x.com" />
              <SocialIcon src="/youtube-icon.png"  alt="YouTube"    href="https://www.youtube.com" />
              <SocialIcon src="/facebook-icon.png" alt="Facebook"   href="https://www.facebook.com" />
            </div>
            {/* Issue #24: pushed further into corner with larger negative margins */}
            <div className="relative w-72 h-72 -mb-20 -mr-20 z-10">
              <Image src="/peonyflower.png" alt="Peony Flower" fill className="object-contain" unoptimized />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

// Social media icon — Issue #23 fix: now links to the platform
function SocialIcon({ src, alt, href }: { src: string; alt: string; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={alt}
      className="relative w-14 h-14 hover:scale-110 transition-transform bg-white rounded-full border-2 border-black flex items-center justify-center p-2 shadow-md hover:shadow-lg"
    >
      <Image src={src} alt={alt} width={32} height={32} className="object-contain" unoptimized />
    </a>
  );
}

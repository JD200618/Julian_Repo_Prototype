"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShoppingCartIcon, UserCircleIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext'; // Ensure this matches your folder structure

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();

  // 1. State for form inputs
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });

  // 2. State for feedback messages
  const [status, setStatus] = useState({ message: '', isError: false });

  // 3. State for Role-based Popups
  const [showPopup, setShowPopup] = useState(false);
  const [userRole, setUserRole] = useState(''); 
  const [tempUserData, setTempUserData] = useState<any>(null);

  // 4. State for Producer Request
  const [bizInfo, setBizInfo] = useState('');

  // 5. Handle input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  // 6. Submit to XAMPP backend
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ message: '', isError: false });

    try {
      const response = await fetch("http://localhost/api/login.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        setUserRole(result.user.role); 
        setTempUserData(result.user);
        setShowPopup(true);
      } else {
        setStatus({ message: `❌ ${result.error}`, isError: true });
      }
    } catch (err) {
      setStatus({ message: '❌ Connection failed. Check XAMPP/Apache.', isError: true });
    }
  };

  // 7. Handle Producer Access Request (UPDATED)
  const handleRequestAccess = async () => {
    if (!bizInfo) return alert("Please enter your business info!");
    
    try {
      const res = await fetch("http://localhost/api/producer_request.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          user_id: tempUserData.id, // FIX: Send the ID, not the username
          business_info: bizInfo 
        }),
      });
      
      const result = await res.json();
      
      if (result.success) {
        alert("Request Sent! Your status is now 'pending'.");
        setUserRole('pending'); // Updates the popup view immediately
      } else {
        // FIX: Show the actual error from PHP so you don't have to guess
        alert("Server Error: " + result.error); 
      }
    } catch (err) {
      console.error("Fetch error details:", err);
      alert("Error sending request. Check the console (F12) for details.");
    }
  };

  // 8. Finalize Login and Redirect
  const finalizeLogin = (path: string) => {
    if (tempUserData) {
      login(tempUserData); 
      router.push(path);
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-white overflow-hidden relative">
      <Navbar />

      <section className="flex-grow flex flex-col lg:flex-row w-full relative -mt-6 z-0">
        
        {/* LEFT HALF – Account Login Panel */}
        <div className="lg:w-1/2 bg-[#667538] flex flex-col justify-center items-center p-12 md:p-24 text-white rounded-r-[180px] lg:rounded-r-[220px] shadow-2xl z-20 lg:-mr-[170px] relative">
          
          <h1 className="text-5xl font-black mb-10 tracking-tight text-black">Account Login</h1>

          {status.message && (
            <div className={`mb-6 p-4 border-4 border-black font-black text-black rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${status.isError ? 'bg-red-400' : 'bg-green-400'}`}>
              {status.message}
            </div>
          )}

          <form onSubmit={handleLogin} className="bg-[#ff5e3a] border-4 border-black p-10 rounded-[60px] w-full max-w-lg shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] mb-10">
            <div className="space-y-4 mb-10">
              <div className="flex items-center gap-2">
                <label htmlFor="username" className="text-2xl font-black text-black whitespace-nowrap">Username:</label>
                <input 
                  id="username"
                  type="text" 
                  required
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Enter Username"
                  className="bg-transparent border-none outline-none text-2xl font-black text-black placeholder-black/70 w-full"
                />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="password" className="text-2xl font-black text-black whitespace-nowrap">Password:</label>
                <input 
                  id="password"
                  type="password" 
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter Password"
                  className="bg-transparent border-none outline-none text-2xl font-black text-black placeholder-black/70 w-full"
                />
              </div>
            </div>
            
            <button type="submit" className="w-full bg-[#5da9e9] text-black border-4 border-black py-3 rounded-full font-black text-3xl hover:bg-white transition-all active:scale-95 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              Login
            </button>
          </form>

          <div className="flex flex-col items-center space-y-6 w-full">
            <div className="text-center">
              <h3 className="text-2xl font-black text-black mb-2">Don't have an Account?</h3>
              <Link href="/Register" className="inline-block bg-[#ff5e3a] text-black border-4 border-black px-12 py-2 rounded-full font-black text-lg hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                Register Here
              </Link>
            </div>

            <div className="text-center">
              <h3 className="text-2xl font-black text-black mb-2">Forgot Your Password?</h3>
              <Link href="/ForgotPassword" className="inline-block bg-[#ff5e3a] text-black border-4 border-black px-12 py-2 rounded-full font-black text-lg hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                Reset password
              </Link>
            </div>
          </div>
        </div>

        {/* RIGHT HALF – Background Image */}
        <div className="hidden lg:block lg:flex-1 relative z-10 min-h-[600px]">
          <Image src="/farmer.png" alt="background" fill className="object-cover object-center" priority unoptimized={true} />
        </div>
      </section>

      {/* --- DASHBOARD POPUPS --- */}
      {showPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-black">
          <div className="bg-white border-8 border-black p-10 rounded-[60px] shadow-[15px_15px_0px_0px_rgba(0,0,0,1)] max-w-lg w-full text-center animate-in fade-in zoom-in duration-300">
            
            {/* CASE 1: PRODUCER (Role Switcher) */}
            {userRole === 'producer' ? (
              <>
                <h2 className="text-4xl font-black text-[#667538] mb-4">Welcome Back!</h2>
                <p className="text-xl font-bold mb-8">Which account would you like to access today?</p>
                <div className="flex flex-col gap-4">
                  <button onClick={() => finalizeLogin('/ProducerDashboard')} className="w-full bg-[#5da9e9] border-4 border-black py-3 rounded-full font-black text-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-white transition-all">
                    Producer Dashboard
                  </button>
                  <button onClick={() => finalizeLogin('/CustomerDashboard')} className="w-full bg-[#ffae42] border-4 border-black py-3 rounded-full font-black text-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-white transition-all">
                    Customer Shop
                  </button>
                </div>
              </>
            ) : userRole === 'pending' ? (
              /* CASE 2: PENDING APPROVAL */
              <>
                <h2 className="text-4xl font-black text-[#5da9e9] mb-4">Under Review</h2>
                <p className="text-xl font-bold mb-8">Your producer application is pending. You can shop as a customer for now.</p>
                <button onClick={() => finalizeLogin('/CustomerDashboard')} className="w-full bg-[#4c8435] text-white border-4 border-black py-3 rounded-full font-black text-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-white hover:text-black transition-all">
                  Go to Customer Dashboard
                </button>
              </>
            ) : (
              /* CASE 3: STANDARD CUSTOMER (Request Form) */
              <>
                <h2 className="text-4xl font-black text-[#ff5e3a] mb-4">Customer Home</h2>
                <button onClick={() => finalizeLogin('/CustomerDashboard')} className="w-full bg-[#4c8435] text-white border-4 border-black py-3 rounded-full font-black text-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-white hover:text-black transition-all mb-8">
                  Go to Customer Dashboard
                </button>
                
                <div className="border-t-4 border-black pt-6">
                  <p className="font-black text-lg mb-2">Want to sell your own products?</p>
                  <textarea 
                    placeholder="Enter your Farm/Business name..."
                    className="w-full border-4 border-black rounded-2xl p-3 mb-4 font-bold outline-none"
                    onChange={(e) => setBizInfo(e.target.value)}
                  />
                  <button onClick={handleRequestAccess} className="bg-[#ffae42] border-4 border-black px-6 py-2 rounded-full font-black hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    Request Producer Access
                  </button>
                   
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}

// --- SUB-COMPONENTS ---

function Navbar() {
  const { user, logout } = useAuth();
  return (
    <nav className="relative w-full z-50">
      <div className="bg-[#4c8435] h-40 px-6 md:px-10 flex items-center justify-between relative overflow-visible">
        <div className="flex items-end h-full pb-8 space-x-6">
          <Link href="/" className="z-20 group">
            <div className="relative w-28 h-28 rounded-full border-2 border-black bg-[#d1e2a5] overflow-hidden shrink-0 transition-transform group-hover:scale-105 active:scale-95 shadow-lg">
              <Image src="/logo.png" alt="Logo" fill className="object-cover" priority unoptimized={true} />
            </div>
          </Link>
          <div className="flex items-end space-x-4 mb-2">
            <div className="relative w-12 h-12 mb-12 transform rotate-12"><Image src="/flower-purple.png" alt="P" fill className="object-contain" unoptimized={true} /></div>
            <div className="relative w-24 h-24"><Image src="/flower-coral.png" alt="C" fill className="object-contain" unoptimized={true} /></div>
            <div className="relative w-16 h-16 mb-14"><Image src="/flower-orange.png" alt="O" fill className="object-contain" unoptimized={true} /></div>
          </div>
        </div>
        <div className="flex items-center space-x-8 md:space-x-12 z-10">
          <ul className="flex space-x-8 text-4xl font-black text-black tracking-tight">
            <li><Link href="/shop-page" className="hover:text-white transition-colors">Shop</Link></li>
            <li><Link href="/location" className="hover:text-white transition-colors">Location</Link></li>
            <li><Link href="/AboutPage" className="hover:text-white transition-colors">About us</Link></li>
          </ul>
          <div className="flex items-center space-x-5">
            <NavButton href="/ShoppingCart"><ShoppingCartIcon className="w-10 h-10 stroke-[2.5]" /></NavButton>
            {user ? (
               <button onClick={logout} className="bg-red-500 text-white p-3 rounded-full border-2 border-black hover:bg-white hover:text-black transition-all shadow-lg">
                  <ArrowRightOnRectangleIcon className="w-8 h-8 stroke-[2.5]" />
               </button>
            ) : (
               <NavButton href="/Login"><UserCircleIcon className="w-12 h-12 stroke-[1.5]" /></NavButton>
            )}
          </div>
        </div>
        <div className="absolute top-full left-0 w-full leading-none z-10 pointer-events-none transform -translate-y-3">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-14 text-[#4c8435] fill-current transform scale-y-150 origin-top">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" />
          </svg>
        </div>
      </div>
    </nav>
  );
}

function NavButton({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link href={href} className="bg-black text-white p-3 rounded-full border-2 border-black hover:bg-white hover:text-black transition-all flex items-center justify-center shadow-lg">
      {children}
    </Link>
  );
}
// --- Wavy Footer contians social media links, buttons/links to product detial and legal & regulatory page(also contains images) ---
// --- Wavy Footer contians social media links, buttons/links to product detial legal & regulatory page ---
function Footer() {
  return (
    <footer className="relative bg-[#a5b467] pt-24 pb-12 px-10 mt-auto overflow-visible">
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-[0] -translate-y-[60%] pointer-events-none">
        <svg 
          viewBox="0 0 1200 120" 
          preserveAspectRatio="none" 
          className="relative block w-full h-24 text-[#a5b467] fill-current transform scale-y-105 origin-top"
        >
          <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" transform="scale(1, -1) translate(0, -120)"></path>
        </svg>
      </div>

      <div className="max-w-7xl mx-auto relative z-10 md:pl-40">
        <div className="flex flex-col md:flex-row justify-end items-end gap-16 md:gap-24">
          <div className="flex items-end gap-14">
            <div className="relative w-60 h-60 shrink-0">
               <Image src="/flyman.png" alt="Butterflies" fill className="object-contain" />
            </div>
            <div className="flex flex-row items-center gap-12 mb-8">
              <Link href="/legal" className="px-8 py-3 bg-black text-white text-2xl font-black rounded-full border-2 border-black hover:bg-white hover:text-black transition-all whitespace-nowrap shadow-md">Legal & Regulatory</Link> 
              <Link href="/shop-page" className="px-8 py-3 bg-black text-white text-2xl font-black rounded-full border-2 border-black hover:bg-white hover:text-black transition-all whitespace-nowrap shadow-md">Product Detail Pages</Link> 
            </div>
          </div>
          
          <div className="flex items-center gap-6 relative shrink-0">
             <div className="flex gap-4 mb-6 relative z-20">
                <SocialIcon src="/linkedin-icon.png" />
                <SocialIcon src="/x-icon.png" />
                <SocialIcon src="/youtube-icon.png" />
                <SocialIcon src="/facebook-icon.png" />
             </div>
             <div className="relative w-72 h-72 -mb-16 -mr-24 z-10">
                <Image src="/peonyflower.png" alt="Peony Flower" fill className="object-contain" />
             </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
//
function SocialIcon({ src }: { src: string }) {
  return (
    <div className="relative w-14 h-14 cursor-pointer hover:scale-110 transition-transform bg-white rounded-full border-2 border-black flex items-center justify-center p-2">
      <Image src={src} alt="Social" width={32} height={32} className="object-contain" />
    </div>
  );
}
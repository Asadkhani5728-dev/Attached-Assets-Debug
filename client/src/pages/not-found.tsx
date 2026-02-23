import { Link } from "wouter";
import { Wrench } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F6F7C4] flex items-center justify-center px-4" style={{ fontFamily: "Outfit, sans-serif" }}>
      <div className="text-center">
        <div className="w-20 h-20 bg-[#FF6A00] border-2 border-[#111827] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-[0_4px_0_#111827]">
          <Wrench className="w-10 h-10 text-white" />
        </div>
        <h1 className="font-display font-black text-6xl text-[#111827] mb-3">404</h1>
        <h2 className="font-display font-black text-2xl text-[#111827] mb-2">Page not found</h2>
        <p className="text-[#6B7280] mb-8 max-w-sm">The page you're looking for doesn't exist or has been moved.</p>
        <Link href="/">
          <button className="px-6 py-3 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-[0_4px_0_#111827] hover:shadow-[0_2px_0_#111827] hover:translate-y-[2px] transition-all">
            Back to home
          </button>
        </Link>
      </div>
    </div>
  );
}

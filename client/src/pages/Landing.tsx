import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Navigation } from "@/components/Navigation";
import { AuthModal } from "@/components/AuthModal";
import { useLanguage } from "@/lib/language";
import {
  Search, Star, ArrowRight, Shield, Clock, Headphones,
  ClipboardList, CalendarCheck, CheckCircle, DollarSign, Calendar,
  Wrench, Zap, Droplets, Truck, Package, Tv, ChevronDown, ChevronUp,
  MapPin, Users, Award
} from "lucide-react";

const categories = [
  { id: "cleaning", label: "Cleaning", icon: "🧹", color: "#EAF7FF", count: "200+ pros" },
  { id: "electrical", label: "Electrical", icon: "⚡", color: "#FFF7ED", count: "85+ pros" },
  { id: "plumbing", label: "Plumbing", icon: "🔧", color: "#F0FDF4", count: "120+ pros" },
  { id: "moving", label: "Moving", icon: "📦", color: "#FDF4FF", count: "60+ pros" },
  { id: "assembly", label: "Assembly", icon: "🪑", color: "#FFFBEB", count: "90+ pros" },
  { id: "tv-mounting", label: "TV Mounting", icon: "📺", color: "#EFF6FF", count: "45+ pros" },
];

const popularServices = [
  { image: "/service_cleaning.jpg", title: "Deep cleaning", price: "From PKR 3,000", category: "cleaning" },
  { image: "/service_furniture.jpg", title: "Furniture assembly", price: "From PKR 2,000", category: "assembly" },
  { image: "/service_tv.jpg", title: "TV mounting", price: "From PKR 2,500", category: "tv-mounting" },
  { image: "/service_plumbing.jpg", title: "Plumbing repair", price: "From PKR 1,500/hr", category: "plumbing" },
  { image: "/service_moving.jpg", title: "Help moving", price: "From PKR 2,000/hr", category: "moving" },
  { image: "/service_electrical.jpg", title: "Electrical work", price: "From PKR 1,500/hr", category: "electrical" },
];

const reviews = [
  { name: "Ayesha R.", location: "Karachi", rating: 5, service: "Deep Cleaning", text: "Absolutely incredible service. The cleaner was punctual, professional, and left my home spotless. I've been using SkillServ for 6 months now and couldn't be happier." },
  { name: "Usman A.", location: "Lahore", rating: 5, service: "TV Mounting", text: "He mounted my 65-inch TV perfectly and hid all the cables. The whole job took less than 2 hours. Will definitely book again for my next project." },
  { name: "Sana K.", location: "Islamabad", rating: 5, service: "Plumbing Repair", text: "Had a leak emergency at 8pm and the plumber showed up within an hour. Fixed everything efficiently. Real lifesaver!" },
  { name: "Bilal M.", location: "Peshawar", rating: 5, service: "Moving Help", text: "Their team moved our entire 3-bedroom house in one day. Not a single scratch on anything. Way better experience than other moving services." },
];

const steps = [
  { icon: ClipboardList, number: "01", title: "Choose a service", description: "Pick from cleaning, repairs, moving, and more. Compare providers and read verified reviews." },
  { icon: CalendarCheck, number: "02", title: "Book instantly", description: "Select your preferred time slot and confirm your booking in seconds. No phone calls needed." },
  { icon: CheckCircle, number: "03", title: "Get it done", description: "Your verified pro arrives on time and completes the job to your satisfaction. Guaranteed." },
];

const guarantees = [
  { icon: Shield, title: "Verified pros", description: "Every service provider undergoes thorough background checks and identity verification before joining." },
  { icon: Clock, title: "On-time guarantee", description: "If your pro doesn't arrive on time, we'll make it right—no questions asked." },
  { icon: Headphones, title: "7-day support", description: "Our customer support team is available every day of the week to help you with anything." },
];

const stats = [
  { icon: Users, value: "50K+", label: "Happy customers" },
  { icon: Award, value: "2K+", label: "Verified pros" },
  { icon: Star, value: "4.9", label: "Average rating" },
  { icon: MapPin, value: "10+", label: "Cities covered" },
];

const providerStats = [
  { icon: DollarSign, value: "PKR 2K/hr", label: "Avg. earnings" },
  { icon: Calendar, value: "Weekly", label: "payouts" },
  { icon: Clock, value: "Flexible", label: "hours" },
];

const faqs = [
  { q: "How are service providers vetted?", a: "All providers undergo identity verification, background checks, and skill assessments before being approved on our platform. We also monitor ongoing reviews to ensure consistent quality." },
  { q: "What if I'm not satisfied with the service?", a: "Your satisfaction is guaranteed. If you're not happy, contact us within 24 hours and we'll arrange a re-service or provide a full refund—no questions asked." },
  { q: "How does pricing work?", a: "Prices are set by providers and displayed upfront before you book. There are no hidden fees. You pay what you see." },
  { q: "Can I reschedule or cancel a booking?", a: "Yes, you can reschedule or cancel up to 24 hours before your appointment at no charge. Cancellations within 24 hours may incur a small fee." },
  { q: "What areas do you cover?", a: "We currently operate in major cities across Pakistan including Karachi, Lahore, Islamabad, Rawalpindi, Peshawar, and Faisalabad — and we are rapidly expanding." },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-4 h-4 ${i <= rating ? "fill-[#FF6A00] text-[#FF6A00]" : "text-gray-300"}`} />
      ))}
    </div>
  );
}

export default function LandingPage() {
  const { t, isUrdu } = useLanguage();
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const openAuth = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    window.location.href = `/services${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ""}`;
  };

  const fadeUp = { hidden: { opacity: 0, y: 40 }, visible: { opacity: 1, y: 0 } };

  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
      <Navigation transparent />

      {/* Hero */}
      <section className="relative min-h-screen bg-[#F6F7C4] flex items-center overflow-hidden pt-[72px]">
        <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "radial-gradient(circle, #111827 1px, transparent 1px)", backgroundSize: "24px 24px" }} />

        <div className="relative w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto grid lg:grid-cols-2 gap-12 items-center">
            <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: "easeOut" }}>
              <div className="inline-flex items-center gap-2 bg-white border-2 border-[#111827] rounded-full px-4 py-2 shadow-skill-sm mb-6">
                <div className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
                <span className="text-sm font-semibold text-[#111827]">50,000+ happy customers</span>
              </div>

              <h1 className="font-display font-black text-[clamp(36px,5vw,68px)] leading-[1.05] text-[#111827] mb-6">
                {isUrdu ? t.landing.heroTitle : "Book trusted"}<br />
                <span className="text-[#FF6A00] relative">
                  {isUrdu ? t.landing.heroTitle2 : "home services"}
                  <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none">
                    <path d="M2 9 Q75 3 150 8 Q225 13 298 6" stroke="#FF6A00" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.4" />
                  </svg>
                </span>
                {!isUrdu && <><br />near you</>}
              </h1>

              <p className="text-[#6B7280] text-lg leading-relaxed mb-8 max-w-[460px]">
                {t.landing.heroSubtitle}
              </p>

              <form onSubmit={handleSearch} className="flex gap-3 mb-6 flex-wrap">
                <div className="flex-1 min-w-[200px] relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" />
                  <input
                    data-testid="input-hero-search"
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={t.landing.searchPlaceholder}
                    className="w-full pl-11 pr-4 py-3.5 border-2 border-[#111827] rounded-xl bg-white text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] transition-colors shadow-skill-sm font-medium"
                  />
                </div>
                <button
                  type="submit"
                  data-testid="button-hero-search"
                  className="px-6 py-3.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill hover:shadow-skill-hover hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all whitespace-nowrap"
                >
                  {t.landing.searchButton}
                </button>
              </form>

              <div className="flex flex-wrap gap-2">
                {["Cleaning", "Electrical", "Plumbing", "Moving"].map(cat => (
                  <Link key={cat} href={`/services?category=${cat.toLowerCase()}`}>
                    <button className="px-4 py-2 bg-white border-2 border-[#111827] rounded-full text-sm font-semibold text-[#111827] shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all">
                      {cat}
                    </button>
                  </Link>
                ))}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }} className="relative hidden lg:block">
              <div className="relative">
                <div className="w-full aspect-[4/5] max-w-[440px] ml-auto rounded-[32px] overflow-hidden border-2 border-[#111827] shadow-[0_8px_0_#111827]">
                  <img src="/hero_plumber.jpg" alt="Professional plumber" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/30 to-transparent" />
                </div>

                <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -left-8 top-16 bg-white border-2 border-[#111827] rounded-2xl px-4 py-3 shadow-skill-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F6F7C4] flex items-center justify-center text-lg">⭐</div>
                    <div>
                      <div className="font-bold text-[#111827] text-sm">4.9 / 5 rating</div>
                      <div className="text-xs text-[#6B7280]">187 reviews</div>
                    </div>
                  </div>
                </motion.div>

                <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                  className="absolute -right-4 bottom-24 bg-white border-2 border-[#111827] rounded-2xl px-4 py-3 shadow-skill-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF7FF] flex items-center justify-center">
                      <Shield className="w-5 h-5 text-[#3B82F6]" />
                    </div>
                    <div>
                      <div className="font-bold text-[#111827] text-sm">Verified pro</div>
                      <div className="text-xs text-[#6B7280]">Background checked</div>
                    </div>
                  </div>
                </motion.div>

                <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                  className="absolute -left-4 bottom-12 bg-[#FF6A00] border-2 border-[#111827] rounded-2xl px-4 py-3 shadow-skill-sm">
                  <div className="font-bold text-white text-sm">Booked today!</div>
                  <div className="text-xs text-white/80">4 new requests</div>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Stats row */}
          <div className="max-w-[1200px] mx-auto mt-16 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}
                className="bg-white border-2 border-[#111827] rounded-2xl p-4 flex items-center gap-3 shadow-skill-sm">
                <div className="w-10 h-10 rounded-xl bg-[#F6F7C4] flex items-center justify-center">
                  <stat.icon className="w-5 h-5 text-[#FF6A00]" />
                </div>
                <div>
                  <div className="font-black text-[#111827] text-lg leading-none">{stat.value}</div>
                  <div className="text-xs text-[#6B7280] font-medium">{stat.label}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative py-20 lg:py-28 bg-white">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[1200px] mx-auto">
            <motion.div initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-16">
              <h2 className="font-display font-black text-[clamp(28px,3.2vw,48px)] text-[#111827] mb-4">
                {isUrdu ? t.landing.howItWorksTitle : <>Book local help in <span className="text-[#FF6A00]">three simple steps</span></>}
              </h2>
              <p className="text-[#6B7280] text-lg max-w-[500px] mx-auto">{t.landing.howItWorksSubtitle}</p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8">
              {steps.map((step, i) => (
                <motion.div key={i} initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="relative bg-white border-2 border-[#111827] rounded-[24px] p-8 shadow-skill">
                  <div className="absolute -top-4 -left-4 w-10 h-10 bg-[#FF6A00] border-2 border-[#111827] rounded-xl flex items-center justify-center shadow-skill-sm">
                    <span className="font-black text-white text-sm">{step.number}</span>
                  </div>
                  <div className="w-14 h-14 bg-[#F6F7C4] border-2 border-[#111827] rounded-2xl flex items-center justify-center mb-6 shadow-skill-sm">
                    <step.icon className="w-7 h-7 text-[#111827]" />
                  </div>
                  <h3 className="font-display font-black text-xl text-[#111827] mb-3">{step.title}</h3>
                  <p className="text-[#6B7280] leading-relaxed">{step.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Services */}
      <section className="relative py-20 lg:py-28 bg-[#EAF7FF]">
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: "radial-gradient(circle, #111827 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="relative w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[1200px] mx-auto">
            <div className="flex items-end justify-between mb-12 flex-wrap gap-4">
              <motion.div initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }}>
                <h2 className="font-display font-black text-[clamp(28px,3.2vw,48px)] text-[#111827]">
                  Popular <span className="text-[#FF6A00]">services</span>
                </h2>
                <p className="text-[#6B7280] mt-2">Most booked by customers in Austin, TX</p>
              </motion.div>
              <Link href="/services">
                <button data-testid="button-view-all-services" className="flex items-center gap-2 px-5 py-2.5 border-2 border-[#111827] rounded-xl bg-white font-bold text-[#111827] shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all">
                  View all <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
              {popularServices.map((svc, i) => (
                <motion.div key={i} initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }} transition={{ delay: i * 0.07 }}>
                  <Link href={`/services?category=${svc.category}`}>
                    <div data-testid={`card-popular-service-${i}`} className="group bg-white border-2 border-[#111827] rounded-[20px] overflow-hidden shadow-skill hover:shadow-[0_6px_0_#111827] hover:translate-y-[-2px] transition-all cursor-pointer">
                      <div className="aspect-[4/3] overflow-hidden">
                        <img src={svc.image} alt={svc.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      </div>
                      <div className="p-4">
                        <h3 className="font-display font-black text-[#111827] text-lg">{svc.title}</h3>
                        <p className="text-[#FF6A00] font-bold mt-1">{svc.price}</p>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why SkillServ */}
      <section className="relative py-20 lg:py-28 bg-[#F6F7C4]">
        <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "radial-gradient(circle, #111827 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="relative w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[1200px] mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
                <h2 className="font-display font-black text-[clamp(28px,3.2vw,48px)] text-[#111827] mb-4">
                  Why trust <span className="text-[#FF6A00]">SkillServ?</span>
                </h2>
                <p className="text-[#6B7280] text-lg mb-8">We go above and beyond to make sure every booking is safe, reliable, and worth every penny.</p>
                <div className="space-y-4">
                  {guarantees.map((g, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                      className="flex items-start gap-4 bg-white border-2 border-[#111827] rounded-2xl p-5 shadow-skill-sm">
                      <div className="w-11 h-11 bg-[#F6F7C4] border-2 border-[#111827] rounded-xl flex items-center justify-center flex-shrink-0">
                        <g.icon className="w-5 h-5 text-[#111827]" />
                      </div>
                      <div>
                        <h3 className="font-display font-black text-[#111827] text-base mb-1">{g.title}</h3>
                        <p className="text-[#6B7280] text-sm leading-relaxed">{g.description}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="hidden lg:block">
                <div className="grid grid-cols-2 gap-4">
                  {categories.map((cat, i) => (
                    <Link key={cat.id} href={`/services?category=${cat.id}`}>
                      <div data-testid={`card-category-${cat.id}`} className={`p-6 border-2 border-[#111827] rounded-2xl cursor-pointer hover:shadow-skill hover:translate-y-[-2px] transition-all`} style={{ backgroundColor: cat.color }}>
                        <div className="text-3xl mb-3">{cat.icon}</div>
                        <div className="font-display font-black text-[#111827]">{cat.label}</div>
                        <div className="text-sm text-[#6B7280] mt-1">{cat.count}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Service Categories (mobile-friendly) */}
      <section className="py-16 bg-white lg:hidden">
        <div className="px-4 sm:px-6">
          <h2 className="font-display font-black text-2xl text-[#111827] mb-6">Browse by category</h2>
          <div className="grid grid-cols-2 gap-3">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/services?category=${cat.id}`}>
                <div className="p-4 border-2 border-[#111827] rounded-2xl cursor-pointer hover:shadow-skill-sm transition-all" style={{ backgroundColor: cat.color }}>
                  <div className="text-2xl mb-2">{cat.icon}</div>
                  <div className="font-bold text-[#111827] text-sm">{cat.label}</div>
                  <div className="text-xs text-[#6B7280]">{cat.count}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="py-20 lg:py-28 bg-[#EAF7FF]">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[1200px] mx-auto">
            <motion.div initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }} className="text-center mb-12">
              <h2 className="font-display font-black text-[clamp(28px,3.2vw,48px)] text-[#111827] mb-3">
                Trusted by <span className="text-[#FF6A00]">thousands</span>
              </h2>
              <p className="text-[#6B7280] text-lg">Real reviews from real customers</p>
            </motion.div>

            <div className="grid md:grid-cols-2 gap-5">
              {reviews.map((review, i) => (
                <motion.div key={i} initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                  data-testid={`card-review-${i}`}
                  className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                  <StarRating rating={review.rating} />
                  <p className="text-[#374151] leading-relaxed mt-3 mb-4">"{review.text}"</p>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-[#111827]">{review.name}</div>
                      <div className="text-sm text-[#6B7280]">{review.location}</div>
                    </div>
                    <div className="bg-[#F6F7C4] border border-[#111827] rounded-full px-3 py-1 text-xs font-semibold text-[#111827]">{review.service}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Become a Provider */}
      <section className="py-20 lg:py-28 bg-[#F6F7C4]">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[1200px] mx-auto">
            <motion.div initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }}
              className="bg-[#111827] border-2 border-[#111827] rounded-[28px] p-8 lg:p-12 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF6A00] opacity-10 rounded-full translate-x-1/3 -translate-y-1/3" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#F6F7C4] opacity-5 rounded-full -translate-x-1/3 translate-y-1/3" />

              <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
                <div className="lg:max-w-[520px]">
                  <div className="inline-flex items-center gap-2 bg-[#FF6A00] rounded-full px-4 py-1.5 mb-4">
                    <DollarSign className="w-4 h-4 text-white" />
                    <span className="text-sm font-bold text-white">Start earning today</span>
                  </div>
                  <h2 className="font-display font-black text-[clamp(24px,3vw,44px)] text-white mb-4">
                    Earn on your own schedule
                  </h2>
                  <p className="text-white/70 text-lg leading-relaxed">
                    Join 2,000+ skilled professionals earning great money on SkillServ. Set your own hours, prices, and service area.
                  </p>
                </div>

                <div className="flex flex-col gap-4 lg:min-w-[280px]">
                  <div className="flex gap-4">
                    {providerStats.map((stat, i) => (
                      <div key={i} className="flex-1 bg-white/10 border border-white/20 rounded-2xl p-4 text-center">
                        <stat.icon className="w-5 h-5 text-[#FF6A00] mx-auto mb-2" />
                        <div className="font-black text-white text-lg">{stat.value}</div>
                        <div className="text-xs text-white/60">{stat.label}</div>
                      </div>
                    ))}
                  </div>
                  <button
                    data-testid="button-become-provider"
                    onClick={() => openAuth("signup")}
                    className="w-full py-3.5 bg-[#FF6A00] text-white font-bold border-2 border-[#FF6A00] rounded-xl shadow-[0_4px_0_#cc5500] hover:shadow-[0_2px_0_#cc5500] hover:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
                  >
                    {t.landing.joinProvider} <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 lg:py-28 bg-white">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[800px] mx-auto">
            <motion.div initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }} className="text-center mb-12">
              <h2 className="font-display font-black text-[clamp(28px,3.2vw,48px)] text-[#111827] mb-3">
                Common <span className="text-[#FF6A00]">questions</span>
              </h2>
            </motion.div>

            <div className="space-y-3">
              {faqs.map((faq, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                  <button
                    data-testid={`faq-${i}`}
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full text-left bg-white border-2 border-[#111827] rounded-2xl p-5 flex items-center justify-between gap-4 shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all"
                  >
                    <span className="font-display font-bold text-[#111827]">{faq.q}</span>
                    {openFaq === i ? <ChevronUp className="w-5 h-5 text-[#FF6A00] flex-shrink-0" /> : <ChevronDown className="w-5 h-5 text-[#6B7280] flex-shrink-0" />}
                  </button>
                  {openFaq === i && (
                    <div className="bg-[#F6F7C4] border-2 border-t-0 border-[#111827] rounded-b-2xl px-5 py-4 -mt-2">
                      <p className="text-[#374151] leading-relaxed">{faq.a}</p>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 lg:py-28 bg-[#111827]">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[700px] mx-auto text-center">
            <motion.div initial={fadeUp.hidden} whileInView={fadeUp.visible} viewport={{ once: true }}>
              <div className="w-16 h-16 bg-[#FF6A00] border-2 border-[#FF6A00] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-[0_4px_0_#cc5500]">
                <Wrench className="w-8 h-8 text-white" />
              </div>
              <h2 className="font-display font-black text-[clamp(28px,4vw,52px)] text-white mb-4">
                Ready to get it done?
              </h2>
              <p className="text-white/60 text-lg mb-8">
                Book your first service today and see why thousands of homeowners trust SkillServ.
              </p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Link href="/services">
                  <button data-testid="button-cta-browse" className="px-8 py-4 bg-[#FF6A00] text-white font-bold border-2 border-[#FF6A00] rounded-xl shadow-[0_4px_0_#cc5500] hover:shadow-[0_2px_0_#cc5500] hover:translate-y-[2px] transition-all text-lg">
                    Browse services
                  </button>
                </Link>
                <button
                  data-testid="button-cta-signup"
                  onClick={() => openAuth("signup")}
                  className="px-8 py-4 bg-white text-[#111827] font-bold border-2 border-white rounded-xl shadow-[0_4px_0_rgba(255,255,255,0.2)] hover:shadow-[0_2px_0_rgba(255,255,255,0.2)] hover:translate-y-[2px] transition-all text-lg"
                >
                  Create free account
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#EAF7FF] border-t-2 border-[#111827] py-12">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[1200px] mx-auto">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-[#FF6A00] rounded-xl border-2 border-[#111827] flex items-center justify-center shadow-skill-sm">
                  <Wrench className="w-5 h-5 text-white" />
                </div>
                <span className="font-display font-black text-xl text-[#111827]">SkillServ</span>
              </div>

              <nav className="flex flex-wrap justify-center gap-6">
                {["Browse Services", "How It Works", "Become a Provider"].map(link => (
                  <button key={link} className="text-[#6B7280] hover:text-[#111827] transition-colors text-sm font-medium">{link}</button>
                ))}
              </nav>

              <p className="text-[#6B7280] text-sm">© 2026 SkillServ. All rights reserved.</p>
            </div>
          </div>
        </div>
      </footer>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
    </div>
  );
}

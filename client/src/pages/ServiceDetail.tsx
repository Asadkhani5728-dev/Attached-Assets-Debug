import { useState, type FormEvent } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Navigation } from "@/components/Navigation";
import { AuthModal } from "@/components/AuthModal";
import { useAuth } from "@/App";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Star, Shield, MapPin, Clock, ArrowLeft, CheckCircle, Loader2, Tag, User } from "lucide-react";
import { type Service, type Review } from "@shared/schema";
import { Link } from "wouter";
import { useLanguage, formatPKR } from "@/lib/language";

type ServiceDetail = Service & {
  provider: { id: string; fullName: string; rating: number | null; reviewCount: number | null; verified: boolean | null; bio: string | null; location: string | null; avatar: string | null } | null;
  reviews: Review[];
};

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const cls = size === "lg" ? "w-5 h-5" : "w-4 h-4";
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`${cls} ${i <= rating ? "fill-[#FF6A00] text-[#FF6A00]" : "text-[#D1D5DB]"}`} />
      ))}
    </div>
  );
}

function InteractiveStarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(i => (
        <button key={i} type="button" onClick={() => onChange(i)} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} className="transition-transform hover:scale-110">
          <Star className={`w-7 h-7 ${i <= (hover || value) ? "fill-[#FF6A00] text-[#FF6A00]" : "text-[#D1D5DB]"}`} />
        </button>
      ))}
    </div>
  );
}

export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [authOpen, setAuthOpen] = useState(false);

  const [bookingForm, setBookingForm] = useState({ date: "", time: "", address: "", notes: "", paymentMethod: "cash" });
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [showBooking, setShowBooking] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const { data: service, isLoading } = useQuery<ServiceDetail>({
    queryKey: ["/api/services", id],
    queryFn: async () => {
      const res = await fetch(`/api/services/${id}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  const bookingMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/bookings", data),
    onSuccess: () => {
      toast({ title: "Booking confirmed! 🎉", description: "Your booking has been submitted. The provider will confirm soon." });
      setShowBooking(false);
      setBookingForm({ date: "", time: "", address: "", notes: "", paymentMethod: "cash" });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setTimeout(() => navigate("/dashboard"), 1800);
    },
    onError: (e: any) => toast({ title: "Booking failed", description: e.message, variant: "destructive" }),
  });

  const reviewMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/reviews", data),
    onSuccess: () => {
      toast({ title: "Review submitted!", description: "Thank you for your feedback." });
      setShowReview(false);
      queryClient.invalidateQueries({ queryKey: ["/api/services", id] });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleBook = (e: FormEvent) => {
    e.preventDefault();
    // Guard: user must exist AND have a valid id — if not, session is corrupted, force re-login
    if (!user || !user.id) {
      logout();
      setAuthOpen(true);
      toast({ title: "Session expired", description: "Please sign in again to continue.", variant: "destructive" });
      return;
    }
    if (!service) return;
    const commissionAmount = service.price * 0.1;
    bookingMutation.mutate({
      serviceId: service.id,
      customerId: user.id,
      providerId: service.providerId,
      status: "pending",
      scheduledDate: bookingForm.date,
      scheduledTime: bookingForm.time,
      notes: bookingForm.notes,
      totalPrice: service.price,
      address: bookingForm.address,
      paymentMethod: bookingForm.paymentMethod,
      commissionAmount,
      commissionStatus: "pending",
    });
  };

  const handleReview = (e: FormEvent) => {
    e.preventDefault();
    if (!user || !service) return;
    reviewMutation.mutate({
      serviceId: service.id,
      bookingId: "direct",
      customerId: user.id,
      providerId: service.providerId,
      rating: reviewForm.rating,
      comment: reviewForm.comment,
      customerName: user.fullName,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
        <Navigation />
        <div className="pt-[72px] flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-[#FF6A00] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
        <Navigation />
        <div className="pt-[72px] flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <div className="text-5xl">😕</div>
          <h2 className="font-display font-black text-2xl text-[#111827]">Service not found</h2>
          <Link href="/services"><button className="px-5 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover transition-all">Browse services</button></Link>
        </div>
      </div>
    );
  }

  const avgRating = service.reviews.length > 0
    ? service.reviews.reduce((s, r) => s + r.rating, 0) / service.reviews.length
    : service.rating || 0;

  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
      <Navigation />

      <div className="pt-[72px]">
        {/* Breadcrumb */}
        <div className="bg-[#F6F7C4] border-b-2 border-[#111827] px-4 sm:px-6 lg:px-8 xl:px-12 py-4">
          <div className="max-w-[1200px] mx-auto flex items-center gap-2 text-sm">
            <Link href="/services"><button className="flex items-center gap-1 text-[#6B7280] hover:text-[#111827] font-medium transition-colors"><ArrowLeft className="w-4 h-4" />{t.serviceDetail.backToServices}</button></Link>
            <span className="text-[#9CA3AF]">/</span>
            <span className="text-[#111827] font-semibold capitalize">{service.category.replace("-", " ")}</span>
            <span className="text-[#9CA3AF]">/</span>
            <span className="text-[#111827] font-semibold line-clamp-1">{service.title}</span>
          </div>
        </div>

        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-8">
          <div className="max-w-[1200px] mx-auto grid lg:grid-cols-[1fr_380px] gap-8">
            {/* Left column */}
            <div className="space-y-6">
              {/* Image */}
              <div className="aspect-[16/9] rounded-[20px] overflow-hidden border-2 border-[#111827] shadow-skill">
                {service.image ? (
                  <img src={service.image} alt={service.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-[#F6F7C4] flex items-center justify-center text-6xl">🔧</div>
                )}
              </div>

              {/* Title & rating */}
              <div>
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="inline-block bg-[#F6F7C4] border-2 border-[#111827] rounded-full px-3 py-1 text-xs font-bold text-[#111827] mb-2 capitalize">
                      {service.category.replace("-", " ")}
                    </div>
                    <h1 className="font-display font-black text-[clamp(24px,3vw,36px)] text-[#111827]" data-testid="text-service-title">
                      {service.title}
                    </h1>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-[#FF6A00] text-3xl">{formatPKR(service.price)}</div>
                    <div className="text-sm text-[#6B7280]">{service.priceUnit === "hour" ? t.serviceDetail.perHour : t.serviceDetail.perJob}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 mt-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <StarRating rating={Math.round(avgRating)} size="sm" />
                    <span className="font-bold text-[#111827]">{avgRating.toFixed(1)}</span>
                    <span className="text-[#6B7280] text-sm">({service.reviews.length} reviews)</span>
                  </div>
                  <div className="flex items-center gap-1 text-[#6B7280] text-sm">
                    <MapPin className="w-4 h-4" />
                    {service.location}
                  </div>
                </div>
              </div>

              {/* Tags */}
              {service.tags && service.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {service.tags.map(tag => (
                    <div key={tag} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF7FF] border-2 border-[#111827] rounded-full text-sm font-semibold text-[#111827]">
                      <CheckCircle className="w-3.5 h-3.5 text-[#3B82F6]" />
                      {tag.replace("-", " ")}
                    </div>
                  ))}
                </div>
              )}

              {/* Description */}
              <div className="bg-[#F9FAFB] border-2 border-[#E5E7EB] rounded-2xl p-6">
                <h2 className="font-display font-black text-[#111827] text-lg mb-3">{t.serviceDetail.aboutService}</h2>
                <p className="text-[#374151] leading-relaxed">{service.description}</p>
              </div>

              {/* Provider */}
              {service.provider && (
                <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill-sm">
                  <h2 className="font-display font-black text-[#111827] text-lg mb-4">{t.serviceDetail.aboutProvider}</h2>
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#F6F7C4] border-2 border-[#111827] flex items-center justify-center text-2xl font-black text-[#111827] flex-shrink-0">
                      {service.provider.fullName.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link href={`/providers/${service.provider.id}`}>
                          <span className="font-display font-black text-lg text-[#111827] hover:text-[#FF6A00] transition-colors cursor-pointer">{service.provider.fullName}</span>
                        </Link>
                        {service.provider.verified && (
                          <div className="flex items-center gap-1 bg-[#EAF7FF] border border-[#3B82F6] rounded-full px-2 py-0.5 text-xs font-semibold text-[#3B82F6]">
                            <Shield className="w-3 h-3" />
                            Verified
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        <Star className="w-4 h-4 fill-[#FF6A00] text-[#FF6A00]" />
                        <span className="font-bold text-[#111827] text-sm">{service.provider.rating?.toFixed(1)}</span>
                        <span className="text-[#6B7280] text-sm">({service.provider.reviewCount} reviews)</span>
                      </div>
                      {service.provider.bio && <p className="text-[#6B7280] text-sm mt-2 leading-relaxed">{service.provider.bio}</p>}
                      {service.provider.location && (
                        <div className="flex items-center gap-1 mt-2 text-[#6B7280] text-sm">
                          <MapPin className="w-3.5 h-3.5" />
                          {service.provider.location}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Reviews */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display font-black text-[#111827] text-xl">{t.serviceDetail.reviews} ({service.reviews.length})</h2>
                  {user && user.role === "customer" && user.id !== service.providerId && (
                    <button onClick={() => setShowReview(s => !s)} data-testid="button-write-review" className="px-4 py-2 border-2 border-[#111827] rounded-xl font-semibold text-sm text-[#111827] bg-white shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all">
                      {t.serviceDetail.writeReview}
                    </button>
                  )}
                </div>

                {showReview && (
                  <form onSubmit={handleReview} className="bg-[#F6F7C4] border-2 border-[#111827] rounded-2xl p-5 mb-5 space-y-4">
                    <h3 className="font-display font-bold text-[#111827]">{t.serviceDetail.yourReview}</h3>
                    <div>
                      <label className="block text-sm font-semibold text-[#111827] mb-2">{t.serviceDetail.rating}</label>
                      <InteractiveStarRating value={reviewForm.rating} onChange={r => setReviewForm(f => ({ ...f, rating: r }))} />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.serviceDetail.comment}</label>
                      <textarea
                        data-testid="textarea-review"
                        required
                        value={reviewForm.comment}
                        onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))}
                        rows={3}
                        placeholder={t.serviceDetail.shareExperience}
                        className="w-full px-4 py-3 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] resize-none"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button type="submit" disabled={reviewMutation.isPending} data-testid="button-submit-review" className="px-5 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover transition-all disabled:opacity-60 flex items-center gap-2">
                        {reviewMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                        {t.serviceDetail.submit}
                      </button>
                      <button type="button" onClick={() => setShowReview(false)} className="px-5 py-2.5 border-2 border-[#111827] rounded-xl font-semibold text-[#111827] shadow-skill-sm">{t.serviceDetail.cancel}</button>
                    </div>
                  </form>
                )}

                {service.reviews.length === 0 ? (
                  <div className="bg-[#F9FAFB] border-2 border-dashed border-[#D1D5DB] rounded-2xl p-8 text-center">
                    <Star className="w-8 h-8 text-[#D1D5DB] mx-auto mb-2" />
                    <p className="text-[#6B7280] font-medium">{t.serviceDetail.noReviews}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {service.reviews.map(review => (
                      <div key={review.id} data-testid={`review-${review.id}`} className="bg-white border-2 border-[#111827] rounded-2xl p-5 shadow-skill-sm">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-[#F6F7C4] border-2 border-[#111827] flex items-center justify-center font-black text-[#111827] text-sm">
                              {review.customerName.charAt(0)}
                            </div>
                            <div>
                              <div className="font-bold text-[#111827] text-sm">{review.customerName}</div>
                              <div className="text-xs text-[#6B7280]">{new Date(review.createdAt).toLocaleDateString()}</div>
                            </div>
                          </div>
                          <StarRating rating={review.rating} />
                        </div>
                        <p className="text-[#374151] mt-3 text-sm leading-relaxed">{review.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right column: booking */}
            <div className="lg:sticky lg:top-[88px] self-start space-y-4">
              <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="font-black text-[#FF6A00] text-3xl">{formatPKR(service.price)}</div>
                    <div className="text-sm text-[#6B7280]">{service.priceUnit === "hour" ? t.serviceDetail.perHour : t.serviceDetail.perJob}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-[#FF6A00] text-[#FF6A00]" />
                    <span className="font-bold text-[#111827]">{avgRating.toFixed(1)}</span>
                  </div>
                </div>

                {user?.id === service.providerId ? (
                  <div className="w-full py-3 bg-[#F6F7C4] border-2 border-[#111827] rounded-xl text-center text-sm font-semibold text-[#6B7280]">
                    {t.serviceDetail.yourListing}
                  </div>
                ) : (
                  <button
                    data-testid="button-book-now"
                    onClick={() => { if (!user?.id) { logout(); setAuthOpen(true); } else { setShowBooking(s => !s); } }}
                    className="w-full py-3.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill hover:shadow-skill-hover hover:translate-y-[2px] active:shadow-none transition-all text-lg"
                  >
                    {showBooking ? t.serviceDetail.cancelBooking : t.serviceDetail.bookThisService}
                  </button>
                )}

                {showBooking && (
                  <form onSubmit={handleBook} className="mt-5 space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.serviceDetail.date}</label>
                      <input type="date" required min={new Date().toISOString().split("T")[0]} value={bookingForm.date} onChange={e => setBookingForm(f => ({ ...f, date: e.target.value }))} data-testid="input-booking-date"
                        className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00]" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.serviceDetail.time}</label>
                      <select required value={bookingForm.time} onChange={e => setBookingForm(f => ({ ...f, time: e.target.value }))} data-testid="select-booking-time"
                        className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white">
                        <option value="">{t.serviceDetail.time}</option>
                        {["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00"].map(tm => (
                          <option key={tm} value={tm}>{tm}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.serviceDetail.paymentMethod || "Payment Method"}</label>
                      <select required value={bookingForm.paymentMethod} onChange={e => setBookingForm(f => ({ ...f, paymentMethod: e.target.value } as any))} data-testid="select-payment-method"
                        className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white">
                        <option value="cash">Cash on Service</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="online">Online Payment</option>
                      </select>
                      {bookingForm.paymentMethod === "online" && (
                        <p className="text-xs text-[#6B7280] mt-1.5 italic">Payment gateway coming soon</p>
                      )}
                      {bookingForm.paymentMethod === "bank_transfer" && (
                        <div className="mt-2 p-3 bg-[#EAF7FF] border-2 border-[#111827] rounded-xl text-xs space-y-1">
                          <p className="font-bold">HBL Bank Limited</p>
                          <p>Account: SkillServ Pakistan</p>
                          <p>IBAN: PK72HABB00123456789012</p>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.serviceDetail.yourAddress}</label>
                      <input type="text" required value={bookingForm.address} onChange={e => setBookingForm(f => ({ ...f, address: e.target.value }))} placeholder="کراچی، لاہور، اسلام آباد..." data-testid="input-booking-address"
                        className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00]" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.serviceDetail.notes}</label>
                      <textarea value={bookingForm.notes} onChange={e => setBookingForm(f => ({ ...f, notes: e.target.value }))} placeholder={t.serviceDetail.specialInstructions} rows={2} data-testid="textarea-booking-notes"
                        className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] resize-none" />
                    </div>
                    <button type="submit" disabled={bookingMutation.isPending} data-testid="button-confirm-booking"
                      className="w-full py-3 bg-[#111827] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                      {bookingMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                      {t.serviceDetail.confirmBooking}
                    </button>
                  </form>
                )}

                <div className="mt-5 space-y-2.5">
                  {[{ icon: Shield, text: t.serviceDetail.verifiedProvider }, { icon: CheckCircle, text: t.serviceDetail.satisfactionGuaranteed }, { icon: Clock, text: t.serviceDetail.onTime }].map((item, i) => (
                    <div key={i} className="flex items-center gap-2.5 text-sm text-[#374151]">
                      <item.icon className="w-4 h-4 text-[#22C55E] flex-shrink-0" />
                      {item.text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} initialMode="login" />
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Navigation } from "@/components/Navigation";
import { motion } from "framer-motion";
import { Star, Shield, MapPin, CheckCircle, ArrowLeft, Trophy, Zap, Calendar, Clock, Package } from "lucide-react";
import { Link } from "wouter";
import { type Service } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-4 h-4 ${i <= Math.round(rating) ? "fill-[#FF6A00] text-[#FF6A00]" : "text-[#D1D5DB]"}`} />
      ))}
    </div>
  );
}

export default function ProviderProfilePage() {
  const { id } = useParams<{ id: string }>();

  const { data: provider, isLoading: providerLoading } = useQuery({
    queryKey: ["/api/providers", id],
    queryFn: async () => {
      const res = await fetch(`/api/providers/${id}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  const services: Service[] = provider?.services || [];
  const reviews: any[] = provider?.reviews || [];
  const packages: any[] = provider?.packages || [];

  if (providerLoading) {
    return (
      <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
        <Navigation />
        <div className="pt-[72px] flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-[#FF6A00] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
        <Navigation />
        <div className="pt-[72px] flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <div className="text-5xl">😕</div>
          <h2 className="font-display font-black text-2xl text-[#111827]">Provider not found</h2>
          <Link href="/services"><button className="px-5 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm">Browse services</button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
      <Navigation />

      <div className="pt-[72px]">
        <div className="bg-[#F6F7C4] border-b-2 border-[#111827] px-4 sm:px-6 lg:px-8 xl:px-12 py-4">
          <div className="max-w-[1200px] mx-auto">
            <Link href="/services"><button className="flex items-center gap-1 text-[#6B7280] hover:text-[#111827] font-medium transition-colors text-sm"><ArrowLeft className="w-4 h-4" />Back to services</button></Link>
          </div>
        </div>

        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-8">
          <div className="max-w-[1200px] mx-auto">
            {/* Profile header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white border-2 border-[#111827] rounded-[24px] p-8 shadow-skill mb-8">
              <div className="flex items-start gap-6 flex-wrap">
                <div className="w-20 h-20 rounded-2xl bg-[#F6F7C4] border-2 border-[#111827] flex items-center justify-center text-4xl font-black text-[#111827] flex-shrink-0 shadow-skill-sm">
                  {provider.fullName.charAt(0)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="font-display font-black text-[clamp(22px,3vw,32px)] text-[#111827]" data-testid="text-provider-name">
                      {provider.fullName}
                    </h1>
                    {provider.verified && (
                      <div className="flex items-center gap-1.5 bg-[#EAF7FF] border-2 border-[#3B82F6] rounded-full px-3 py-1 text-sm font-bold text-[#3B82F6]">
                        <Shield className="w-3.5 h-3.5" />
                        Verified Pro
                      </div>
                    )}
                    {provider.topPerformer && (
                      <div className="flex items-center gap-1.5 bg-[#FEF3C7] border-2 border-[#D97706] rounded-full px-3 py-1 text-sm font-bold text-[#92400E]" data-testid="badge-top-performer">
                        <Trophy className="w-3.5 h-3.5" />
                        Top Performer
                      </div>
                    )}
                    {provider.availableNow && (
                      <div className="flex items-center gap-1.5 bg-[#D1FAE5] border-2 border-[#059669] rounded-full px-3 py-1 text-sm font-bold text-[#065F46]" data-testid="badge-available-now">
                        <Zap className="w-3.5 h-3.5" />
                        Available Now
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 mt-2 flex-wrap">
                    {provider.rating > 0 && (
                      <div className="flex items-center gap-1.5">
                        <StarRating rating={provider.rating} />
                        <span className="font-bold text-[#111827]">{provider.rating?.toFixed(1)}</span>
                        <span className="text-[#6B7280] text-sm">({provider.reviewCount} reviews)</span>
                      </div>
                    )}
                    {provider.location && (
                      <div className="flex items-center gap-1.5 text-[#6B7280] text-sm">
                        <MapPin className="w-4 h-4" />
                        {provider.location}
                      </div>
                    )}
                  </div>

                  {provider.bio && (
                    <p className="text-[#374151] mt-3 leading-relaxed max-w-[600px]">{provider.bio}</p>
                  )}

                  <div className="flex flex-wrap gap-3 mt-4">
                    {[
                      { icon: CheckCircle, text: "Background checked" },
                      { icon: Shield, text: "Identity verified" },
                      { icon: Star, text: "Top rated" },
                    ].map((badge, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F6F7C4] border-2 border-[#111827] rounded-full text-xs font-semibold text-[#111827]">
                        <badge.icon className="w-3 h-3" />
                        {badge.text}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 min-w-[260px]">
                  {[
                    { value: services.length, label: "Services" },
                    { value: provider.reviewCount || 0, label: "Reviews" },
                    { value: provider.rating?.toFixed(1) || "New", label: "Rating" },
                  ].map((s, i) => (
                    <div key={i} className="bg-[#F9FAFB] border-2 border-[#E5E7EB] rounded-xl p-3 text-center">
                      <div className="font-black text-[#111827] text-xl">{s.value}</div>
                      <div className="text-xs text-[#6B7280] font-medium">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Availability Schedule */}
            {(provider.availableDays?.length > 0 || provider.availableTimeStart || provider.availableTimeEnd) && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-8">
                <h2 className="font-display font-black text-[#111827] text-xl mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Availability
                </h2>
                <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill-sm" data-testid="section-availability">
                  <div className="flex flex-wrap gap-6">
                    {provider.availableDays?.length > 0 && (
                      <div>
                        <p className="text-sm font-bold text-[#6B7280] mb-2">Working Days</p>
                        <div className="flex flex-wrap gap-2">
                          {provider.availableDays.map((day: string) => (
                            <span key={day} className="px-3 py-1.5 bg-[#F6F7C4] border-2 border-[#111827] rounded-full text-xs font-bold text-[#111827]">
                              {day}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {(provider.availableTimeStart || provider.availableTimeEnd) && (
                      <div>
                        <p className="text-sm font-bold text-[#6B7280] mb-2">Working Hours</p>
                        <div className="flex items-center gap-2 text-[#111827] font-bold">
                          <Clock className="w-4 h-4 text-[#FF6A00]" />
                          <span>{provider.availableTimeStart || "09:00"}</span>
                          <span className="text-[#6B7280]">to</span>
                          <span>{provider.availableTimeEnd || "17:00"}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Packages */}
            {packages.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mb-8">
                <h2 className="font-display font-black text-[#111827] text-xl mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Service Packages
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="section-packages">
                  {packages.map((pkg: any) => (
                    <div key={pkg.id} className="bg-white border-2 border-[#111827] rounded-[20px] p-5 shadow-skill-sm" data-testid={`card-package-${pkg.id}`}>
                      <h3 className="font-display font-black text-[#111827] text-lg">{pkg.title}</h3>
                      <p className="text-[#FF6A00] font-black text-xl mt-1">PKR {Number(pkg.price).toLocaleString()}</p>
                      <p className="text-[#374151] text-sm mt-2 leading-relaxed">{pkg.description}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Services */}
            {services.length > 0 && (
              <div className="mb-8">
                <h2 className="font-display font-black text-[#111827] text-xl mb-4">Services offered</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {services.map((service, i) => (
                    <motion.div key={service.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                      <Link href={`/services/${service.id}`}>
                        <div data-testid={`service-card-${service.id}`} className="group bg-white border-2 border-[#111827] rounded-[20px] overflow-hidden shadow-skill hover:shadow-[0_6px_0_#111827] hover:translate-y-[-2px] transition-all cursor-pointer">
                          <div className="aspect-[16/9] overflow-hidden">
                            {service.image ? (
                              <img src={service.image} alt={service.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            ) : (
                              <div className="w-full h-full bg-[#F6F7C4] flex items-center justify-center text-3xl">🔧</div>
                            )}
                          </div>
                          <div className="p-4">
                            <h3 className="font-display font-black text-[#111827]">{service.title}</h3>
                            <div className="flex items-center justify-between mt-2">
                              <div className="flex items-center gap-1">
                                <Star className="w-3.5 h-3.5 fill-[#FF6A00] text-[#FF6A00]" />
                                <span className="font-bold text-[#111827] text-sm">{service.rating?.toFixed(1) || "New"}</span>
                              </div>
                              <span className="font-black text-[#FF6A00]">${service.price}/{service.priceUnit === "hour" ? "hr" : "job"}</span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            {reviews.length > 0 && (
              <div>
                <h2 className="font-display font-black text-[#111827] text-xl mb-4">Reviews ({reviews.length})</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {reviews.map((review: any, i: number) => (
                    <motion.div key={review.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                      <div className="bg-white border-2 border-[#111827] rounded-2xl p-5 shadow-skill-sm">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-9 h-9 rounded-xl bg-[#F6F7C4] border-2 border-[#111827] flex items-center justify-center font-black text-sm text-[#111827]">
                            {review.customerName.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-[#111827] text-sm">{review.customerName}</div>
                            <div className="text-xs text-[#6B7280]">{new Date(review.createdAt).toLocaleDateString()}</div>
                          </div>
                          <div className="ml-auto">
                            <StarRating rating={review.rating} />
                          </div>
                        </div>
                        <p className="text-[#374151] text-sm leading-relaxed">"{review.comment}"</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

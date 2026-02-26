import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/App";
import { useLanguage, formatPKR } from "@/lib/language";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, CreditCard, Banknote, Building2, Loader2, ArrowRight, ArrowLeft, Upload, X, ImageIcon } from "lucide-react";

const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Gujranwala", "Hyderabad", "Peshawar", "Quetta"];

function ImageUpload({ label, description, value, onUpload, onClear, testId }: {
  label: string;
  description: string;
  value: string;
  onUpload: (url: string) => void;
  onClear: () => void;
  testId: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("File size must be under 10 MB");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Upload failed");
      }
      const data = await res.json();
      onUpload(data.url);
    } catch (err: any) {
      alert(err.message || "Failed to upload image");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <p className="text-xs text-[#6B7280]">{description}</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={handleFileSelect}
        data-testid={`${testId}-input`}
      />
      {value ? (
        <div className="relative border-2 border-[#111827] rounded-xl overflow-hidden">
          <img src={value} alt={label} className="w-full h-48 object-cover" />
          <div className="absolute top-2 right-2 flex gap-2">
            <button
              onClick={onClear}
              className="bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"
              data-testid={`${testId}-remove`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="absolute bottom-2 left-2">
            <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> Uploaded
            </span>
          </div>
        </div>
      ) : (
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full h-48 border-2 border-dashed border-[#D1D5DB] rounded-xl flex flex-col items-center justify-center gap-3 hover:border-[#FF6A00] hover:bg-[#FFF7F0] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          data-testid={`${testId}-button`}
        >
          {uploading ? (
            <>
              <Loader2 className="w-10 h-10 text-[#FF6A00] animate-spin" />
              <span className="text-sm font-medium text-[#6B7280]">Uploading...</span>
            </>
          ) : (
            <>
              <div className="w-14 h-14 bg-[#FFF7F0] rounded-full flex items-center justify-center border-2 border-[#FFD9B8]">
                <Upload className="w-6 h-6 text-[#FF6A00]" />
              </div>
              <div className="text-center">
                <span className="text-sm font-bold text-[#111827] block">Click to upload</span>
                <span className="text-xs text-[#6B7280]">JPG, PNG, GIF or WebP (max 10 MB)</span>
              </div>
            </>
          )}
        </button>
      )}
    </div>
  );
}

export default function ProviderRegistration() {
  const { user, setUser } = useAuth();
  const [, setLocation] = useLocation();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    city: "",
    bio: "",
    phone: "",
    documentUrl: "",
    selfieUrl: "",
    paymentMethod: "online",
  });

  if (!user || user.role !== "provider") {
    setLocation("/");
    return null;
  }

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await apiRequest("PATCH", `/api/providers/${user.id}/meta`, {
        city: formData.city,
        documentUrl: formData.documentUrl,
        selfieUrl: formData.selfieUrl,
        registrationFeePaid: true,
        verificationStatus: "pending",
      });

      const res = await apiRequest("PATCH", `/api/users/${user.id}`, {
        bio: formData.bio,
        phone: formData.phone,
        location: formData.city,
      });
      
      const updatedUser = await res.json();
      setUser(updatedUser);

      toast({
        title: "Registration Submitted!",
        description: "Your documents have been uploaded and sent to our admin team for review.",
      });
      setLocation("/dashboard");
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-between mb-8 relative">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex flex-col items-center z-10">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 transition-colors ${
                step >= s ? "bg-[#FF6A00] border-[#111827] text-white" : "bg-white border-[#D1D5DB] text-[#6B7280]"
              }`}>
                {step > s ? <CheckCircle className="w-6 h-6" /> : s}
              </div>
              <span className={`text-xs mt-2 font-semibold ${step >= s ? "text-[#111827]" : "text-[#6B7280]"}`}>
                {s === 1 ? "Profile" : s === 2 ? "Verification" : "Payment"}
              </span>
            </div>
          ))}
          <div className="absolute top-5 left-0 w-full h-0.5 bg-[#D1D5DB] -z-0">
            <div className="h-full bg-[#FF6A00] transition-all duration-300" style={{ width: `${((step - 1) / 2) * 100}%` }} />
          </div>
        </div>

        <Card className="border-2 border-[#111827] shadow-[0_4px_0_#111827]">
          {step === 1 && (
            <>
              <CardHeader>
                <CardTitle className="font-display font-black text-2xl">Complete Your Profile</CardTitle>
                <CardDescription>Tell customers about yourself and where you're located.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Select value={formData.city} onValueChange={(v) => setFormData(f => ({ ...f, city: v }))}>
                    <SelectTrigger id="city" className="border-2 border-[#111827]" data-testid="select-city">
                      <SelectValue placeholder="Select your city" />
                    </SelectTrigger>
                    <SelectContent>
                      {CITIES.map(city => (
                        <SelectItem key={city} value={city}>{city}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input 
                    id="phone" 
                    placeholder="e.g. 0300 1234567" 
                    className="border-2 border-[#111827]"
                    value={formData.phone}
                    onChange={(e) => setFormData(f => ({ ...f, phone: e.target.value }))}
                    data-testid="input-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bio">Professional Bio</Label>
                  <Textarea 
                    id="bio" 
                    placeholder="Describe your experience and skills..." 
                    className="border-2 border-[#111827] min-h-[120px]"
                    value={formData.bio}
                    onChange={(e) => setFormData(f => ({ ...f, bio: e.target.value }))}
                    data-testid="input-bio"
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={handleNext} 
                  className="w-full bg-[#FF6A00] hover:bg-[#FF6A00]/90 text-white font-bold border-2 border-[#111827] shadow-[0_4px_0_#111827] active:shadow-none active:translate-y-[4px] transition-all"
                  disabled={!formData.city || !formData.bio || !formData.phone}
                  data-testid="button-next-step1"
                >
                  Next Step <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </CardFooter>
            </>
          )}

          {step === 2 && (
            <>
              <CardHeader>
                <CardTitle className="font-display font-black text-2xl">Identity Verification</CardTitle>
                <CardDescription>Upload photos of your ID document and a selfie holding it. Our admin team will verify your identity.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <ImageUpload
                  label="CNIC / ID Document"
                  description="Upload a clear photo of your CNIC or government-issued ID card (front side)"
                  value={formData.documentUrl}
                  onUpload={(url) => setFormData(f => ({ ...f, documentUrl: url }))}
                  onClear={() => setFormData(f => ({ ...f, documentUrl: "" }))}
                  testId="upload-document"
                />
                <ImageUpload
                  label="Selfie with ID"
                  description="Upload a selfie of yourself holding your ID card next to your face"
                  value={formData.selfieUrl}
                  onUpload={(url) => setFormData(f => ({ ...f, selfieUrl: url }))}
                  onClear={() => setFormData(f => ({ ...f, selfieUrl: "" }))}
                  testId="upload-selfie"
                />
                <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-xl text-sm text-amber-800">
                  <strong>Privacy Note:</strong> Your documents are securely uploaded and only visible to SkillServ administrators for verification purposes. Admin will compare your ID with your selfie to confirm your identity.
                </div>
              </CardContent>
              <CardFooter className="flex gap-4">
                <Button variant="outline" onClick={handleBack} className="flex-1 border-2 border-[#111827]" data-testid="button-back-step2">
                  <ArrowLeft className="mr-2 w-4 h-4" /> Back
                </Button>
                <Button 
                  onClick={handleNext} 
                  className="flex-[2] bg-[#FF6A00] hover:bg-[#FF6A00]/90 text-white font-bold border-2 border-[#111827] shadow-[0_4px_0_#111827] active:shadow-none active:translate-y-[4px] transition-all"
                  disabled={!formData.documentUrl || !formData.selfieUrl}
                  data-testid="button-next-step2"
                >
                  Next Step <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </CardFooter>
            </>
          )}

          {step === 3 && (
            <>
              <CardHeader>
                <CardTitle className="font-display font-black text-2xl">Registration Fee</CardTitle>
                <CardDescription>One-time fee of {formatPKR(3000)} to join our verified professional network.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 gap-4">
                  {[
                    { id: "online", icon: CreditCard, label: "Online Payment", desc: "Credit/Debit Card, JazzCash, EasyPaisa" },
                    { id: "bank", icon: Building2, label: "Bank Transfer", desc: "HBL / Meezan Bank Transfer" },
                    { id: "cash", icon: Banknote, label: "Cash on Collection", desc: "Our agent will visit you" },
                  ].map((method) => (
                    <button
                      key={method.id}
                      onClick={() => setFormData(f => ({ ...f, paymentMethod: method.id }))}
                      className={`flex items-center gap-4 p-4 border-2 rounded-xl transition-all text-left ${
                        formData.paymentMethod === method.id 
                        ? "border-[#FF6A00] bg-[#FFF7F0] shadow-[0_3px_0_#FF6A00]" 
                        : "border-[#111827] hover:bg-gray-50"
                      }`}
                      data-testid={`button-payment-${method.id}`}
                    >
                      <div className={`p-2 rounded-lg ${formData.paymentMethod === method.id ? "bg-[#FF6A00] text-white" : "bg-gray-100 text-[#111827]"}`}>
                        <method.icon className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-bold text-[#111827]">{method.label}</p>
                        <p className="text-xs text-[#6B7280]">{method.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>

                {formData.paymentMethod === "bank" && (
                  <div className="p-4 bg-gray-50 border-2 border-gray-200 rounded-xl space-y-2 text-sm">
                    <p className="font-bold">SkillServ Business Account:</p>
                    <p>Meezan Bank: 1234-5678-9012-3456</p>
                    <p>HBL: 0011-2233-4455-6677</p>
                    <p className="text-xs text-[#6B7280]">Please share screenshot of transfer with our support.</p>
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex gap-4">
                <Button variant="outline" onClick={handleBack} className="flex-1 border-2 border-[#111827]" data-testid="button-back-step3">
                  <ArrowLeft className="mr-2 w-4 h-4" /> Back
                </Button>
                <Button 
                  onClick={handleSubmit} 
                  disabled={loading}
                  className="flex-[2] bg-[#FF6A00] hover:bg-[#FF6A00]/90 text-white font-bold border-2 border-[#111827] shadow-[0_4px_0_#111827] active:shadow-none active:translate-y-[4px] transition-all"
                  data-testid="button-submit-registration"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Complete Registration"}
                </Button>
              </CardFooter>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

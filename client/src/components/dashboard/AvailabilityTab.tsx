import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Zap, Save } from "lucide-react";
import { Switch } from "@/components/ui/switch";

const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function AvailabilityTab({ userId }: { userId: string }) {
  const { toast } = useToast();
  const [availabilityForm, setAvailabilityForm] = useState({
    availableDays: [] as string[],
    availableTimeStart: "09:00",
    availableTimeEnd: "17:00",
    availableNow: false,
  });
  const [loaded, setLoaded] = useState(false);

  const { data: providerMeta } = useQuery({
    queryKey: ["/api/providers", userId, "meta"],
    queryFn: async () => {
      const res = await fetch(`/api/providers/${userId}/meta`);
      return res.json();
    },
  });

  useEffect(() => {
    if (providerMeta && !loaded) {
      setAvailabilityForm({
        availableDays: providerMeta.availableDays || [],
        availableTimeStart: providerMeta.availableTimeStart || "09:00",
        availableTimeEnd: providerMeta.availableTimeEnd || "17:00",
        availableNow: providerMeta.availableNow || false,
      });
      setLoaded(true);
    }
  }, [providerMeta, loaded]);

  const saveAvailability = useMutation({
    mutationFn: (data: any) => apiRequest("PATCH", `/api/providers/${userId}/meta`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", userId, "meta"] });
      toast({ title: "Availability saved!" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-6">
      <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
        <h2 className="font-display font-black text-[#111827] text-xl mb-5" data-testid="text-availability-title">Availability Settings</h2>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-[#111827] mb-3">Working Days</label>
            <div className="flex gap-2 flex-wrap">
              {DAYS_OF_WEEK.map(day => {
                const isSelected = availabilityForm.availableDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    data-testid={`button-day-${day}`}
                    onClick={() => {
                      setAvailabilityForm(f => ({
                        ...f,
                        availableDays: isSelected
                          ? f.availableDays.filter(d => d !== day)
                          : [...f.availableDays, day],
                      }));
                    }}
                    className={`px-4 py-2.5 border-2 rounded-xl font-bold text-sm transition-all ${isSelected ? "bg-[#FF6A00] text-white border-[#111827]" : "bg-white text-[#6B7280] border-[#E5E7EB] hover:border-[#111827]"}`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#111827] mb-1.5">Start Time</label>
              <input
                type="time"
                data-testid="input-time-start"
                value={availabilityForm.availableTimeStart}
                onChange={e => setAvailabilityForm(f => ({ ...f, availableTimeStart: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#111827] mb-1.5">End Time</label>
              <input
                type="time"
                data-testid="input-time-end"
                value={availabilityForm.availableTimeEnd}
                onChange={e => setAvailabilityForm(f => ({ ...f, availableTimeEnd: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-[#F9FAFB] border-2 border-[#E5E7EB] rounded-xl">
            <div>
              <div className="font-bold text-[#111827] text-sm flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#22C55E]" />
                Available Now
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">Show customers you're ready to work right now</p>
            </div>
            <Switch
              data-testid="switch-available-now"
              checked={availabilityForm.availableNow}
              onCheckedChange={(checked) => setAvailabilityForm(f => ({ ...f, availableNow: checked }))}
            />
          </div>

          <button
            onClick={() => saveAvailability.mutate(availabilityForm)}
            disabled={saveAvailability.isPending}
            data-testid="button-save-availability"
            className="w-full py-3 bg-[#111827] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {saveAvailability.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saveAvailability.isPending ? "Saving..." : "Save Availability"}
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trophy, Star } from "lucide-react";

const LEADERBOARD_CITIES = [
  { id: "Karachi", label: "Karachi" },
  { id: "Lahore", label: "Lahore" },
  { id: "Islamabad", label: "Islamabad" },
  { id: "Rawalpindi", label: "Rawalpindi" },
  { id: "Faisalabad", label: "Faisalabad" },
  { id: "Multan", label: "Multan" },
  { id: "Peshawar", label: "Peshawar" },
  { id: "Quetta", label: "Quetta" },
  { id: "Sialkot", label: "Sialkot" },
  { id: "Gujranwala", label: "Gujranwala" },
];

export default function LeaderboardTab({ userId }: { userId: string }) {
  const [leaderboardCity, setLeaderboardCity] = useState("Karachi");

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery<any[]>({
    queryKey: ["/api/leaderboard", leaderboardCity],
    queryFn: async () => {
      const res = await fetch(`/api/leaderboard/${leaderboardCity}`);
      return res.json();
    },
    enabled: !!leaderboardCity,
  });

  return (
    <div className="space-y-6">
      <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
        <h2 className="font-display font-black text-[#111827] text-xl mb-5" data-testid="text-leaderboard-title">Monthly Leaderboard</h2>

        <div className="mb-6">
          <label className="block text-sm font-bold text-[#111827] mb-1.5">Select City</label>
          <select
            data-testid="select-leaderboard-city"
            value={leaderboardCity}
            onChange={e => setLeaderboardCity(e.target.value)}
            className="w-full max-w-xs px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white"
          >
            {LEADERBOARD_CITIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>

        {leaderboardLoading ? (
          <div className="flex justify-center py-10"><div className="w-10 h-10 border-4 border-[#FF6A00] border-t-transparent rounded-full animate-spin" /></div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-8">
            <Trophy className="w-10 h-10 text-[#D1D5DB] mx-auto mb-2" />
            <p className="text-[#6B7280] font-medium">No providers found in {leaderboardCity} yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {leaderboard.map((entry: any, idx: number) => {
              const isCurrentUser = userId === entry.providerId;
              const medalColors = ["#FFD700", "#C0C0C0", "#CD7F32"];
              const medal = idx < 3 ? medalColors[idx] : null;
              return (
                <div
                  key={entry.providerId}
                  data-testid={`leaderboard-entry-${entry.providerId}`}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${isCurrentUser ? "bg-[#FFF7ED] border-[#FF6A00]" : "bg-[#F9FAFB] border-[#E5E7EB]"}`}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg shrink-0" style={{ backgroundColor: medal || "#F3F4F6", color: medal ? "#111827" : "#6B7280" }}>
                    {idx < 3 ? <Trophy className="w-5 h-5" /> : idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-[#111827] text-sm truncate">
                      {entry.name}
                      {isCurrentUser && <span className="ml-2 text-[#FF6A00] text-xs">(You)</span>}
                    </div>
                    <div className="text-xs text-[#6B7280] mt-0.5">{entry.city}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-black text-[#111827] text-sm">{entry.completedJobs} jobs</div>
                    <div className="flex items-center gap-1 text-xs text-[#6B7280] justify-end">
                      <Star className="w-3 h-3 fill-[#FF6A00] text-[#FF6A00]" />
                      {entry.rating?.toFixed(1) || "0.0"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

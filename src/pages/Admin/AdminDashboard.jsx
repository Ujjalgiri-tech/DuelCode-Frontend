import { useState, useEffect } from "react";
import { adminService } from "../../services/adminService";
import { unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { Users, Database, Send, CheckCircle, Swords, Shield } from "lucide-react";

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    adminService
      .stats()
      .then((res) => setStats(unwrap(res)))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading message="Loading admin stats..." />;

  const s = stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-h">Admin dashboard</h1>
        <p className="text-sm text-text">Platform analytics and management</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total registered users" value={s.totalUsers ?? 0} icon={<Users size={20} />} accent="text-accent bg-accent-bg" />
        <StatCard label="Active users" value={s.activeUsers ?? 0} icon={<Users size={20} />} accent="text-[#166534] bg-[#dcfce7]" />
        <StatCard label="Total questions" value={s.totalQuestions ?? 0} icon={<Database size={20} />} accent="text-[#1e3a8a] bg-[#bfdbfe]" />
        <StatCard label="Total submissions" value={s.totalSubmissions ?? 0} icon={<Send size={20} />} accent="text-[#713f12] bg-[#fef3c7]" />
        <StatCard label="Accepted submissions" value={s.acceptedSubmissions ?? 0} icon={<CheckCircle size={20} />} accent="text-[#166534] bg-[#dcfce7]" />
        <StatCard label="Total challenges" value={s.totalContests ?? 0} icon={<Swords size={20} />} accent="text-accent bg-accent-bg" />
        <StatCard label="Active challenges" value={s.activeContests ?? 0} icon={<Swords size={20} />} accent="text-[#1e3a8a] bg-[#bfdbfe]" />
        <StatCard label="Admin users" value={s.adminUsers ?? 0} icon={<Shield size={20} />} accent="text-text bg-muted" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Challenge statistics</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Upcoming" value={s.upcomingContests ?? 0} />
            <Row label="Running" value={s.activeContests ?? 0} />
            <Row label="Ended" value={s.endedContests ?? 0} />
            <Row label="Cancelled" value={s.cancelledContests ?? 0} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Revenue statistics</CardTitle></CardHeader>
          <CardContent>
            <EmptyState title="No revenue data" description="No payment integration exists yet. Revenue statistics will appear here when payment functionality is added." />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, accent }) {
  return (
    <Card>
      <CardContent className="px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-sub">{label}</p>
            <p className="mt-1 text-2xl font-bold leading-tight text-text-h">{value}</p>
          </div>
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${accent}`}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }) {
  return <div className="flex justify-between"><span className="text-text/70">{label}</span><span className="font-semibold text-text-h">{value}</span></div>;
}

import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Badge } from "../../components/common/Badge";
import { useAuth } from "../../context/AuthContext";

export default function AdminSettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-h">Admin settings</h1>
        <p className="text-sm text-text">Admin profile and security notes</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Admin profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full name" defaultValue={user?.fullName || ""} readOnly />
            <Input label="Username" defaultValue={user?.username || ""} readOnly />
          </div>
          <Input label="Email" defaultValue={user?.email || ""} readOnly />
          <div className="flex items-center gap-2 flex-wrap">
            {(user?.roles || ["ROLE_ADMIN"]).map((r) => <Badge key={r} variant="accepted">{r}</Badge>)}
          </div>
          <p className="text-xs text-quiet">Profile editing for your own account is on <a href="/settings" className="text-accent hover:underline">Settings</a>. Admin-only changes here aren't supported by the backend.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Security</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="flex items-center justify-between rounded-lg border border-border p-3">
            <span className="text-text-h">Admin authorization for all /api/admin/** endpoints</span>
            <span className="text-success font-medium">Enforced</span>
          </p>
          <p className="text-xs text-quiet">Spring Security requires role <code>ROLE_ADMIN</code>; hiding navigation is not the security boundary. No platform-wide settings endpoint exists.</p>
        </CardContent>
      </Card>
    </div>
  );
}

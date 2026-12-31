"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { authAdmin, usersAdmin, type Row } from "@/lib/api/admin";

/**
 * MFA & session (PDF #4, #87, #284–285, #388, #406–407):
 * signed-in user + admin session inspection, TOTP enrollment for the
 * signed-in user, and per-user MFA requirement assignment.
 */
export default function MfaPage() {
  const toast = useToast();
  const { user } = useAuth();
  const [me, setMe] = React.useState<Record<string, unknown> | null>(null);
  const [session, setSession] = React.useState<unknown>(null);
  const [manualSecret, setManualSecret] = React.useState<string | null>(null);
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const [targetUserId, setTargetUserId] = React.useState("");
  const [mfaRequired, setMfaRequired] = React.useState(true);

  const loadSession = React.useCallback(async () => {
    try {
      const [meData, sessionData] = await Promise.all([
        authAdmin.me().catch(() => null),
        authAdmin.adminSession().catch(() => null),
      ]);
      setMe((meData as Row | null) ?? null);
      setSession(sessionData);
    } catch {
      // Session info is best-effort; the cookie session in context still works.
    }
  }, []);

  React.useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const startSetup = async () => {
    setBusy(true);
    try {
      const body = await authAdmin.mfaSetup();
      const data = (body.data ?? body) as Row;
      const secret = typeof data.manual_secret === "string" ? data.manual_secret : null;
      setManualSecret(secret);
      toast.success("MFA setup initiated. Scan the QR code, then enter the 6-digit code.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "MFA setup failed.");
    } finally {
      setBusy(false);
    }
  };

  const verifySetup = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      toast.error("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    try {
      await authAdmin.mfaVerifySetup(code.trim());
      toast.success("MFA enabled successfully.");
      setManualSecret(null);
      setCode("");
      void loadSession();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const saveAssignment = async () => {
    const id = Number(targetUserId);
    if (!id) {
      toast.error("Enter a numeric user ID.");
      return;
    }
    setBusy(true);
    try {
      await usersAdmin.patchMfaAssignment(id, mfaRequired);
      toast.success(mfaRequired ? "MFA is now required for this user." : "MFA requirement removed for this user.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Assignment update failed.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async (admin: boolean) => {
    try {
      if (admin) await authAdmin.adminLogout();
      else await authAdmin.logout();
    } catch {
      // Local cookie clearing is handled by the BFF logout route as well.
    }
    window.location.href = "/admin-login";
  };

  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">MFA &amp; Sessions</h1>
          <p className="truncate text-xs text-foreground-muted">Two-factor enrollment, your session and MFA requirements</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <h2 className="font-semibold text-primary">Your session</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">Signed in as</dt>
              <dd className="font-medium">{me?.name ? String(me.name) : (user?.name ?? "—")}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">Email</dt>
              <dd className="font-medium">{me?.email ? String(me.email) : (user?.email ?? "—")}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">Tenant ID</dt>
              <dd className="font-medium">{String(me?.tenant_id ?? user?.tenant_id ?? "—")}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">Super admin</dt>
              <dd className="font-medium">{me?.is_super_admin === true ? "Yes" : "No"}</dd>
            </div>
          </dl>
          {session !== null && (
            <pre className="max-h-40 overflow-auto rounded-md bg-surface-muted p-3 text-xs">{JSON.stringify(session, null, 2)}</pre>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void signOut(true)}>
              Sign out of admin session
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void signOut(false)}>
              Sign out
            </Button>
          </div>
        </section>

        <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <h2 className="font-semibold text-primary">Enroll authenticator (TOTP)</h2>
          <p className="text-sm text-foreground-muted">
            Start setup, add the manual secret to your authenticator app, then confirm with a 6-digit code.
          </p>
          <Button variant="outline" onClick={() => void startSetup()} loading={busy}>
            Start MFA setup
          </Button>
          {manualSecret && (
            <div className="space-y-3 rounded-md bg-surface-muted p-3">
              <p className="text-xs text-foreground-muted">Manual secret (enter this in your authenticator app):</p>
              <Input value={manualSecret} readOnly className="font-mono text-xs" />
              <div className="flex items-end gap-2">
                <label className="flex-1 space-y-1.5">
                  <span className="text-sm font-medium">6-digit code</span>
                  <Input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} placeholder="123456" />
                </label>
                <Button onClick={() => void verifySetup()} loading={busy}>
                  Verify &amp; enable
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
        <div>
          <h2 className="font-semibold text-primary">Require MFA for a user</h2>
          <p className="text-sm text-foreground-muted">Patch a user’s MFA assignment (PDF #388).</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1.5">
            <span className="text-sm font-medium">User ID</span>
            <Input type="number" value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} className="w-40" />
          </label>
          <Switch checked={mfaRequired} onChange={setMfaRequired} label="MFA required" />
          <Button onClick={() => void saveAssignment()} loading={busy}>
            Save assignment
          </Button>
        </div>
      </section>
    </DashboardLayout>
  );
}

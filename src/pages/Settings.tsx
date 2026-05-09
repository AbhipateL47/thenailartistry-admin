import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import apiClient from "@/api/client";
import { AxiosError } from "axios";
import { toast } from "@/shared/utils/toast";

interface ChangePasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const defaultForm: ChangePasswordForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export default function Settings() {
  const [form, setForm] = useState<ChangePasswordForm>(defaultForm);
  const [show, setShow] = useState({ current: false, new: false, confirm: false });
  const [error, setError] = useState("");

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const res = await apiClient.post("/api/v1/admin/auth/change-password", data);
      if (!res.data.success) throw new Error(res.data.message || "Failed to change password");
      return res.data;
    },
    onSuccess: () => {
      toast.success("Password changed successfully");
      setForm(defaultForm);
      setError("");
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof AxiosError
          ? err.response?.data?.message || err.message || "Failed to change password"
          : "Failed to change password";
      setError(msg);
      toast.error(msg);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      setError("All fields are required");
      return;
    }
    if (form.newPassword.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    if (form.currentPassword === form.newPassword) {
      setError("New password must be different from your current password");
      return;
    }

    await changePasswordMutation.mutateAsync({
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
    });
  };

  const field = (
    id: keyof ChangePasswordForm,
    label: string,
    showKey: keyof typeof show
  ) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id={id}
          type={show[showKey] ? "text" : "password"}
          value={form[id]}
          onChange={(e) => setForm({ ...form, [id]: e.target.value })}
          className="pl-10 pr-10"
          placeholder="••••••••"
          disabled={changePasswordMutation.isPending}
          minLength={id !== "currentPassword" ? 6 : undefined}
        />
        <button
          type="button"
          onClick={() => setShow({ ...show, [showKey]: !show[showKey] })}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          tabIndex={-1}
        >
          {show[showKey] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <nav className="text-sm text-muted-foreground mb-2">
          <span>Home</span>
          <span className="mx-2">/</span>
          <span className="text-foreground">Settings</span>
        </nav>
        <h1 className="text-3xl font-semibold">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and security preferences</p>
      </div>

      {/* Change Password */}
      <Card className="max-w-lg">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <CardTitle>Change Password</CardTitle>
          </div>
          <CardDescription>
            Update your admin password. You'll stay logged in after changing it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 text-sm text-destructive bg-destructive/10 rounded-md">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {field("currentPassword", "Current Password", "current")}
            {field("newPassword", "New Password", "new")}
            <p className="text-xs text-muted-foreground -mt-1">At least 6 characters</p>
            {field("confirmPassword", "Confirm New Password", "confirm")}

            <Button
              type="submit"
              className="w-full"
              disabled={changePasswordMutation.isPending}
            >
              {changePasswordMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {changePasswordMutation.isPending ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

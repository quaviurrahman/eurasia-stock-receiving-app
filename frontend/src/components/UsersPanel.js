import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { KeyRound, Pencil, UserPlus } from "lucide-react";
import { FormDialog } from "@/components/FormDialog";

const NAME_EMAIL = [
  { key: "name", label: "Name", placeholder: "Full name" },
  { key: "email", label: "Email", type: "email", placeholder: "name@company.com" },
];
const PASSWORD = { key: "password", label: "Password", type: "password", placeholder: "At least 8 characters" };

export const UsersPanel = () => {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [dialog, setDialog] = useState(null); // { mode: "add" | "edit" | "password", user }

  const load = async () => setUsers((await api.get("/admin-users")).data);
  useEffect(() => {
    load();
  }, []);

  const close = (open) => !open && setDialog(null);

  const submit = async (values) => {
    const { mode, user } = dialog;
    if (mode === "password") {
      if (values.password !== values.confirm) throw new Error("Passwords do not match");
      await api.post(`/admin-users/${user.id}/password`, { password: values.password });
      toast.success(`Password reset for ${user.name}`);
      return;
    }
    if (mode === "add") {
      await api.post("/admin-users", { name: values.name, email: values.email, password: values.password });
      toast.success("Admin user added");
    } else {
      await api.patch(`/admin-users/${user.id}`, { name: values.name, email: values.email });
      toast.success("User updated");
    }
    load();
  };

  const config = {
    add: { title: "Add admin user", fields: [...NAME_EMAIL, PASSWORD], submitLabel: "Add user" },
    edit: { title: "Edit user", fields: NAME_EMAIL, submitLabel: "Save" },
    password: {
      title: `Reset password${dialog?.user ? ` · ${dialog.user.name}` : ""}`,
      fields: [{ ...PASSWORD, label: "New password" }, { key: "confirm", label: "Confirm password", type: "password" }],
      submitLabel: "Reset password",
    },
  }[dialog?.mode || "add"];

  return (
    <Card className="rounded-sm border-border p-5" data-testid="users-panel">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-head font-bold text-lg">Admin users</h3>
          <p className="text-sm text-muted-foreground">Admins sign in with email and password and can use every page.</p>
        </div>
        <Button onClick={() => setDialog({ mode: "add" })} className="h-11 rounded-sm bg-accent text-accent-foreground hover:bg-accent/90" data-testid="users-add-btn">
          <UserPlus size={16} className="mr-2" /> Add admin
        </Button>
      </div>
      <div className="space-y-2">
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between gap-3 border border-border rounded-sm px-3 py-2 min-h-11" data-testid={`users-item-${u.id}`}>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                {u.name || "—"}
                {u.id === me?.id && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
              </p>
              <p className="text-xs text-muted-foreground truncate" data-testid={`users-email-${u.id}`}>{u.email}</p>
            </div>
            <div className="flex gap-1 shrink-0">
              <Button variant="outline" size="sm" className="rounded-sm" onClick={() => setDialog({ mode: "edit", user: u })} data-testid={`users-edit-${u.id}`}>
                <Pencil size={14} className="mr-1" /> Edit
              </Button>
              <Button variant="outline" size="sm" className="rounded-sm" onClick={() => setDialog({ mode: "password", user: u })} data-testid={`users-reset-password-${u.id}`}>
                <KeyRound size={14} className="mr-1" /> Reset password
              </Button>
            </div>
          </div>
        ))}
      </div>
      <FormDialog
        open={!!dialog}
        onOpenChange={close}
        title={config.title}
        fields={config.fields}
        initial={dialog?.mode === "edit" ? { name: dialog.user.name, email: dialog.user.email } : null}
        submitLabel={config.submitLabel}
        onSubmit={submit}
        testid={`users-${dialog?.mode || "add"}`}
      />
    </Card>
  );
};

import { useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { FormDialog } from "@/components/FormDialog";

const PIN_FIELD = { key: "pin", label: "New PIN", type: "password", inputMode: "numeric", placeholder: "4 to 8 digits" };

export const StaffPanel = ({ items, onChanged }) => {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [dialog, setDialog] = useState(null); // { mode: "edit" | "pin", staff }

  const add = async () => {
    if (!name.trim() || !pin.trim()) return toast.error("Name and PIN required");
    try {
      await api.post("/staff", { name: name.trim(), pin: pin.trim() });
      toast.success("Staff added");
      setName("");
      setPin("");
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail) || e.message);
    }
  };

  const remove = async (s) => {
    if (!window.confirm(`Remove ${s.name}? They will no longer be able to sign in.`)) return;
    await api.delete(`/staff/${s.id}`);
    toast.success("Staff removed");
    onChanged();
  };

  const submit = async (values) => {
    const { mode, staff } = dialog;
    if (mode === "pin") {
      if (values.pin !== values.confirm) throw new Error("PINs do not match");
      await api.post(`/staff/${staff.id}/pin`, { pin: (values.pin || "").trim() });
      toast.success(`PIN reset for ${staff.name}`);
    } else {
      await api.patch(`/staff/${staff.id}`, { name: (values.name || "").trim() });
      toast.success("Staff updated");
      onChanged();
    }
  };

  return (
    <Card className="rounded-sm border-border p-5" data-testid="staff-panel">
      <h3 className="font-head font-bold text-lg">Staff PINs</h3>
      <p className="text-sm text-muted-foreground mb-4">Staff sign in with their PIN only, so each PIN must be unique. PINs are never shown.</p>
      <div className="space-y-2 mb-4">
        {items.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
        {items.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-3 border border-border rounded-sm px-3 py-2 min-h-11" data-testid={`staff-item-${s.id}`}>
            <span className="text-sm font-medium truncate">
              {s.name} <span className="text-muted-foreground"> · PIN ••••</span>
            </span>
            <div className="flex gap-1 shrink-0">
              <Button variant="outline" size="sm" className="rounded-sm" onClick={() => setDialog({ mode: "edit", staff: s })} data-testid={`staff-edit-${s.id}`}>
                <Pencil size={14} className="mr-1" /> Edit
              </Button>
              <Button variant="outline" size="sm" className="rounded-sm" onClick={() => setDialog({ mode: "pin", staff: s })} data-testid={`staff-reset-pin-${s.id}`}>
                <KeyRound size={14} className="mr-1" /> Reset PIN
              </Button>
              <button onClick={() => remove(s)} className="text-destructive hover:bg-destructive/10 rounded-sm w-8 h-8 flex items-center justify-center" data-testid={`staff-delete-${s.id}`}>
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Staff name" className="h-11 rounded-sm" data-testid="staff-name-input" />
        <Input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN" inputMode="numeric" className="h-11 rounded-sm w-28 tnum" data-testid="staff-pin-input" />
        <Button onClick={add} className="h-11 rounded-sm bg-accent text-accent-foreground hover:bg-accent/90" data-testid="staff-add-btn">
          <Plus size={16} />
        </Button>
      </div>
      <FormDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialog?.mode === "pin" ? `Reset PIN · ${dialog.staff.name}` : "Edit staff member"}
        fields={dialog?.mode === "pin" ? [PIN_FIELD, { ...PIN_FIELD, key: "confirm", label: "Confirm PIN" }] : [{ key: "name", label: "Name" }]}
        initial={dialog?.mode === "edit" ? { name: dialog.staff.name } : null}
        submitLabel={dialog?.mode === "pin" ? "Reset PIN" : "Save"}
        onSubmit={submit}
        testid={`staff-${dialog?.mode || "edit"}`}
      />
    </Card>
  );
};

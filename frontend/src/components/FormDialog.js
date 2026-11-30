import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { formatApiErrorDetail } from "@/lib/api";

// fields: [{ key, label, type, placeholder, inputMode }]
export const FormDialog = ({ open, onOpenChange, title, fields, initial, submitLabel, onSubmit, testid }) => {
  const [values, setValues] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(initial || {});
      setError("");
    }
  }, [open, initial]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-sm sm:max-w-md" data-testid={`${testid}-dialog`}>
        <DialogHeader>
          <DialogTitle className="font-head">{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`${testid}-${f.key}`}>{f.label}</Label>
              <Input
                id={`${testid}-${f.key}`}
                type={f.type || "text"}
                inputMode={f.inputMode}
                placeholder={f.placeholder}
                autoComplete={f.type === "password" ? "new-password" : "off"}
                value={values[f.key] || ""}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                className="h-11 rounded-sm"
                data-testid={`${testid}-${f.key}-input`}
              />
            </div>
          ))}
          {error && (
            <p className="text-sm text-destructive" data-testid={`${testid}-error`}>
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={saving} className="h-11 rounded-sm bg-accent text-accent-foreground hover:bg-accent/90" data-testid={`${testid}-submit-btn`}>
              {saving ? <Loader2 className="animate-spin" size={16} /> : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

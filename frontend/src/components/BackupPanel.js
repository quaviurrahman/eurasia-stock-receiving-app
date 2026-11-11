import { useRef, useState } from "react";
import JSZip from "jszip";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { DatabaseBackup, Download, Upload } from "lucide-react";

const saveBlob = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

const buildBackup = async (onProgress) => {
  const { data: manifest } = await api.get("/admin/backup/manifest");
  const names = Object.keys(manifest.collections);
  const total = names.length + manifest.files.length;
  let done = 0;
  const tick = (label) => onProgress({ done: ++done, total, label });
  const zip = new JSZip();
  for (const name of names) {
    const { data } = await api.get(`/admin/backup/collection/${name}`, { responseType: "text", transformResponse: (r) => r });
    zip.file(`db/${name}.json`, data);
    tick(`Records: ${name}`);
  }
  const missing = [];
  const queue = [...manifest.files];
  const worker = async () => {
    while (queue.length) {
      const path = queue.shift();
      try {
        const { data } = await api.get(`/files/${path}`, { responseType: "arraybuffer" });
        zip.file(`files/${path}`, data);
      } catch {
        missing.push(path);
      }
      tick("Photos & signatures");
    }
  };
  await Promise.all([1, 2, 3, 4].map(worker));
  zip.file("manifest.json", JSON.stringify({ createdAt: new Date().toISOString(), collections: names, missingFiles: missing }));
  onProgress({ done, total, label: "Compressing…" });
  return { blob: await zip.generateAsync({ type: "blob", compression: "DEFLATE" }), missing };
};

export const BackupPanel = () => {
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState(null);
  const fileRef = useRef(null);

  const download = async () => {
    setBusy("backup");
    try {
      const { blob, missing } = await buildBackup(setProgress);
      const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
      saveBlob(blob, `eurasia-backup-${stamp}.zip`);
      if (missing.length) toast.warning(`Backup downloaded, but ${missing.length} file(s) could not be read`);
      else toast.success("Backup downloaded");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Backup failed");
    } finally {
      setBusy("");
      setProgress(null);
    }
  };

  const restore = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const typed = window.prompt(`This REPLACES all data on this server with "${file.name}". Type RESTORE to continue.`);
    if (typed !== "RESTORE") return;
    setBusy("restore");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.post("/admin/restore", fd, { timeout: 0 });
      const total = Object.values(data.collections).reduce((a, b) => a + b, 0);
      toast.success(`Restored ${total} records and ${data.files} files. Please sign in again.`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Restore failed");
    } finally {
      setBusy("");
    }
  };

  return (
    <Card className="rounded-sm border-border p-5" data-testid="backup-panel">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-secondary rounded-sm flex items-center justify-center">
          <DatabaseBackup size={20} />
        </div>
        <div>
          <h3 className="font-head font-bold text-lg">Full backup & restore</h3>
          <p className="text-sm text-muted-foreground">
            One zip with every record plus photos and signatures. Use it to move data to your local server.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={download} disabled={!!busy} className="h-11 rounded-sm" data-testid="backup-download-btn">
          <Download size={16} className="mr-2" /> {busy === "backup" ? "Preparing…" : "Download full backup"}
        </Button>
        <input ref={fileRef} type="file" accept=".zip" className="hidden" onChange={restore} data-testid="backup-restore-input" />
        <Button onClick={() => fileRef.current?.click()} disabled={!!busy} className="h-11 rounded-sm bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="backup-restore-btn">
          <Upload size={16} className="mr-2" /> {busy === "restore" ? "Restoring…" : "Restore from backup"}
        </Button>
      </div>
      {progress && (
        <div className="mt-4" data-testid="backup-progress">
          <Progress value={(progress.done / progress.total) * 100} className="h-2 rounded-sm" />
          <p className="text-xs text-muted-foreground mt-1 tnum">
            {progress.label} · {progress.done}/{progress.total}
          </p>
        </div>
      )}
    </Card>
  );
};

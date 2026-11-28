import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { resolveImage, type LevelData } from "@/lib/levels";
import { adminDeleteLevel, adminListLevels, adminMoveLevel } from "@/lib/levels.functions";
import { cn } from "@/lib/utils";
import { LevelEditor } from "./LevelEditor";

export function LevelManager({ password }: { password: string }) {
  const list = useServerFn(adminListLevels);
  const remove = useServerFn(adminDeleteLevel);
  const moveFn = useServerFn(adminMoveLevel);
  const queryClient = useQueryClient();
  const [levels, setLevels] = useState<LevelData[] | null>(null);
  const [editing, setEditing] = useState<LevelData | "new" | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<LevelData | null>(null);

  const load = useCallback(async () => {
    const r = await list({ data: { password } });
    if (r.ok) setLevels(r.levels);
    else toast.error(r.error);
  }, [list, password]);

  useEffect(() => {
    void load();
  }, [load]);

  const changed = async () => {
    await load();
    void queryClient.invalidateQueries({ queryKey: ["levels"] });
  };

  const move = async (id: number, dir: -1 | 1) => {
    setBusy(id);
    const r = await moveFn({ data: { password, id, dir } });
    if (!r.ok) toast.error(r.error);
    await changed();
    setBusy(null);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const id = toDelete.id;
    setToDelete(null);
    setBusy(id);
    const r = await remove({ data: { password, id } });
    if (r.ok) toast.success("Level dihapus.");
    else toast.error(r.error);
    await changed();
    setBusy(null);
  };

  if (editing) {
    return (
      <LevelEditor
        key={editing === "new" ? "new" : editing.id}
        password={password}
        initial={editing === "new" ? null : editing}
        onCancel={() => setEditing(null)}
        onSaved={async () => {
          setEditing(null);
          await changed();
        }}
      />
    );
  }

  if (!levels) {
    return (
      <div className="grid place-items-center py-16">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  let mapNo = 0;
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold">Kelola Level</h2>
          <p className="text-sm text-muted-foreground">Urutan di sini = urutan di peta. Draf tidak terlihat oleh pelajar.</p>
        </div>
        <Button variant="hero" size="lg" onClick={() => setEditing("new")}>
          <Plus /> Buat Level Baru
        </Button>
      </div>

      <ol className="space-y-3">
        {levels.map((l, i) => {
          if (l.published) mapNo += 1;
          return (
            <li key={l.id} className={cn("card-ink flex flex-wrap items-center gap-3 p-3", !l.published && "border-dashed")}>
              <img src={resolveImage(l.image)} alt="" className="size-16 shrink-0 rounded-xl border-2 border-ink object-cover" loading="lazy" />
              <div className="min-w-0 flex-1 basis-40">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                  {l.published ? (
                    <span className="inline-flex items-center gap-1 text-primary"><Eye className="size-3.5" /> Level {mapNo}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-muted-foreground"><EyeOff className="size-3.5" /> Draf</span>
                  )}
                </p>
                <p className="truncate font-bold">{l.title || "(tanpa judul)"}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {l.vocab.length} mufrodat · {l.dialog.length} baris hiwar
                </p>
              </div>
              <div className="flex w-full items-center justify-end gap-1 border-t border-border pt-2 sm:w-auto sm:border-0 sm:pt-0">
                <Button variant="ghost" size="icon" aria-label={`Naikkan ${l.title}`} disabled={i === 0 || busy !== null} onClick={() => void move(l.id, -1)}>
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Turunkan ${l.title}`} disabled={i === levels.length - 1 || busy !== null} onClick={() => void move(l.id, 1)}>
                  <ArrowDown />
                </Button>
                <Button variant="sticker" size="sm" onClick={() => setEditing(l)} disabled={busy !== null}>
                  {busy === l.id ? <Loader2 className="animate-spin" /> : <Pencil />} Edit
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Hapus ${l.title}`} onClick={() => setToDelete(l)} disabled={busy !== null}>
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
      {levels.length === 0 && <p className="card-ink p-8 text-center text-muted-foreground">Belum ada level. Buat level pertama!</p>}

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus level "{toDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              Level ini akan hilang dari peta. Poin pelajar yang sudah didapat tetap ada. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDelete()}>Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

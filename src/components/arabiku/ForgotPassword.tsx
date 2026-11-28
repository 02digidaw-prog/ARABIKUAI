import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { getSecurityQuestion, resetPasswordWithAnswer, type SessionPlayer } from "@/lib/players.functions";
import { normalizeName } from "@/lib/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./PasswordInput";

const field = "h-12 rounded-xl border-2 border-ink text-base";

/** "Lupa kata sandi" flow: name -> security question -> new password. */
export function ForgotPassword({
  initialName,
  onBack,
  onSuccess,
}: {
  initialName: string;
  onBack: () => void;
  onSuccess: (token: string, player: SessionPlayer) => void;
}) {
  const askQuestion = useServerFn(getSecurityQuestion);
  const reset = useServerFn(resetPasswordWithAnswer);
  const [name, setName] = useState(initialName);
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const findAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeName(name);
    if (clean.length < 2) return setError("Masukkan nama penggunamu.");
    void run(async () => {
      const r = await askQuestion({ data: { name: clean } });
      if (!r.ok) return setError(r.error);
      setQuestion(r.question);
    });
  };

  const saveNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return setError("Jawab pertanyaan keamanan dulu.");
    if (password.length < 6) return setError("Kata sandi baru minimal 6 karakter.");
    if (password !== confirm) return setError("Ulangi kata sandi belum sama.");
    void run(async () => {
      const r = await reset({ data: { name: normalizeName(name), answer, password } });
      if (!r.ok) return setError(r.error);
      onSuccess(r.token, r.player);
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">Lupa kata sandi</h2>
        <p className="text-sm text-muted-foreground">
          {question ? "Jawab pertanyaan keamananmu, lalu buat kata sandi baru." : "Masukkan nama penggunamu terlebih dahulu."}
        </p>
      </div>
      {!question ? (
        <form onSubmit={findAccount} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="forgot-name" className="font-semibold">Nama Pengguna</Label>
            <Input id="forgot-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className={field} />
          </div>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" variant="hero" size="xl" className="w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Lanjut
          </Button>
        </form>
      ) : (
        <form onSubmit={saveNew} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="forgot-answer" className="font-semibold">{question}</Label>
            <Input id="forgot-answer" value={answer} maxLength={60} onChange={(e) => setAnswer(e.target.value)} className={field} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="forgot-pass" className="font-semibold">Kata Sandi Baru</Label>
            <PasswordInput id="forgot-pass" autoComplete="new-password" placeholder="Minimal 6 karakter" value={password} maxLength={100} onChange={(e) => setPassword(e.target.value)} className={field} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="forgot-confirm" className="font-semibold">Ulangi Kata Sandi Baru</Label>
            <PasswordInput id="forgot-confirm" autoComplete="new-password" value={confirm} maxLength={100} onChange={(e) => setConfirm(e.target.value)} className={field} />
          </div>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" variant="hero" size="xl" className="w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Simpan & Masuk
          </Button>
        </form>
      )}
      <p className="text-center text-xs text-muted-foreground">
        Lupa jawabannya juga? Minta pengelola mereset kata sandimu.
      </p>
      <button type="button" onClick={onBack} className="w-full text-center text-sm font-bold text-primary underline underline-offset-4">
        Kembali ke Masuk
      </button>
    </div>
  );
}

import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Layers, Loader2, Trophy } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { loginPlayer, registerPlayer } from "@/lib/players.functions";
import { startSession } from "@/lib/player-store";
import { normalizeName, SECURITY_QUESTIONS } from "@/lib/account";
import { ForgotPassword } from "@/components/arabiku/ForgotPassword";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/arabiku/AppHeader";
import { PasswordInput } from "@/components/arabiku/PasswordInput";
import { useGame } from "@/hooks/use-game";
import kampusImg from "@/assets/level-kampus.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Arabiku AI — Masuk & Mulai Petualangan Bahasa Arab" },
      {
        name: "description",
        content:
          "Daftar atau masuk dan mulai petualangan belajar Bahasa Arab: dari kampus, kelas, kantin, jalan, hingga rumah.",
      },
      { property: "og:title", content: "Arabiku AI — Masuk & Mulai Petualangan Bahasa Arab" },
      {
        property: "og:description",
        content: "Belajar Bahasa Arab ala game petualangan dengan 5 level seru.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { player } = useGame();
  const navigate = useNavigate();
  const register = useServerFn(registerPlayer);
  const login = useServerFn(loginPlayer);
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [forgot, setForgot] = useState(false);
  const [question, setQuestion] = useState<(typeof SECURITY_QUESTIONS)[number]>(SECURITY_QUESTIONS[0]);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (player) navigate({ to: "/peta", replace: true });
  }, [player, navigate]);

  const switchMode = (m: "masuk" | "daftar") => {
    setMode(m);
    setError(null);
    setConfirm("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeName(name);
    if (clean.length < 2) return setError("Nama minimal 2 huruf.");
    if (clean.length > 40) return setError("Nama maksimal 40 huruf.");
    if (mode === "daftar") {
      if (password.length < 6) return setError("Kata sandi minimal 6 karakter.");
      if (password !== confirm) return setError("Ulangi kata sandi belum sama.");
      if (answer.trim().length < 2) return setError("Isi jawaban pertanyaan keamanan (minimal 2 huruf).");
    } else if (!password) return setError("Masukkan kata sandi.");
    setBusy(true);
    try {
      const r =
        mode === "daftar"
          ? await register({ data: { name: clean, password, question, answer } })
          : await login({ data: { name: clean, password } });
      if (!r.ok) return setError(r.error);
      startSession(r.token, r.player);
      navigate({ to: "/peta" });
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      <section className="relative hidden overflow-hidden border-r-2 border-ink lg:block">
        <img
          src={kampusImg}
          alt="Ilustrasi kampus bernuansa hijau"
          width={1536}
          height={1024}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 space-y-4 p-12 text-ink-foreground">
          <p dir="rtl" className="font-arabic text-6xl leading-tight">
            تَعَلَّمِ الْعَرَبِيَّةَ
          </p>
          <p className="max-w-md text-lg text-ink-foreground/85">
            Lima tempat, satu petualangan. Kuasai kosakata harian Bahasa Arab langkah demi langkah.
          </p>
        </div>
      </section>

      <section className="relative flex flex-col justify-center bg-pattern px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <Logo />
          <div className="space-y-3">
            <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl">
              Petualangan belajar <span className="text-primary">Bahasa Arab</span> dimulai di sini.
            </h1>
            <p className="text-muted-foreground">
              Daftar dengan nama dan kata sandi. Progresmu tersimpan dan bisa dibuka dari perangkat mana saja.
            </p>
          </div>

          <div className="card-ink space-y-5 p-6">
            {forgot ? (
              <ForgotPassword
                initialName={name}
                onBack={() => setForgot(false)}
                onSuccess={(token, p) => {
                  startSession(token, p);
                  navigate({ to: "/peta" });
                }}
              />
            ) : (
            <>
            <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl border-2 border-ink bg-muted p-1">
              {(["masuk", "daftar"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={
                    "rounded-lg py-2 text-sm font-bold transition-colors " +
                    (mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground")
                  }
                >
                  {m === "masuk" ? "Masuk" : "Daftar"}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="font-semibold">Nama Pengguna</Label>
                <Input
                  id="name"
                  autoComplete="username"
                  placeholder="mis. Ahmad Fauzi"
                  value={name}
                  maxLength={40}
                  onChange={(e) => { setName(e.target.value); setError(null); }}
                  className="h-12 rounded-xl border-2 border-ink text-base"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="font-semibold">Kata Sandi</Label>
                <PasswordInput
                  id="password"
                  autoComplete={mode === "daftar" ? "new-password" : "current-password"}
                  placeholder={mode === "daftar" ? "Minimal 6 karakter" : "Kata sandimu"}
                  value={password}
                  maxLength={100}
                  onChange={(e) => { setPassword(e.target.value); setError(null); }}
                  className="h-12 rounded-xl border-2 border-ink text-base"
                />
              </div>
              {mode === "daftar" && (
                <div className="space-y-2">
                  <Label htmlFor="confirm" className="font-semibold">Ulangi Kata Sandi</Label>
                  <PasswordInput
                    id="confirm"
                    autoComplete="new-password"
                    value={confirm}
                    maxLength={100}
                    onChange={(e) => { setConfirm(e.target.value); setError(null); }}
                    className="h-12 rounded-xl border-2 border-ink text-base"
                  />
                </div>
              )}
              {mode === "daftar" && (
                <div className="space-y-2 rounded-xl border-2 border-dashed border-border p-3">
                  <Label htmlFor="question" className="font-semibold">Pertanyaan Keamanan</Label>
                  <select
                    id="question"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value as typeof question)}
                    className="h-12 w-full rounded-xl border-2 border-ink bg-background px-3 text-base"
                  >
                    {SECURITY_QUESTIONS.map((q) => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </select>
                  <Input
                    id="answer"
                    aria-label="Jawaban pertanyaan keamanan"
                    placeholder="Jawabanmu"
                    value={answer}
                    maxLength={60}
                    onChange={(e) => { setAnswer(e.target.value); setError(null); }}
                    className="h-12 rounded-xl border-2 border-ink text-base"
                  />
                  <p className="text-xs text-muted-foreground">Dipakai kalau kamu lupa kata sandi. Ingat baik-baik ya!</p>
                </div>
              )}
              {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
              {mode === "masuk" && (
                <button type="button" onClick={() => { setForgot(true); setError(null); }} className="text-sm font-semibold text-primary underline underline-offset-4">
                  Lupa kata sandi?
                </button>
              )}
              <Button type="submit" variant="hero" size="xl" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : null}
                {mode === "daftar" ? "Daftar & Mulai Petualangan" : "Masuk"} {!busy && <ArrowRight />}
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground">
              {mode === "masuk" ? "Belum punya akun? " : "Sudah punya akun? "}
              <button type="button" onClick={() => switchMode(mode === "masuk" ? "daftar" : "masuk")} className="font-bold text-primary underline underline-offset-4">
                {mode === "masuk" ? "Daftar di sini" : "Masuk di sini"}
              </button>
            </p>
            </>
            )}
          </div>

          <ul className="grid grid-cols-3 gap-3 text-center text-xs font-semibold">
            {[
              { icon: BookOpen, label: "5 Level Materi" },
              { icon: Layers, label: "Flashcard Interaktif" },
              { icon: Trophy, label: "Kuis & Poin" },
            ].map(({ icon: Icon, label }) => (
              <li key={label} className="rounded-2xl border-2 border-border bg-card p-3">
                <Icon className="mx-auto mb-1.5 size-5 text-primary" />
                {label}
              </li>
            ))}
          </ul>

          <p className="text-center text-xs text-muted-foreground">
            <Link to="/pemilik" className="underline underline-offset-4 hover:text-foreground">
              Masuk ke Ruang Pengelola
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

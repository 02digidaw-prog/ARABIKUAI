import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  Lightbulb,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SpeakButton } from "./SpeakButton";
import { type Level } from "@/lib/levels";
import { resolveAvatar } from "@/lib/characters";
import { Input } from "@/components/ui/input";
import { setSamain, useSamain } from "@/lib/samain";
import { speakArabic } from "@/lib/speech";
import {
  PASS_SCORE,
  POINTS,
  quizSize,
  applyFlashcardsDone,
  applyQuizResult,
  applyVocabDone,
  getLevelProgress,
  type Player,
} from "@/lib/progress";
import { buildQuiz, type QuizQuestion } from "@/lib/quiz";
import { cn } from "@/lib/utils";

type StageProps = { level: Level; player: Player; commit: (p: Player) => void };

/* ---------------------------------- Materi --------------------------------- */

export function MateriStage({ level, player, commit, onDone }: StageProps & { onDone: () => void }) {
  const progress = getLevelProgress(player, level.id);

  const finish = () => {
    const { player: next, earned } = applyVocabDone(player, level.id);
    if (earned > 0) {
      commit(next);
      toast.success(`+${earned} poin! Mufrodat selesai dipelajari.`);
    }
    onDone();
  };

  return (
    <div className="space-y-8">
      <section>
        <p className="text-base leading-relaxed text-muted-foreground">{level.intro}</p>
      </section>

      <section className="rounded-2xl bg-ink p-5 text-ink-foreground sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
          <Sparkles className="size-5 text-primary-glow" /> Rekap Hiwar
        </h3>
        <ol className="space-y-3">
          {level.dialog.map((line, i) => (
            <li
              key={i}
              className={cn(
                "flex items-start gap-3",
                line.speaker === "B" && "flex-row-reverse text-right",
              )}
            >
              <img
                src={resolveAvatar(level.characters[line.speaker].avatar, line.speaker)}
                alt={level.characters[line.speaker].name}
                loading="lazy"
                className={cn(
                  "size-10 shrink-0 rounded-full border-2 object-cover object-top",
                  line.speaker === "A" ? "border-primary bg-primary/20" : "border-ink-foreground bg-ink-foreground/20",
                )}
              />
              <div className="min-w-0 flex-1 rounded-xl bg-ink-foreground/5 px-4 py-2.5">
                <p className="text-xs font-bold text-primary-glow">{level.characters[line.speaker].name}</p>
                <p dir="rtl" className="font-arabic text-xl text-right sm:text-2xl">
                  {line.ar}
                </p>
                <p className="mt-1 text-sm text-ink-muted">{line.id}</p>
              </div>
              <SpeakButton text={line.ar} voice={level.characters[line.speaker].voice} tone="dark" className="mt-1" />
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h3 className="mb-4 text-lg font-bold">Daftar Mufrodat</h3>
        <ul className="grid gap-3 sm:grid-cols-2">
          {level.vocab.map((v) => (
            <li
              key={v.ar}
              className="flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-3 transition-colors hover:border-primary"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-2xl">
                {v.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold capitalize">{v.meaning}</p>
                <p className="text-sm text-muted-foreground italic">{v.latin}</p>
              </div>
              <p dir="rtl" className="font-arabic text-2xl">
                {v.ar}
              </p>
              <SpeakButton text={v.ar} />
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col items-center gap-2 pt-2">
        <Button variant="hero" size="xl" onClick={finish}>
          {progress.vocabDone ? "Lanjut ke SAMAIN" : `Saya sudah belajar (+${POINTS.vocab} poin)`}
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------- Flashcards ------------------------------- */

export function FlashcardStage({ level, player, commit, onDone }: StageProps & { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [seen, setSeen] = useState<Set<number>>(() => new Set());
  const done = getLevelProgress(player, level.id).flashDone;
  const card = level.vocab[index]!;
  const samain = useSamain(player.id)[card.ar];
  const total = level.vocab.length;

  const flip = () => {
    setFlipped((f) => !f);
    if (!seen.has(index)) {
      const nextSeen = new Set(seen).add(index);
      setSeen(nextSeen);
      if (nextSeen.size === total) {
        const { player: next, earned } = applyFlashcardsDone(player, level.id);
        if (earned > 0) {
          commit(next);
          toast.success(`+${earned} poin! Semua kartu sudah kamu buka.`);
        }
      }
    }
  };

  const go = (d: number) => {
    setFlipped(false);
    setIndex((i) => (i + d + total) % total);
  };

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">
          Kartu {index + 1} / {total}
        </span>
        <span className="text-muted-foreground">
          {done ? "✓ Selesai" : `Dibuka ${seen.size}/${total} · +${POINTS.flashcards} poin`}
        </span>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={flip}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            flip();
          }
        }}
        aria-label="Balik kartu"
        className="perspective-distant h-80 w-full cursor-pointer outline-none"
      >
        <div
          className={cn(
            "relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] transform-3d",
            flipped && "rotate-y-180",
          )}
        >
          <div className="card-ink absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 backface-hidden">
            <span className="absolute left-4 top-4 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
              Level {level.number}
            </span>
            <div className="absolute right-4 top-4">
              <SpeakButton text={card.ar} />
            </div>
            <p dir="rtl" className="font-arabic text-6xl">
              {card.ar}
            </p>
            <p className="text-lg italic text-muted-foreground">{card.latin}</p>
            <p className="absolute bottom-4 text-xs text-muted-foreground">Ketuk untuk melihat arti</p>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-ink bg-gradient-primary p-6 text-primary-foreground shadow-[6px_6px_0_0_var(--ink)] backface-hidden rotate-y-180">
            <span className="text-7xl drop-shadow">{card.emoji}</span>
            <p className="text-3xl font-extrabold capitalize">{card.meaning}</p>
            <p dir="rtl" className="font-arabic text-2xl opacity-90">
              {card.ar}
            </p>
            <p className="mt-1 rounded-xl border-2 border-ink bg-card px-3 py-1.5 text-center text-sm text-foreground">
              💡 {samain ? `SAMAIN-mu: ${samain}` : "Belum pilih kata mirip di SAMAIN"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button variant="sticker" size="lg" onClick={() => go(-1)} aria-label="Kartu sebelumnya">
          <ChevronLeft /> Sebelumnya
        </Button>
        <Button variant="sticker" size="lg" onClick={() => go(1)} aria-label="Kartu berikutnya">
          Berikutnya <ChevronRight />
        </Button>
      </div>
      <div className="flex justify-center">
        <Button variant="hero" size="xl" onClick={onDone}>
          Lanjut ke Kuis <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------ Hiwar Interaktif --------------------------- */

/** Distractor replies taken from other levels' dialogs (and this level's other lines). */
function replyChoices(level: Level, allLevels: Level[], lineIndex: number) {
  const right = level.dialog[lineIndex]!;
  const others = allLevels.filter((l) => l.id !== level.id).flatMap((l) => l.dialog.filter((d) => d.speaker === right.speaker));
  const own = level.dialog.filter((d) => d !== right);
  const pool = (others.length >= 2 ? others : [...others, ...own]).filter((d) => d.ar !== right.ar);
  const wrong = [...pool].sort(() => Math.random() - 0.5).slice(0, 2);
  return [right, ...wrong].sort(() => Math.random() - 0.5).map((d) => ({ ...d, correct: d === right }));
}

export function StoryStage(props: StageProps & { onDone: () => void; allLevels: Level[] }) {
  const { level, allLevels } = props;
  const lines = level.dialog;
  const cast = level.characters;
  const CHARS = {
    A: { name: cast.A.name, img: resolveAvatar(cast.A.avatar, "A"), voice: cast.A.voice },
    B: { name: cast.B.name, img: resolveAvatar(cast.B.avatar, "B"), voice: cast.B.voice },
  };
  const [shown, setShown] = useState(0); // lines revealed
  const [mood, setMood] = useState<"talk" | "think" | "happy" | "oops">("talk");
  const [wrongPick, setWrongPick] = useState<string | null>(null);
  const isChallenge = (i: number) => lines[i]?.speaker === "B";
  const [choices, setChoices] = useState<ReturnType<typeof replyChoices>>([]);
  const finished = shown >= lines.length;
  const waiting = !finished && shown > 0 && isChallenge(shown);
  const speaker = finished ? null : waiting ? "B" : lines[Math.max(0, shown - 1)]?.speaker;

  const reveal = (n: number) => {
    setShown(n);
    const line = lines[n - 1];
    if (line) void speakArabic(line.ar, undefined, CHARS[line.speaker].voice);
    if (n < lines.length && isChallenge(n)) {
      setChoices(replyChoices(level, allLevels, n));
      setMood("think");
    } else setMood("talk");
  };

  const pick = (c: { ar: string; correct: boolean }) => {
    if (c.correct) {
      setWrongPick(null);
      setMood("happy");
      reveal(shown + 1);
      setTimeout(() => setMood("talk"), 900);
    } else {
      setWrongPick(c.ar);
      setMood("oops");
    }
  };

  return (
    <div className="space-y-8">
      <section
        className="relative overflow-hidden rounded-2xl border-2 border-ink shadow-[4px_4px_0_0_var(--ink)]"
        style={{ backgroundImage: `url(${level.imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="absolute inset-0 bg-background/40" />
        <div className="relative flex min-h-[340px] flex-col justify-between p-3 sm:p-5">
          <ol className="flex max-h-56 flex-col gap-2 overflow-y-auto pb-2">
            {lines.slice(0, shown).map((l, i) => (
              <li
                key={i}
                className={cn(
                  "max-w-[80%] rounded-2xl border-2 border-ink bg-card px-3 py-2 shadow-[2px_2px_0_0_var(--ink)] animate-in zoom-in-90 fade-in duration-300",
                  l.speaker === "B" ? "self-end bg-secondary" : "self-start",
                )}
              >
                <p className="text-[11px] font-bold text-primary">{CHARS[l.speaker].name}</p>
                <p dir="rtl" className="font-arabic text-lg leading-snug sm:text-xl">{l.ar}</p>
                <p className="text-xs text-muted-foreground">{l.id}</p>
              </li>
            ))}
          </ol>
          <div className="flex items-end justify-between">
            {(["A", "B"] as const).map((k) => {
              const active = speaker === k;
              return (
                <figure key={k} className="flex flex-col items-center">
                  <img
                    src={CHARS[k].img}
                    alt={CHARS[k].name}
                    width={640}
                    height={640}
                    loading="lazy"
                    className={cn(
                      "aspect-square w-28 object-contain drop-shadow-lg transition-all duration-500 sm:w-40",
                      active ? "scale-105 opacity-100" : "scale-90 opacity-60 grayscale-[40%]",
                      active && mood === "talk" && "animate-[story-talk_0.6s_ease-in-out_infinite]",
                      active && mood === "think" && "animate-[story-think_1.6s_ease-in-out_infinite]",
                      active && mood === "happy" && "animate-[story-happy_0.5s_ease-out_2]",
                      active && mood === "oops" && "animate-[story-oops_0.4s_ease-in-out_2]",
                    )}
                  />
                  <figcaption className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-ink-foreground">
                    {CHARS[k].name}
                    {active && mood === "think" && " 🤔"}
                    {active && mood === "happy" && " 🎉"}
                    {active && mood === "oops" && " 😵"}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>

      <div className="space-y-3">
        {shown === 0 && (
          <div className="flex justify-center">
            <Button variant="hero" size="xl" onClick={() => reveal(1)}>
              <Play /> Mulai Cerita
            </Button>
          </div>
        )}
        {waiting && (
          <div className="space-y-2">
            <p className="text-center font-semibold">Bantu {CHARS.B.name} menjawab! Pilih balasan yang tepat:</p>
            {choices.map((c) => (
              <button
                key={c.ar}
                type="button"
                onClick={() => pick(c)}
                className={cn(
                  "w-full rounded-2xl border-2 border-ink bg-card px-4 py-3 text-right shadow-[3px_3px_0_0_var(--ink)] transition-transform active:translate-y-0.5 hover:bg-secondary",
                  wrongPick === c.ar && "border-destructive bg-destructive/10",
                )}
              >
                <span dir="rtl" className="block font-arabic text-xl">{c.ar}</span>
                {wrongPick === c.ar && <span className="block text-left text-xs text-destructive">Belum tepat: {c.id}</span>}
              </button>
            ))}
          </div>
        )}
        {shown > 0 && !waiting && !finished && (
          <div className="flex justify-center">
            <Button variant="hero" size="xl" onClick={() => reveal(shown + 1)}>
              Lanjut <ChevronRight />
            </Button>
          </div>
        )}
        {finished && (
          <div className="flex flex-wrap justify-center gap-3">
            <p className="w-full text-center font-bold text-primary">🎉 Cerita selesai! Pelajari rekap hiwar & mufrodat di bawah.</p>
            <Button variant="sticker" onClick={() => { setShown(0); setWrongPick(null); }}>
              <RotateCcw /> Ulangi Cerita
            </Button>
          </div>
        )}
      </div>

      <MateriStage {...props} />
    </div>
  );
}

/* ---------------------------------- SAMAIN --------------------------------- */

export function SamainStage({ level, player, onDone }: { level: Level; player: Player; onDone: () => void }) {
  const chosen = useSamain(player.id);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const count = level.vocab.filter((v) => chosen[v.ar]).length;
  return (
    <div className="space-y-6">
      <div className="flex gap-3 rounded-2xl bg-ink p-4 text-ink-foreground">
        <Lightbulb className="mt-0.5 size-5 shrink-0 text-primary-glow" />
        <p className="text-sm leading-relaxed">
          <b>SAMAIN</b> = ingat mufrodat lewat kata yang bunyinya mirip di kehidupanmu. Pilih kata mirip, atau tulis
          versimu sendiri. Kata pilihanmu akan muncul di flashcard!
        </p>
      </div>
      <p className="text-sm font-semibold">Sudah dipilih: {count} / {level.vocab.length}</p>
      <ul className="space-y-3">
        {level.vocab.map((v) => {
          const options = v.samain.filter((o) => o.word);
          const current = chosen[v.ar];
          return (
            <li key={v.ar} className={cn("rounded-2xl border-2 bg-card p-4", current ? "border-primary" : "border-border")}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-2xl">{v.emoji}</span>
                <span dir="rtl" className="font-arabic text-2xl">{v.ar}</span>
                <span className="italic text-muted-foreground">{v.latin}</span>
                <span className="font-semibold capitalize">= {v.meaning}</span>
                <SpeakButton text={v.ar} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {options.map((o) => (
                  <button
                    key={o.word}
                    type="button"
                    onClick={() => setSamain(player.id, v.ar, `${o.word} — ${o.story}`)}
                    aria-pressed={current === `${o.word} — ${o.story}`}
                    className={cn(
                      "rounded-xl border-2 border-ink px-3 py-1.5 text-left text-sm transition-colors",
                      current === `${o.word} — ${o.story}` ? "bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
                    )}
                  >
                    <b>{o.word}</b> <span className="opacity-80">· {o.story}</span>
                  </button>
                ))}
              </div>
              <form
                className="mt-2 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = drafts[v.ar]?.trim();
                  if (val) {
                    setSamain(player.id, v.ar, val);
                    setDrafts((d) => ({ ...d, [v.ar]: "" }));
                    toast.success("Kata mirip kreasimu tersimpan!");
                  }
                }}
              >
                <Input
                  value={drafts[v.ar] ?? ""}
                  maxLength={80}
                  onChange={(e) => setDrafts((d) => ({ ...d, [v.ar]: e.target.value }))}
                  placeholder="Tulis kata mirip versimu sendiri…"
                  className="h-10 rounded-xl border-2 border-ink"
                />
                <Button type="submit" variant="sticker">Simpan</Button>
              </form>
              {current && (
                <p className="mt-2 text-sm">
                  <span className="font-semibold text-primary">💡 Pilihanmu:</span> {current}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex justify-center">
        <Button variant="hero" size="xl" onClick={onDone}>
          Lanjut ke Flashcard <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------ Quiz --------------------------------- */

type QuizResult = { score: number; correct: number; passed: boolean; earned: number };

export function QuizStage({ level, player, commit, nextLevel }: StageProps & { nextLevel?: Level | undefined }) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [result, setResult] = useState<QuizResult | null>(null);
  const progress = getLevelProgress(player, level.id);
  const total = quizSize(level.vocab.length);

  const start = () => {
    setQuestions(buildQuiz(level.vocab, total));
    setIndex(0);
    setPicked(null);
    setCorrect(0);
    setResult(null);
  };

  if (result) {
    return (
      <div className="mx-auto max-w-lg space-y-6 text-center animate-in fade-in zoom-in-95 duration-500">
        <div
          className={cn(
            "mx-auto grid size-40 place-items-center rounded-full border-4 border-ink shadow-[6px_6px_0_0_var(--ink)]",
            result.passed ? "bg-gradient-primary text-primary-foreground" : "bg-card",
          )}
        >
          <div>
            <p className="font-display text-5xl font-extrabold">{result.score}</p>
            <p className="text-sm font-semibold opacity-80">
              {result.correct}/{questions?.length ?? total} benar
            </p>
          </div>
        </div>
        {result.passed ? (
          <div className="space-y-2">
            <h3 className="flex items-center justify-center gap-2 text-2xl font-extrabold">
              <Trophy className="size-6 text-primary" /> Mumtāz! Level lulus
            </h3>
            <p className="text-muted-foreground">
              {result.earned > 0 ? `Kamu mendapat +${result.earned} poin. ` : ""}
              {!nextLevel ? "Kamu telah menyelesaikan seluruh petualangan!" : `Level ${level.number + 1} (${nextLevel.title}) sekarang terbuka.`}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <h3 className="text-2xl font-extrabold">Hampir! Coba lagi ya</h3>
            <p className="text-muted-foreground">
              Kamu butuh skor minimal {PASS_SCORE} untuk membuka level berikutnya.
              {result.earned > 0 ? ` (+${result.earned} poin untuk peningkatanmu)` : ""}
            </p>
          </div>
        )}
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button variant="sticker" size="xl" onClick={start}>
            <RotateCcw /> Ulangi Kuis
          </Button>
          {!nextLevel ? (
            <Button asChild variant="hero" size="xl">
              <Link to="/peta">Kembali ke Peta</Link>
            </Button>
          ) : progress.passed ? (
            <Button asChild variant="hero" size="xl">
              <Link to="/level/$levelId" params={{ levelId: String(nextLevel.id) }}>
                Lanjut ke Level {level.number + 1} <ChevronRight />
              </Link>
            </Button>
          ) : (
            <Button variant="ink" size="xl" disabled>
              <Lock /> Level {level.number + 1} terkunci
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!questions) {
    return (
      <div className="mx-auto max-w-lg space-y-6 text-center">
        <div className="mx-auto grid size-24 place-items-center rounded-3xl border-2 border-ink bg-secondary text-5xl shadow-[4px_4px_0_0_var(--ink)] animate-float">
          🏆
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-extrabold">Latihan Kuis</h3>
          <p className="text-muted-foreground">
            {total} soal pilihan ganda. Raih skor minimal{" "}
            <strong className="text-foreground">{PASS_SCORE}</strong> untuk membuka level berikutnya.
            Setiap jawaban benar bernilai {POINTS.perCorrect} poin.
          </p>
          {progress.bestScore > 0 && (
            <p className="text-sm font-semibold text-primary">Skor terbaikmu: {progress.bestScore}</p>
          )}
        </div>
        <Button variant="hero" size="xl" onClick={start}>
          Mulai Kuis <ChevronRight />
        </Button>
      </div>
    );
  }

  const q = questions[index]!;
  const answered = picked !== null;

  const pick = (opt: string) => {
    if (answered) return;
    setPicked(opt);
    if (opt === q.answer) setCorrect((c) => c + 1);
  };

  const next = () => {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setPicked(null);
      return;
    }
    const outcome = applyQuizResult(player, level.id, correct, questions.length);
    if (outcome.earned > 0) commit(outcome.player);
    setResult({ score: outcome.score, correct, passed: outcome.passed, earned: outcome.earned });
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="space-y-2">
        <div className="flex justify-between text-sm font-semibold">
          <span>
            Soal {index + 1} / {questions.length}
          </span>
          <span className="text-primary">{correct} benar</span>
        </div>
        <Progress value={((index + (answered ? 1 : 0)) / questions.length) * 100} />
      </div>

      <div key={index} className="card-ink space-y-2 p-6 text-center animate-in fade-in slide-in-from-right-4 duration-300">
        <p className="text-sm text-muted-foreground">
          {q.promptIsArabic ? "Apa arti kata ini?" : "Pilih bahasa Arab untuk:"}
        </p>
        <div className="flex items-center justify-center gap-3">
          {q.promptIsArabic ? (
            <p dir="rtl" className="font-arabic text-5xl">
              {q.prompt}
            </p>
          ) : (
            <p className="text-3xl font-extrabold capitalize">{q.prompt}</p>
          )}
          {q.promptIsArabic && <SpeakButton text={q.speak} />}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {q.options.map((opt) => {
          const isAnswer = opt === q.answer;
          const isPicked = opt === picked;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => pick(opt)}
              disabled={answered}
              className={cn(
                "flex min-h-16 items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left font-semibold transition-all",
                !answered && "border-ink bg-card hover:-translate-y-0.5 hover:bg-secondary hover:shadow-[3px_3px_0_0_var(--ink)]",
                answered && isAnswer && "border-primary bg-primary text-primary-foreground",
                answered && isPicked && !isAnswer && "border-destructive bg-destructive text-destructive-foreground",
                answered && !isAnswer && !isPicked && "border-border bg-muted text-muted-foreground opacity-60",
              )}
            >
              <span className={cn(q.optionsAreArabic ? "font-arabic text-2xl" : "capitalize")} dir={q.optionsAreArabic ? "rtl" : undefined}>
                {opt}
              </span>
              {answered && isAnswer && <CheckCircle2 className="size-5 shrink-0" />}
              {answered && isPicked && !isAnswer && <XCircle className="size-5 shrink-0" />}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="flex justify-end animate-in fade-in duration-300">
          <Button variant="hero" size="xl" onClick={next}>
            {index + 1 < questions.length ? "Soal berikutnya" : "Lihat hasil"} <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}

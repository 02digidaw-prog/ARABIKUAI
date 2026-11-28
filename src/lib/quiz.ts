import type { Vocab } from "./levels";

export type QuizQuestion = {
  prompt: string;
  promptIsArabic: boolean;
  options: string[];
  optionsAreArabic: boolean;
  answer: string;
  speak: string;
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Builds a fresh shuffled quiz. Call only from event handlers (uses Math.random). */
export function buildQuiz(vocab: Vocab[], count: number): QuizQuestion[] {
  return shuffle(vocab)
    .slice(0, count)
    .map((v, i) => {
      const distractors = shuffle(vocab.filter((o) => o !== v)).slice(0, 3);
      const arToId = i % 2 === 0;
      if (arToId) {
        return {
          prompt: v.ar,
          promptIsArabic: true,
          options: shuffle([v, ...distractors]).map((o) => o.meaning),
          optionsAreArabic: false,
          answer: v.meaning,
          speak: v.ar,
        };
      }
      return {
        prompt: v.meaning,
        promptIsArabic: false,
        options: shuffle([v, ...distractors]).map((o) => o.ar),
        optionsAreArabic: true,
        answer: v.ar,
        speak: v.ar,
      };
    });
}

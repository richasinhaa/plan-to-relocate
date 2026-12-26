/** The "Where should I move?" quiz: eight questions. Scoring lives in quiz.ts, the country facts in quiz-data.json. */
export type Option = { value: string; label: string; hint?: string };
export type Question = { id: QuizKey; title: string; help?: string; options: Option[]; multi?: number };

export type QuizKey = "household" | "from" | "work" | "budget" | "climate" | "language" | "stay" | "priorities";
export type Answers = Partial<Record<QuizKey, string | string[]>>;

export const QUESTIONS: Question[] = [
  {
    id: "household",
    title: "Who's moving?",
    options: [
      { value: "solo", label: "Just me" },
      { value: "couple", label: "Me and my partner" },
      { value: "kids", label: "My family, with children", hint: "We'll weigh schools and family costs" },
    ],
  },
  {
    id: "from",
    title: "Where are you moving from?",
    help: "Used for time difference and the routes open to you.",
    options: [
      { value: "india", label: "India or South Asia" },
      { value: "us", label: "The United States" },
      { value: "canada", label: "Canada" },
      { value: "uk", label: "The United Kingdom" },
      { value: "eu", label: "An EU country" },
      { value: "other", label: "Somewhere else" },
    ],
  },
  {
    id: "work",
    title: "How will you work there?",
    options: [
      { value: "offer", label: "I have, or will get, a job offer first" },
      { value: "search", label: "I'll look for a job once I can", hint: "Countries with routes that don't need an offer score higher" },
      { value: "remote", label: "I'll keep working remotely" },
      { value: "self", label: "I'll be self-employed or start a business" },
      { value: "none", label: "I won't need to work" },
    ],
  },
  {
    id: "budget",
    title: "How much does the cost of living matter?",
    options: [
      { value: "tight", label: "A lot: my budget is tight" },
      { value: "medium", label: "Somewhat: I want good value" },
      { value: "flexible", label: "Not much: I'll pay for the right place" },
    ],
  },
  {
    id: "climate",
    title: "What weather suits you?",
    options: [
      { value: "hot", label: "Hot and sunny most of the year" },
      { value: "warm", label: "Warm, with mild winters" },
      { value: "seasons", label: "Four real seasons" },
      { value: "any", label: "I don't mind" },
    ],
  },
  {
    id: "language",
    title: "What about language?",
    options: [
      { value: "english", label: "I'd like to live in English" },
      { value: "learn", label: "I'm happy to learn a new language" },
      { value: "any", label: "It doesn't matter to me" },
    ],
  },
  {
    id: "stay",
    title: "How long do you plan to stay?",
    options: [
      { value: "forever", label: "For good: I'd like permanent residence or citizenship" },
      { value: "years", label: "A few years, then see" },
      { value: "short", label: "One or two years" },
    ],
  },
  {
    id: "priorities",
    title: "What matters most to you?",
    help: "Pick up to three.",
    multi: 3,
    options: [
      { value: "pay", label: "Keeping more of my pay (lower tax)" },
      { value: "jobs", label: "A strong job market" },
      { value: "safety", label: "Safety" },
      { value: "health", label: "Public healthcare I can use" },
      { value: "settle", label: "A clear path to settle" },
      { value: "near", label: "Being close to home (time difference)" },
      { value: "sun", label: "Sunshine" },
      { value: "cost", label: "Lower living costs" },
    ],
  },
];

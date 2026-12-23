/** Short label for chips: "Moving to the UK" → "UK", "Moving to Dubai and the UAE" → "Dubai and the UAE". Safe in the browser. */
export const journeyShort = (name: string) => name.replace(/^Moving to (the )?/, "");

export const JOURNEY_KINDS = ["destination", "deciding", "origin"] as const;
export const JOURNEY_GROUPS = { destination: "Country journeys", deciding: "Still deciding where to go", origin: "Where you're leaving from" } as const;

/** The four phases of a move, and which of the 7 country-journey stages each holds (by position). */
export const PHASE_GROUPS = [
  { name: "Plan", text: "Is it right for you, and can you get in?", stages: [0, 1] },
  { name: "Prepare", text: "Budget, a home and schools lined up.", stages: [2, 3] },
  { name: "Move", text: "The move itself and your first weeks.", stages: [4, 5] },
  { name: "Build a life", text: "Credit, tax, friends and staying on.", stages: [6] },
] as const;

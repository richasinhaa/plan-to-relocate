/** Short label for chips: "Moving to the UK" → "UK", "Moving to Dubai and the UAE" → "Dubai and the UAE". Safe in the browser. */
export const journeyShort = (name: string) => name.replace(/^Moving to (the )?/, "");

export const JOURNEY_GROUPS = { destination: "Where you're moving", situation: "Your situation" } as const;

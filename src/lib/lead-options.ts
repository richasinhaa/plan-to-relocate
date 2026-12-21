// Options for the lead forms. Safe to import from client components.

export const MOVE_WINDOWS = ["Within 3 months", "3 to 6 months", "6 to 12 months", "More than a year away", "Not sure yet"] as const;
export const HOUSEHOLDS = ["Just me", "Me and a partner", "Family with children", "Moving for work with my employer's help"] as const;

/** Services a reader can ask for help with (ServiceCategory keys). */
export const LEAD_SERVICES = [
  { key: "MOVERS", label: "Movers and shipping" },
  { key: "RELOCATION_COMPANIES", label: "Relocation company" },
  { key: "HEALTH_INSURANCE", label: "Health insurance" },
  { key: "MONEY_TRANSFER", label: "Money transfer" },
  { key: "BANKING", label: "Bank account" },
  { key: "IMMIGRATION_ADVICE", label: "Immigration adviser" },
  { key: "TAX_ADVICE", label: "Tax adviser" },
  { key: "RENTAL_AGENTS", label: "Finding a rental" },
  { key: "TEMPORARY_HOUSING", label: "Temporary housing" },
  { key: "PET_RELOCATION", label: "Moving a pet" },
] as const;

export type Destination = { slug: string; name: string };

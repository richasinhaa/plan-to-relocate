export type ToolInfo = { slug: string; name: string; short: string; description: string };

export const TOOLS: ToolInfo[] = [
  {
    slug: "work-visa-finder",
    name: "Work Visa Finder",
    short: "Which work visa could you apply for?",
    description: "Pick one of ten countries and answer four questions to see which work and residence visas could fit you, with the official criteria and fees for each.",
  },
  {
    slug: "where-should-i-move-quiz",
    name: "Where Should I Move? Quiz",
    short: "Eight questions, a shortlist of countries that fit you",
    description: "Answer eight questions about work, budget, family, climate and language to rank ten countries against official data on prices, jobs, safety, healthcare and the years to settle.",
  },
  {
    slug: "take-home-pay-calculator",
    name: "Take-Home Pay Calculator",
    short: "Your salary after tax in ten countries",
    description: "See what a salary leaves you after income tax and social contributions in ten countries, state by state in the USA, and compare the same salary across all of them.",
  },
  {
    slug: "salary-living-expense-calculator",
    name: "Salary & Living-Expense Calculator",
    short: "See how far a salary goes after rent and bills",
    description: "Enter your take-home pay and expected monthly costs to see what is left, how much goes on housing and whether the budget works.",
  },
  {
    slug: "relocation-budget-planner",
    name: "Relocation Budget Planner",
    short: "Add up the full upfront cost of a move",
    description: "Plan the one-off costs of moving, the deposit and first rent, and an emergency fund, then see how long it will take to save.",
  },
  {
    slug: "rent-affordability-calculator",
    name: "Rent Affordability Calculator",
    short: "See the rent you can afford and the cash to move in",
    description: "Check a rent against your country's official affordability benchmark, add up deposit and move-in costs, and see the legal deposit cap in 21 places.",
  },
  {
    slug: "shipping-cost-calculator",
    name: "Shipping Cost Calculator",
    short: "Size your shipment, compare movers' quotes, check customs",
    description: "Estimate the size of your shipment, see which container it fits, compare movers' quotes like for like and check the duty-free rules for your belongings in ten countries.",
  },
  {
    slug: "city-comparison",
    name: "City vs City Comparison",
    short: "Compare verified costs between two cities",
    description: "Put two cities side by side using our verified, sourced cost figures, converted to one currency.",
  },
];

/**
 * When an article needs re-checking: the earlier of its own review date and the next check of any figure in its
 * register (src/content/figures). Past that date, readers are told the figures may have changed.
 */
export function dueDate(reviewBy: Date | null, figures: { nextCheck: Date }[] = []): Date | null {
  const dates = [reviewBy, ...figures.map((f) => f.nextCheck)].filter((d): d is Date => d instanceof Date);
  return dates.length ? new Date(Math.min(...dates.map((d) => d.getTime()))) : null;
}

export const isOverdue = (due: Date | null, now = new Date()) => Boolean(due && due.getTime() < now.getTime());

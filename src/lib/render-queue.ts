/**
 * Drawing a 1000x1500 image (Satori, then sharp) uses a lot of memory. A page asking for hundreds at once (the
 * admin Pinterest page) must not start them all together, or the server can run out of memory and restart.
 * One is drawn at a time; the rest wait their turn.
 */
const MAX = 1;
let running = 0;
const waiting: (() => void)[] = [];

export async function inRenderQueue<T>(work: () => Promise<T>): Promise<T> {
  if (running >= MAX) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    // Drawing holds the server's single thread; a short pause first lets waiting page requests and
    // database replies through, so a burst of images never stalls the rest of the site.
    await new Promise((resolve) => setTimeout(resolve, 30));
    return await work();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

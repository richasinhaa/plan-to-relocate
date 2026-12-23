import Link from "next/link";
import { Fragment, type ReactNode } from "react";

/** Only site-relative links are rendered as links: replies never send visitors off-site. */
export const safeHref = (h: string) => (/^\/(?!\/)[\w\-/#?=&.%]*$/.test(h) ? h : null);

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const href = safeHref(m[2]);
      out.push(
        href ? (
          <Link key={`${key}-${i++}`} href={href} className="font-semibold text-orange-700 underline decoration-orange-300 underline-offset-2 hover:decoration-orange-700">
            {m[1]}
          </Link>
        ) : (
          m[1]
        ),
      );
    } else if (m[3]) {
      out.push(
        <strong key={`${key}-${i++}`} className="font-semibold text-navy-900">
          {m[3]}
        </strong>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const BULLET = /^\s*([-*•]|\d+\.)\s+/;

/** A deliberately tiny Markdown renderer: paragraphs, bullet lists, bold and internal links. */
export function Rich({ text }: { text: string }) {
  // Group lines into runs of bullets and runs of plain text, so a list straight after a sentence still renders as a list.
  const groups: { list: boolean; lines: string[] }[] = [];
  for (const line of text.trim().split("\n")) {
    if (!line.trim()) {
      groups.push({ list: false, lines: [] });
      continue;
    }
    const list = BULLET.test(line);
    const g = groups[groups.length - 1];
    if (g && g.list === list && (list || g.lines.length)) g.lines.push(list ? line.replace(BULLET, "") : line);
    else groups.push({ list, lines: [list ? line.replace(BULLET, "") : line] });
  }
  return (
    <>
      {groups
        .filter((g) => g.lines.length)
        .map((g, gi) =>
          g.list ? (
            <ul key={gi} className="my-2 list-disc space-y-1 pl-5 first:mt-0 last:mb-0">
              {g.lines.map((l, li) => (
                <li key={li}>{inline(l, `${gi}-${li}`)}</li>
              ))}
            </ul>
          ) : (
            <p key={gi} className="my-2 first:mt-0 last:mb-0">
              {g.lines.map((l, li) => (
                <Fragment key={li}>
                  {li > 0 && <br />}
                  {inline(l, `${gi}-${li}`)}
                </Fragment>
              ))}
            </p>
          ),
        )}
    </>
  );
}

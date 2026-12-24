import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, Briefcase, GraduationCap, HeartPulse, Home as HomeIcon, MapPin, Plane, Wallet, type LucideIcon } from "lucide-react";
import type { CardImage } from "@/components/ui";
import type { Journey, LiveTopic } from "@/lib/clusters";
import { PHASE_GROUPS, journeyShort } from "@/lib/journey-label";

/** The shape every country journey shares: four phases, seven stages. */
export function PhaseTrack({ stages }: { stages: string[] }) {
  return (
    <>
      <PhaseBar stages={stages} />
      <PhaseCards stages={stages} />
    </>
  );
}

/** Phones: the four phases as one slim arrow bar, with the stage names in a numbered list below. */
const CHEVRON = "[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%,10px_50%)]";
const CHEVRON_FIRST = "[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%)]";
const PHASE_TONES = ["bg-orange-100 text-orange-900", "bg-orange-200 text-orange-950", "bg-orange-500 text-white", "bg-navy-900 text-white"];

function PhaseBar({ stages }: { stages: string[] }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_18px_40px_-30px_rgb(2_30_57/0.45)] sm:hidden">
      <ol className="flex" aria-label="The four phases of every country journey">
        {PHASE_GROUPS.map((p, i) => (
          <li key={p.name} className={`flex min-w-0 flex-1 flex-col items-center justify-center py-2 text-center ${i ? "-ml-1.5 pl-3" : "pl-1"} pr-2 ${i ? CHEVRON : CHEVRON_FIRST} ${PHASE_TONES[i]}`}>
            <span className="whitespace-nowrap text-[12.5px] font-bold leading-tight max-[359px]:text-[11px]">{p.name}</span>
            <span className="whitespace-nowrap text-[10.5px] leading-tight opacity-80 max-[359px]:hidden">Stage{p.stages.length > 1 ? "s" : ""} {p.stages.map((n) => n + 1).join("–")}</span>
          </li>
        ))}
      </ol>
      <ol className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 px-1 max-[359px]:grid-cols-1" aria-label="The seven stages">
        {stages.map((name, k) => (
          <li key={name} className="flex items-center gap-1.5 text-[12.5px] font-medium leading-tight text-navy-900">
            <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-navy-900 text-[10px] font-bold text-white">{k + 1}</span>
            {name}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Tablets and up: a card per phase. */
function PhaseCards({ stages }: { stages: string[] }) {
  return (
    <ol className="hidden grid-cols-2 gap-3 sm:grid lg:grid-cols-4" aria-label="The stages of every country journey">
      {PHASE_GROUPS.map((p, i) => (
        <li key={p.name} className="relative rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_18px_40px_-30px_rgb(2_30_57/0.45)] sm:rounded-3xl sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-orange-700 sm:text-xs">Phase {i + 1}</span>
            <span aria-hidden className="hidden gap-1 sm:flex">
              {PHASE_GROUPS.map((_, k) => (
                <span key={k} className={`h-1.5 w-5 rounded-full ${k <= i ? "bg-orange-500" : "bg-slate-200"}`} />
              ))}
            </span>
          </div>
          <div className="font-display mt-1 text-lg font-bold text-navy-950 sm:mt-2 sm:text-2xl">{p.name}</div>
          <p className="mt-1 hidden text-sm text-slate-600 sm:block">{p.text}</p>
          <ul className="mt-2 space-y-1.5 sm:mt-4 sm:space-y-2">
            {p.stages.map((s) => (
              <li key={s} className="flex items-center gap-2 text-[13px] font-semibold leading-tight text-navy-900 sm:gap-2.5 sm:text-sm">
                <span className="flex h-5 w-5 shrink-0 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">{s + 1}</span>
                {stages[s]}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

const STAGE_COUNT = 7;
/** One short word behind each card: "Dubai and the UAE" → "Dubai". */
const watermark = (name: string) => journeyShort(name).split(" ")[0];

/** Country journeys as big cards; the first (the main market) is featured. */
export function JourneyCards({ journeys }: { journeys: (Journey & { image: CardImage })[] }) {
  return (
    // Phones: one swipeable row, so seven countries take one screen height instead of seven.
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
      {journeys.map((j, i) => (
        <Link
          key={j.slug}
          href={`/guides/${j.slug}/`}
          className={`group relative isolate flex min-h-48 w-[80%] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-3xl sm:w-auto bg-navy-950 p-5 text-white shadow-[0_24px_50px_-28px_rgb(2_30_57/0.8)] transition duration-300 hover:-translate-y-1 sm:p-6 ${i === 0 ? "sm:col-span-2 lg:min-h-72" : "lg:min-h-72"}`}
        >
          {j.image ? (
            <>
              <Image src={j.image.url} alt="" fill sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"} className="-z-20 object-cover transition duration-700 group-hover:scale-[1.05]" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-navy-950 via-navy-950/70 to-navy-950/10" />
            </>
          ) : (
            <div aria-hidden className="absolute inset-0 -z-10">
              <div className="bg-grid absolute inset-0 opacity-30" />
              <div className={`absolute h-80 w-80 rounded-full blur-2xl transition duration-700 group-hover:scale-110 ${i % 3 === 0 ? "-right-24 -top-24 bg-orange-500/35" : i % 3 === 1 ? "-left-20 -top-28 bg-sky-400/30" : "-right-16 -bottom-32 bg-amber-400/30"}`} />
              <span className={`font-display absolute right-4 top-4 select-none max-sm:hidden whitespace-nowrap font-bold leading-none text-white/[0.07] ${i === 0 ? "text-8xl" : watermark(j.name).length > 6 ? "text-5xl" : "text-6xl"}`}>{watermark(j.name)}</span>
            </div>
          )}
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-orange-300">Country journey</div>
          <div className={`font-display mt-1 font-bold leading-tight ${i === 0 ? "text-2xl sm:text-4xl" : "text-2xl"}`}>{j.name}</div>
          <div className="mt-1 text-sm text-slate-300">
            {j.stages.length} stages · {j.total} guides
          </div>
          {/* Stage track: one segment per stage of the standard seven, lit where guides are published. */}
          <div aria-hidden className="mt-4 flex gap-1">
            {Array.from({ length: STAGE_COUNT }, (_, k) => (
              <span key={k} className={`h-1.5 flex-1 rounded-full ${k < j.stages.length ? "bg-orange-400" : "bg-white/15"}`} />
            ))}
          </div>
          {i === 0 && (
            <ol className="mt-4 hidden flex-wrap gap-1.5 sm:flex">
              {j.stages.map((s, k) => (
                <li key={s.name} className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200 backdrop-blur">
                  {k + 1}. {s.name}
                </li>
              ))}
            </ol>
          )}
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
            Start the journey <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
          </span>
        </Link>
      ))}
    </div>
  );
}

const TOPIC_ICONS: Record<string, LucideIcon> = {
  "cost-of-living": Wallet,
  housing: HomeIcon,
  career: Briefcase,
  money: Banknote,
  education: GraduationCap,
  lifestyle: HeartPulse,
  relocation: Plane,
  "where-to-live": MapPin,
};

/** Topic series: one tile per section, with its series one tap away. */
export function TopicTiles({ topics }: { topics: LiveTopic[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
      {topics.map((t) => {
        const Icon = TOPIC_ICONS[t.slug] ?? Plane;
        return (
          <div key={t.slug} className="group relative flex flex-col rounded-2xl border border-slate-200/80 bg-white p-3.5 transition sm:rounded-3xl sm:p-5 hover:border-orange-200 hover:shadow-[0_18px_40px_-24px_rgb(2_30_57/0.35)]">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100 sm:h-11 sm:w-11 sm:rounded-2xl">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-xs font-semibold text-slate-500 max-sm:hidden">{t.count} guides</span>
            </div>
            <Link href={`/${t.slug}/`} className="font-display mt-2.5 text-[0.98rem] font-bold leading-tight text-navy-950 after:absolute after:inset-0 hover:text-orange-700 sm:mt-3 sm:text-lg">
              {t.title}
            </Link>
            <span className="mt-0.5 text-xs text-slate-500 sm:hidden">{t.count} guides</span>
            <ul className="relative mt-2 space-y-1 max-sm:hidden">
              {t.groups.slice(0, 3).map((g) => (
                <li key={g.id}>
                  <Link href={`/${t.slug}/#${g.id}`} className="text-sm leading-snug text-slate-600 hover:text-orange-700 hover:underline">
                    {g.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

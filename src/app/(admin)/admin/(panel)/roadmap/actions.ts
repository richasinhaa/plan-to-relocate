"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit } from "@/lib/admin";
import { briefMarkdown, ROADMAP } from "@/lib/roadmap";

/** Creates draft articles (with brief and keyword) for one wave. Skips anything that already exists. */
export async function createWaveDrafts(fd: FormData) {
  const user = await requireUser(can.publish);
  const wave = Number(fd.get("wave"));
  let created = 0;
  let keywordClashes = 0;
  for (const item of ROADMAP.filter((i) => i.wave === wave)) {
    const exists = await prisma.article.findFirst({ where: { pillar: item.pillar, slug: item.slug } });
    if (exists) continue;
    const article = await prisma.article.create({
      data: {
        pillar: item.pillar,
        slug: item.slug,
        title: item.title,
        body: "",
        brief: briefMarkdown(item),
        hasImmigrationInfo: item.immigration,
        status: "DRAFT",
      },
    });
    const owner = await prisma.keywordTarget.findUnique({ where: { keyword: item.keyword } });
    if (owner) keywordClashes++;
    else
      await prisma.keywordTarget.create({
        data: { keyword: item.keyword, market: item.market, intent: item.intent, articleId: article.id, secondary: [] },
      });
    created++;
  }
  await audit(user.id, "roadmap.createWave", "Roadmap", String(wave), { created });
  const note = keywordClashes ? ` ${keywordClashes} keyword(s) were already assigned elsewhere; set those manually.` : "";
  redirect(`/admin/roadmap/?ok=${encodeURIComponent(`Wave ${wave}: ${created} draft article(s) created.${note}`)}`);
}

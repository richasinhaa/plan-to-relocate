import Link from "next/link";
import { AdminPage, LinkButton, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";

export default async function AuthorsAdmin() {
  const authors = await prisma.author.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { written: true } } } });
  return (
    <AdminPage title="Authors" intro="Public bylines. Real people with real backgrounds only." actions={<LinkButton href="/admin/authors/new/">Add author</LinkButton>}>
      <Table head={["Name", "Role", "Articles"]}>
        {authors.map((a) => (
          <tr key={a.id}>
            <td className="px-4 py-3"><Link href={`/admin/authors/${a.id}/`} className="font-medium hover:underline">{a.name}</Link></td>
            <td className="px-4 py-3 text-slate-600">{a.role}</td>
            <td className="px-4 py-3 text-slate-600">{a._count.written}</td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
}

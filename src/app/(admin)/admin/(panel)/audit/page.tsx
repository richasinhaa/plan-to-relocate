import { LocalTime } from "@/components/local-time";
import { AdminPage, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";

export default async function Audit() {
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { user: { select: { email: true } } } });
  return (
    <AdminPage title="Audit log" intro="The latest 200 changes.">
      <Table head={["When", "Who", "Action", "Item"]}>
        {logs.map((l) => (
          <tr key={l.id}>
            <td className="px-4 py-3 text-slate-600"><LocalTime date={l.createdAt} style="datetime" /></td>
            <td className="px-4 py-3">{l.user.email}</td>
            <td className="px-4 py-3 font-mono text-xs">{l.action}</td>
            <td className="px-4 py-3 text-xs text-slate-500">{l.entityType} {l.entityId}</td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
}

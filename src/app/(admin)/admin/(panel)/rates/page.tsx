import { AdminPage, Button, Field, Flash, Panel, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { addRate } from "../misc-actions";

export default async function Rates({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const rates = await prisma.exchangeRate.findMany({ orderBy: [{ asOf: "desc" }, { base: "asc" }, { quote: "asc" }], take: 200 });
  return (
    <AdminPage title="Exchange rates" intro="Used by the comparison tool and currency conversion. Enter one base currency (e.g. USD) against each currency; cross rates are calculated.">
      <Flash message={ok} />
      <Flash message={error} tone="error" />
      <Panel title="Add a rate" className="mb-6">
        <form action={addRate} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Base" name="base" defaultValue="USD" required />
          <Field label="Quote" name="quote" required placeholder="GBP" />
          <Field label="Rate (1 base = ? quote)" name="rate" type="number" step="any" required />
          <Field label="As of" name="asOf" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
          <Field label="Source" name="source" required placeholder="e.g. central bank reference rate" />
          <Field label="Source URL" name="sourceUrl" type="url" />
          <div><Button>Add rate</Button></div>
        </form>
      </Panel>
      <Table head={["Pair", "Rate", "As of", "Source"]}>
        {rates.map((r) => (
          <tr key={r.id}>
            <td className="px-4 py-3 font-medium">{r.base}/{r.quote}</td>
            <td className="tabular px-4 py-3">{Number(r.rate)}</td>
            <td className="px-4 py-3 text-slate-600">{formatDate(r.asOf)}</td>
            <td className="px-4 py-3 text-slate-600">{r.sourceUrl ? <a href={r.sourceUrl} className="underline" target="_blank" rel="noopener">{r.source}</a> : r.source}</td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
}

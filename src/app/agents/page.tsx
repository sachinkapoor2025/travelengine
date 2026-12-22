import Link from "next/link";
import { MCP_TOOLS } from "@/lib/mcp";

export default function AgentsPage() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-5 py-10">
      <Link href="/" className="text-sm text-[var(--gold)]">
        Back to search
      </Link>
      <h1 className="mt-4 font-[family-name:var(--font-fraunces)] text-4xl">TRAVLS Agent Gateway</h1>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        External agents can discover, quote and initiate sandbox bookings through this MCP-compatible JSON-RPC endpoint.
        Every sponsored placement stays disclosed, and booking initiation still needs traveller approval.
      </p>
      <div className="mt-6 rounded-3xl border border-[var(--line)] bg-[var(--panel)] p-5">
        <p className="text-sm text-[var(--muted)]">POST /api/mcp</p>
        <pre className="mt-3 overflow-x-auto text-sm text-[var(--gold-2)]">{`{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list"
}`}</pre>
      </div>
      <ul className="mt-6 space-y-3">
        {MCP_TOOLS.map((tool) => (
          <li key={tool.name} className="rounded-3xl border border-[var(--line)] bg-[var(--panel)] p-5">
            <p className="text-[var(--gold)]">{tool.name}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">{tool.description}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

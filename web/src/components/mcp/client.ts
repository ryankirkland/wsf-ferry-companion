import { API_ORIGIN } from "@/config";

export const endpoint = API_ORIGIN + "/mcp";
const version = "2026-07-28";

export type Tool = {
  name: string;
  description: string;
  annotations?: { readOnlyHint?: boolean };
  inputSchema: {
    properties: Record<string, { description?: string }>;
    required?: string[];
  };
  outputSchema?: object;
};

export async function requestTools(signal: AbortSignal): Promise<Tool[]> {
  const result = await rpc(signal);
  const tools = result.tools?.filter((t: Tool) => t.annotations?.readOnlyHint === true);
  if (!tools?.length) throw new Error("No read-only tools are available right now.");
  return tools;
}

export async function runTool(signal: AbortSignal, name: string, args: Record<string, string>) {
  const result = await rpc(signal, name, args);
  if (result.isError) {
    const message = result.content?.[0]?.text;
    throw new Error(message?.replace(/^Error executing tool \w+: /, "") || "This lookup failed. Try again.");
  }
  if (!result.structuredContent) throw new Error("No verified result was returned. Try again.");
  return result.structuredContent as Record<string, unknown>;
}

// The modern MCP transport carries client metadata on each independent request.
async function rpc(signal: AbortSignal, name?: string, args?: Record<string, string>) {
  const method = name ? "tools/call" : "tools/list";
  const response = await fetch(endpoint, {
    method: "POST",
    credentials: "omit",
    signal,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": version,
      "MCP-Method": method,
      ...(name && { "MCP-Name": name }),
    },
    body: JSON.stringify({
      jsonrpc: "2.0", id: 1, method,
      params: {
        _meta: {
          "io.modelcontextprotocol/protocolVersion": version,
          "io.modelcontextprotocol/clientInfo": { name: "sound-ferries-explorer", version: "1.0.0" },
          "io.modelcontextprotocol/clientCapabilities": {},
        },
        ...(name && { name, arguments: args }),
      },
    }),
  }).catch(() => { throw new Error("Couldn’t reach Sound Ferries. Check your connection and try again."); });
  if (response.status === 429) throw new Error("The server is busy. Wait a moment and try again.");
  if (!response.ok) throw new Error("The server is unavailable. Please try again.");
  const body = await response.json();
  if (body.id !== 1 || !body.result) throw new Error("Unexpected server response. Please try again.");
  return body.result;
}

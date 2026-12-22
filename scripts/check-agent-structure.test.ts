import { describe, expect, test } from "bun:test";
import { contractErrors } from "./check-agent-structure";

const contracts = { "desk-writer": { tools: "Read, Write", model: "sonnet", effort: null, writes: true }, "desk-judge": { tools: "Read", model: null, effort: "medium", writes: false } };
const agent = (fm: string, body = "## Component Naming Fidelity\n\n## Prose Style\n") => `---\nname: x\n${fm}---\n\n${body}`;

describe("agent contracts", () => {
  test("the stated tools in any order, the pins and the sections pass, CRLF included", () => {
    expect(contractErrors("desk-writer", agent("tools: Write, Read\nmodel: sonnet\n"), contracts)).toEqual([]);
    expect(contractErrors("desk-writer", agent("tools: Read, Write\nmodel: sonnet\n").replace(/\n/g, "\r\n"), contracts)).toEqual([]);
    expect(contractErrors("desk-judge", agent("tools: Read\neffort: medium\n", ""), contracts)).toEqual([]);
  });
  test("a tool gained, no tools line, a pin lost or gained, a section dropped, an agent nobody stated", () => {
    expect(contractErrors("desk-writer", agent("tools: Read, Write, Grep\nmodel: sonnet\n"), contracts)[0]).toContain('tools are "Read, Write, Grep"');
    expect(contractErrors("desk-writer", agent("model: sonnet\n"), contracts)[0]).toContain("every tool");
    expect(contractErrors("desk-writer", agent("tools: Read, Write\n"), contracts)).toEqual(["model is not pinned, its contract states sonnet"]);
    expect(contractErrors("desk-judge", agent("tools: Read\neffort: medium\nmodel: opus\n", ""), contracts)).toEqual(["model is opus, its contract states no pin"]);
    expect(contractErrors("desk-writer", agent("tools: Read, Write\nmodel: sonnet\n", "## Prose Style\n"), contracts)).toEqual(['no "## Component Naming Fidelity" section']);
    expect(contractErrors("new-agent", agent("tools: Read\n"), contracts)[0]).toContain("no entry in CONTRACTS");
  });
});

import { describe, expect, it } from "vitest";

import { chooseAgent, type AgentCandidate } from "./routing";

const agent = (over: Partial<AgentCandidate>): AgentCandidate => ({
  id: "a",
  name: "Agent",
  isOnline: true,
  isActive: true,
  brandIds: ["kopi"],
  activeChats: 0,
  maxActiveChats: 8,
  ...over,
});

describe("routing chat", () => {
  it("F-09: customer lama kembali ke agent sebelumnya bila online", () => {
    const d = chooseAgent({
      brandId: "kopi",
      previousAgentId: "intan",
      agents: [agent({ id: "intan", name: "Intan", activeChats: 5 }), agent({ id: "rizky", name: "Rizky", activeChats: 0 })],
    });
    expect(d).toEqual({ kind: "assigned", agentId: "intan", reason: "previous_agent" });
  });

  it("F-09: agent sebelumnya offline → agent lain yang memegang brand", () => {
    const d = chooseAgent({
      brandId: "kopi",
      previousAgentId: "intan",
      agents: [agent({ id: "intan", name: "Intan", isOnline: false }), agent({ id: "rizky", name: "Rizky" })],
    });
    expect(d).toMatchObject({ kind: "assigned", agentId: "rizky", reason: "least_busy" });
  });

  it("F-08: dibagi ke agent dengan chat aktif paling sedikit", () => {
    const d = chooseAgent({
      brandId: "kopi",
      previousAgentId: null,
      agents: [agent({ id: "a1", name: "A", activeChats: 3 }), agent({ id: "a2", name: "B", activeChats: 1 })],
    });
    expect(d).toMatchObject({ agentId: "a2" });
  });

  it("F-08: agent yang tidak memegang brand atau sudah penuh dilewati", () => {
    const d = chooseAgent({
      brandId: "kopi",
      previousAgentId: null,
      agents: [agent({ id: "a1", brandIds: ["teh"] }), agent({ id: "a2", activeChats: 8, maxActiveChats: 8 })],
    });
    expect(d).toEqual({ kind: "queued", reason: "no_agent_available" });
  });
});

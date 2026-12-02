/**
 * Aturan pembagian chat. Fungsi murni supaya mudah dites.
 * F-08: chat masuk ke antrean brand, dibagi ke agent online dengan chat aktif paling sedikit.
 * F-09: customer yang pernah chat diarahkan ke agent sebelumnya bila online dan memegang brand itu.
 */

export type AgentCandidate = {
  id: string;
  name: string;
  isOnline: boolean;
  isActive: boolean;
  brandIds: string[];
  activeChats: number;
  maxActiveChats: number;
};

export type RoutingDecision =
  | { kind: "assigned"; agentId: string; reason: "previous_agent" | "least_busy" }
  | { kind: "queued"; reason: "no_agent_available" };

export function chooseAgent(input: {
  brandId: string;
  previousAgentId: string | null;
  agents: AgentCandidate[];
}): RoutingDecision {
  const available = input.agents.filter(
    (a) => a.isActive && a.isOnline && a.brandIds.includes(input.brandId) && a.activeChats < a.maxActiveChats,
  );
  if (available.length === 0) return { kind: "queued", reason: "no_agent_available" };

  const previous = available.find((a) => a.id === input.previousAgentId);
  if (previous) return { kind: "assigned", agentId: previous.id, reason: "previous_agent" };

  const leastBusy = [...available].sort((a, b) => a.activeChats - b.activeChats || a.name.localeCompare(b.name))[0];
  return { kind: "assigned", agentId: leastBusy.id, reason: "least_busy" };
}

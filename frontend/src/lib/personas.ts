export type PersonaId = "lp" | "operator";

export type Persona = {
  id: PersonaId;
  name: string;
  role: string;
  summary: string;
  headline: string;
  lede: string;
};

export const PERSONAS: Persona[] = [
  {
    id: "lp",
    name: "Amira Hassan",
    role: "Liquidity provider",
    summary: "Funds 7–21 day commodity pools and claims principal plus a fixed yield when the buyer pays.",
    headline: "Trade finance marketplace",
    lede: "Short-cycle commodity pools. Deposit Mock USDC, then claim principal and yield after buyer settlement.",
  },
  {
    id: "operator",
    name: "Daniel Okoye",
    role: "Trade originator",
    summary: "Opens each pool, records physical milestones, and deposits the buyer’s principal plus yield to settle.",
    headline: "Origination desk",
    lede: "Create a pool, move the lot from farm cash to proof of delivery (GRN or BL), then settle when the buyer pays.",
  },
];

export function personaById(id: PersonaId): Persona {
  return PERSONAS.find((persona) => persona.id === id) ?? PERSONAS[0];
}

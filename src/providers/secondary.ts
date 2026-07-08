import type { Provider } from "../types";

// Petit delai pour simuler la latence reseau d'un vrai LLM.
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Provider "secondary" : simule Mistral.
// Renvoie TOUJOURS un JSON valide et bien forme, quel que soit
// MOCK_FAILURE_MODE. Sert de filet de securite (fallback).
export const secondary: Provider = async (_text: string): Promise<string> => {
  await delay(100);
  return JSON.stringify({
    companyName: "Boulangerie Dupont",
    sector: "Alimentaire",
    size: "small",
    signals: ["recrutement en cours", "ouverture d'une seconde boutique"],
  });
};

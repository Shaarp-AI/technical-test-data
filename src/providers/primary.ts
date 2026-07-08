import type { Provider } from "../types";

// Petit delai pour simuler la latence reseau d'un vrai LLM.
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Compteur d'appels, utilise par le mode "primary_flaky".
let callCount = 0;

// Remet le compteur a zero (pratique pour isoler les tests entre eux).
export function resetPrimary(): void {
  callCount = 0;
}

// Provider "primary" : simule Claude.
// Son comportement est pilote par la variable d'env MOCK_FAILURE_MODE.
export const primary: Provider = async (_text: string): Promise<string> => {
  await delay(100);
  callCount += 1;
  const mode = process.env.MOCK_FAILURE_MODE ?? "none";

  // Tombe a chaque appel (simule un 529 / timeout).
  if (mode === "primary_down") {
    throw new Error("Primary indisponible (529 Overloaded)");
  }

  // Echoue sur les 2 premiers appels, puis reussit (pour tester le retry).
  if (mode === "primary_flaky" && callCount <= 2) {
    throw new Error("Primary surcharge (529), reessayez");
  }

  // JSON valide syntaxiquement mais invalide semantiquement :
  // size hors enum et champ "signals" absent. Un JSON.parse passe,
  // seul un vrai controle de schema rattrape le probleme.
  if (mode === "malformed") {
    return '{ "companyName": "Boulangerie Dupont", "sector": "Alimentaire", "size": "enorme" }';
  }

  // Cas nominal : JSON valide et bien forme.
  return JSON.stringify({
    companyName: "Boulangerie Dupont",
    sector: "Alimentaire",
    size: "small",
    signals: ["recrutement en cours", "ouverture d'une seconde boutique"],
  });
};

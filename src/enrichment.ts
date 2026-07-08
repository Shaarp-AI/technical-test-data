import type { EnrichmentResult } from "./types";
import { primary } from "./providers/primary";

// Enrichit un texte "A propos" en informations structurees.
//
// Version nominale : fonctionne en mode "none".
// Elle appelle le provider primary, parse la string renvoyee, et retourne
// le resultat directement caste au type de sortie.
export async function enrich(text: string): Promise<EnrichmentResult> {
  const raw = await primary(text);
  const parsed = JSON.parse(raw);
  return parsed as EnrichmentResult;
}

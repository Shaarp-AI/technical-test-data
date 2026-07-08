// Taille d'entreprise normalisee.
export type CompanySize = "small" | "medium" | "large";

// Resultat structure attendu en sortie du pipeline d'enrichissement.
export interface EnrichmentResult {
  companyName: string;
  sector: string;
  size: CompanySize;
  signals: string[];
}

// Un provider est une fonction async qui recoit le texte brut et renvoie
// une STRING (comme un vrai LLM : du texte cense etre du JSON).
export type Provider = (text: string) => Promise<string>;

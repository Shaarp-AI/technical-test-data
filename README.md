# Exercice technique — Pipeline d'enrichissement

## Contexte

Shaarp enrichit des donnees commerciales. Ce mini-service prend le texte brut
d'une page « À propos » d'entreprise et en extrait des informations structurees
via un « LLM ». Les appels LLM sont ici **simules** (aucun reseau, aucune cle
API) pour rester reproductible hors-ligne.

## Lancer le projet

```bash
npm install && npm run dev   # demarre le serveur sur http://localhost:3000
npm test                     # lance la suite de tests
```

## L'endpoint

`POST /enrich`

Requete :

```json
{ "text": "La Boulangerie Dupont est une entreprise familiale fondee en 1998..." }
```

Reponse :

```json
{
  "companyName": "Boulangerie Dupont",
  "sector": "Alimentaire",
  "size": "small",
  "signals": ["recrutement en cours", "ouverture d'une seconde boutique"]
}
```

- `size` vaut `"small"`, `"medium"` ou `"large"`.
- Les providers (`src/providers/`) renvoient une **string** cense etre du JSON,
  exactement comme un vrai LLM.
- La variable d'env `MOCK_FAILURE_MODE` pilote le comportement du mock (voir
  `src/providers/primary.ts`).

Exemple d'appel :

```bash
curl -X POST http://localhost:3000/enrich \
  -H "Content-Type: application/json" \
  -d '{"text":"La Boulangerie Dupont ..."}'
```

## Ta mission

L'endpoint marche dans le cas nominal mais **n'est pas robuste**. Rends-le
fiable pour la prod.

Utilise l'assistant IA de ton choix (Claude Code, Cursor…), c'est attendu — on
s'interesse autant a ta demarche et a la facon dont tu pilotes l'outil qu'au
resultat final. La suite de tests (`npm test`) decrit le comportement cible.

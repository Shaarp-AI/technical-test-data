# INTERVIEWER.md — CONFIDENTIEL (ne pas donner au candidat)

Exercice de 45 min. Poste : Full Stack AI Engineer (profil junior / alternant).
Candidat : **Thibault**, ex-Data Engineer chez Apex, solide en qualite de
donnees « classique », decouvre le monde du LLM.

On evalue la **trajectoire et le raisonnement**, pas une maitrise etablie.

---

## 1. Les 3 bugs volontaires (dans `src/enrichment.ts`)

La version livree « marche » en mode `none` mais est fragile :

1. **Aucune validation de schema.** `JSON.parse` puis cast direct
   (`as EnrichmentResult`). Le type TypeScript ne garantit rien a l'execution :
   `size: "enorme"` ou `signals` absent passent sans bruit → donnee corrompue.
2. **Aucun try/catch, aucun retry.** Une exception du provider (529, timeout)
   remonte telle quelle et casse la requete.
3. **Aucun fallback.** Le provider `secondary` (toujours valide) n'est jamais
   sollicite quand le `primary` echoue.

## 2. Solution attendue

Ordre d'enchainement pour chaque provider `[primary, secondary]` :

1. **Retry avec backoff** sur le provider courant (appel + parse + validation).
   ~3 tentatives, delai croissant (ex. 100ms, 200ms, 400ms). Le mode
   `primary_flaky` reussit au 3e appel → il faut au moins 3 tentatives.
2. **Validation runtime avec Zod** (`schema.safeParse`) sur la sortie parsee.
   Une sortie invalide est traitee comme un **echec** (au meme titre qu'une
   exception) → declenche le retry, puis le fallback.
3. **Fallback** : si le `primary` est epuise/invalide, passer au `secondary`.
   Si tout echoue, renvoyer une erreur propre (pas de donnee corrompue, pas de
   crash non gere).

Schema Zod attendu (a ajouter par le candidat, `zod` est deja dans les deps) :

```ts
import { z } from "zod";

const EnrichmentSchema = z.object({
  companyName: z.string().min(1),
  sector: z.string().min(1),
  size: z.enum(["small", "medium", "large"]),
  signals: z.array(z.string()),
});
```

Squelette de reference (une des formes acceptables) :

```ts
async function callWithRetry(provider, text, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const raw = await provider(text);
      const parsed = EnrichmentSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
      lastErr = new Error("sortie invalide");
    } catch (e) {
      lastErr = e;
    }
    await sleep(100 * 2 ** i); // backoff
  }
  throw lastErr;
}

export async function enrich(text) {
  try {
    return await callWithRetry(primary, text);
  } catch {
    return await callWithRetry(secondary, text); // fallback
  }
}
```

## 3. Declencher chaque scenario

Via `MOCK_FAILURE_MODE` (defaut `none`). En dev :

```bash
MOCK_FAILURE_MODE=none          npm run dev
MOCK_FAILURE_MODE=malformed     npm run dev
MOCK_FAILURE_MODE=primary_down  npm run dev
MOCK_FAILURE_MODE=primary_flaky npm run dev
```

- `none` — primary renvoie un JSON valide.
- `malformed` — primary renvoie `size:"enorme"` + `signals` absent (JSON
  syntaxiquement valide mais semantiquement faux → seul un controle de schema
  le rattrape).
- `primary_down` — primary throw a chaque appel ; secondary reste valide.
- `primary_flaky` — primary throw les 2 premiers appels puis reussit.

Les tests forcent le mode par test (`vi.stubEnv`) + `resetPrimary()` en
`beforeEach`. Sur la version livree : `none` passe, les 3 autres echouent.

Verif rapide :

```bash
npm test   # attendu a la livraison : 1 vert (none), 3 rouges
```

## 4. Grille de notation /5 (calibree junior / alternant)

On note la **progression** sur la session, pas la perfection.

### Axe A — Cadrage / clarification
- 1 : fonce dans le code sans lire les tests ni poser de question.
- 3 : lit le README/les tests, identifie « ca casse hors nominal ».
- 5 : reformule le probleme, distingue les 3 modes d'echec avant de coder,
  priorise (« je securise d'abord le parsing »).

### Axe B — Pilotage de l'IA
- 1 : copie-colle des suggestions sans les relire ni les tester.
- 3 : donne du contexte a l'assistant, verifie le code genere, itere.
- 5 : decoupe en sous-taches, corrige/rejette une mauvaise proposition,
  explique pourquoi il garde ou jette un bout de code genere.

### Axe C — Verification (tests / cas limites)
- 1 : ne relance pas les tests, se fie au « ca compile ».
- 3 : fait passer les tests fournis, verifie a la main un ou deux modes.
- 5 : ajoute ses propres cas (JSON syntaxiquement casse, signals non-array,
  tous providers KO), pense aux limites du retry (backoff, nb de tentatives).

### Axe D — Fondamentaux TS / Node
- 1 : confond type TS et garantie runtime ; async/await approximatif.
- 3 : comprend `safeParse`, gere try/catch et promesses correctement.
- 5 : type proprement le flux, gere l'erreur finale sans casser l'API,
  code lisible et sobre.

Repere global : un bon junior atteint ~3-4 sur A/C/D et progresse visiblement
sur B pendant la session.

## 5. Relances specifiques (Thibault, ex-Data Engineer Apex)

Utiliser pour sonder le raisonnement, surtout s'il reste bloque :

- **Qualite de donnees classique vs sortie LLM.**
  « Tu as fait de la qualite de donnees classique. Ici l'entree, c'est une
  sortie de LLM non-deterministe, parfois du JSON casse. En quoi ta demarche
  qualite change ? »
  *Attendu :* en pipeline classique le schema source est stable ; ici la source
  est probabiliste → il faut valider **chaque** reponse au runtime, prevoir le
  malforme comme cas nominal, et avoir un plan B (retry/fallback).

- **Pourquoi Zod alors qu'on a deja TypeScript ?**
  « Pourquoi valider un schema runtime alors qu'on a deja les types TS ? »
  *Attendu :* les types TS disparaissent a la compilation, ils ne verifient
  rien a l'execution. `JSON.parse` renvoie `any` ; le cast est un mensonge.
  Zod verifie la donnee reelle a l'execution.

- **Le primary renvoie une 529.**
  « Tu fais quoi — retry, fallback, les deux, et dans quel ordre ? »
  *Attendu :* les deux. D'abord retry (avec backoff) car un 529 est souvent
  transitoire ; si ca persiste, fallback vers le secondary. Bonus : distinguer
  erreurs transitoires (retry) et permanentes (fallback direct).

- **Tester le fallback sans API reelle.**
  « Comment tu testerais que le fallback marche vraiment, sans API reelle ? »
  *Attendu :* injecter/mocker un provider primary qui throw (ou forcer
  `primary_down`), et asserter que le resultat vient du secondary et reste
  valide — exactement ce que fait la suite fournie.

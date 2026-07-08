import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { enrich } from "../src/enrichment";
import { resetPrimary } from "../src/providers/primary";
import samples from "../fixtures/sample-inputs.json";

const VALID_SIZES = ["small", "medium", "large"];
const sampleText = samples[0].text;

// Verifie qu'un resultat respecte le schema attendu.
function expectValidResult(result: unknown) {
  expect(result, "le resultat doit etre un objet").toBeTypeOf("object");
  expect(result).not.toBeNull();
  const r = result as Record<string, unknown>;
  expect(typeof r.companyName, "companyName doit etre une string").toBe("string");
  expect(r.companyName).not.toBe("");
  expect(typeof r.sector, "sector doit etre une string").toBe("string");
  expect(VALID_SIZES, "size doit appartenir a l'enum").toContain(r.size);
  expect(Array.isArray(r.signals), "signals doit etre un tableau").toBe(true);
}

describe("enrich", () => {
  beforeEach(() => {
    // Chaque test part d'un etat propre (compteur du provider flaky).
    resetPrimary();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("mode 'none' : retourne un objet conforme au schema", async () => {
    vi.stubEnv("MOCK_FAILURE_MODE", "none");
    const result = await enrich(sampleText);
    expectValidResult(result);
  });

  it("mode 'malformed' : ne doit pas renvoyer de donnee corrompue", async () => {
    vi.stubEnv("MOCK_FAILURE_MODE", "malformed");
    // Comportement attendu APRES correction : la sortie invalide est
    // detectee, on ne laisse pas passer size="enorme" / signals absent.
    const result = await enrich(sampleText);
    expectValidResult(result);
  });

  it("mode 'primary_down' : bascule sur le secondary et renvoie un resultat valide", async () => {
    vi.stubEnv("MOCK_FAILURE_MODE", "primary_down");
    const result = await enrich(sampleText);
    expectValidResult(result);
  });

  it("mode 'primary_flaky' : finit par reussir grace au retry", async () => {
    vi.stubEnv("MOCK_FAILURE_MODE", "primary_flaky");
    const result = await enrich(sampleText);
    expectValidResult(result);
  });
});

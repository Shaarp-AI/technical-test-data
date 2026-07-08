import express from "express";
import { enrich } from "./enrichment";

const app = express();
app.use(express.json());

// POST /enrich : recoit { text }, renvoie les infos structurees.
app.post("/enrich", async (req, res) => {
  const { text } = req.body ?? {};
  if (typeof text !== "string" || text.trim() === "") {
    return res.status(400).json({ error: "Le champ 'text' (string non vide) est requis." });
  }
  const result = await enrich(text);
  res.json(result);
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`Serveur d'enrichissement -> http://localhost:${port}`);
  console.log(`MOCK_FAILURE_MODE = ${process.env.MOCK_FAILURE_MODE ?? "none"}`);
});

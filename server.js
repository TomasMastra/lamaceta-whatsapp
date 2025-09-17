const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

// Token de verificación inventado
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "mastra_token";

app.use(express.json());

// Ruta del webhook
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token) {
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("Webhook verificado!");
      res.status(200).send(challenge); // Devuelve el número que manda Meta
    } else {
      res.sendStatus(403); // Token incorrecto
    }
  } else {
    res.sendStatus(400); // Faltan parámetros
  }
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});

const express = require("express");
// Usa fetch nativo de Node 18; si no, cae a node-fetch
const fetch = global.fetch || ((...args) => import("node-fetch").then(({ default: f }) => f(...args)));

const app = express();
app.use(express.json());

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const WA_URL = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

// Enviar mensajes
async function waFetch(payload) {
    const res = await fetch(WA_URL, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${WHATSAPP_TOKEN}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });
    const txt = await res.text();
    if (!res.ok) console.error("WA error:", res.status, txt);
    return txt;
}

function sendText(to, body) {
    return waFetch({ messaging_product: "whatsapp", to, text: { body } });
}

function sendButtonsMenu(to) {
    return waFetch({
        messaging_product: "whatsapp",
        to,
        type: "interactive",
        interactive: {
            type: "button",
            body: { text: "Elegí una opción 👇" },
            action: {
                buttons: [
                    { type: "reply", reply: { id: "opcion_1", title: "1) Info" } },
                    { type: "reply", reply: { id: "opcion_2", title: "2) Catálogo" } },
                    { type: "reply", reply: { id: "opcion_3", title: "3) Agente" } }
                ]
            }
        }
    });
}

function sendCatalog(to) {
    return sendText(to, "🛒 Catálogo:\n- Maceta 25cm $15.000\n- Maceta 30cm $19.500\n👉 Ver más en https://tusitio.com");
}

// Webhook verificación
app.get("/webhook", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
        return res.status(200).send(challenge);
    }
    return res.sendStatus(403);
});

// Webhook mensajes
app.post("/webhook", async (req, res) => {
    try {
        const msg = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
        if (msg) {
            const from = msg.from;
            let choice = msg.text?.body?.trim().toLowerCase() || "";

            if (msg.type === "interactive") {
                choice = msg.interactive?.button_reply?.id || "";
            }

            if (choice === "1" || choice === "opcion_1") {
                await sendText(from, "ℹ️ Info: horarios, envíos y medios de pago.");
            } else if (choice === "2" || choice === "opcion_2") {
                await sendCatalog(from);
            } else if (choice === "3" || choice === "opcion_3") {
                await sendText(from, "👤 Te deriva con un agente.");
            } else {
                await sendButtonsMenu(from);
            }
        }
        res.sendStatus(200);
    } catch (e) {
        console.error(e);
        res.sendStatus(200);
    }
});

app.get("/", (_req, res) => res.send("OK"));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Bot online en puerto", PORT));

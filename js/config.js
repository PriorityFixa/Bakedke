/* =========================================================
   BAKERY DETAILS. Edit this file; the whole site uses it.
========================================================= */
const SHOP = {
    name: "Baked.Ke",
    town: "Nairobi",

    // WhatsApp / phone in the form 2547XXXXXXXX. Leave "" to hide the WhatsApp buttons.
    whatsapp: "",

    // Where customers collect. SAMPLE text: replace with the real place and hours.
    pickup: "We send you the pickup directions when we confirm your order.",

    // The bakery's own payments Worker, e.g. "https://home-bakery-api.yourname.workers.dev"
    // (no slash at the end). While this is "", the site runs as a PREVIEW:
    // everything works, but no M-Pesa prompt is sent and no money is taken.
    api: "",

    // Days of notice needed, counted from today. SAMPLE values.
    noticeDays: { cakes: 2, bread: 1, granola: 1, cookies: 1 },

    // Used only in preview. The live areas and fees come from the Worker (DELIVERY_AREAS).
    previewAreas: [
        { id: "kilimani", name: "Kilimani", fee: 200 },
        { id: "westlands", name: "Westlands", fee: 250 },
        { id: "cbd", name: "Nairobi CBD", fee: 150 }
    ]
};

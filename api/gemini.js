const json = (res, status, body) => res.status(status).json(body);

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed." });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json(res, 503, { error: "The AI assistant is not configured yet. Please try again later." });

  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > 1200) {
    return json(res, 400, { error: "Please enter a message of up to 1,200 characters." });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "You are SITA Tour & Travels' helpful travel assistant. Answer politely and clearly. Help with destination ideas, itinerary planning, package questions, travel preparation and general travel information. Do not claim a booking is confirmed, do not invent live prices or availability, and direct booking/payment questions to the SITA team. Ask for a destination, dates, budget or traveller count when needed. Keep answers concise."
            }]
          },
          contents: [{ role: "user", parts: [{ text: message }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 500 }
        })
      }
    );

    const data = await upstream.json();
    if (!upstream.ok) {
      console.error("Gemini API error:", data);
      return json(res, 502, { error: "The travel assistant is temporarily unavailable." });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n")
      .trim();

    if (!answer) return json(res, 502, { error: "The assistant could not prepare an answer. Please try again." });
    return json(res, 200, { answer });
  } catch (error) {
    console.error("Gemini request failed:", error);
    return json(res, 502, { error: "Could not connect to the travel assistant. Please try again." });
  }
}

const json = (res, status, body) => res.status(status).json(body);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed." });

  const { RESEND_API_KEY, SITA_BOOKING_EMAIL, SITA_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !SITA_BOOKING_EMAIL || !SITA_FROM_EMAIL) {
    return json(res, 503, { error: "Online booking email is not configured yet. Please contact SITA directly." });
  }

  const body = req.body || {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const packageName = typeof body.package === "string" ? body.package.trim() : "";
  const date = typeof body.date === "string" ? body.date : "";
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : "";
  const extras = Array.isArray(body.extras) ? body.extras.filter(x =>
    ["airport", "insurance", "veg"].includes(x)
  ) : [];

  const allowedPackages = ["Sunset Beach Escape", "Alpine Adventure", "Heritage City Break"];
  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !allowedPackages.includes(packageName) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return json(res, 400, { error: "Please check your name, email, package and travel date." });
  }
  if (date < new Date().toISOString().slice(0, 10)) {
    return json(res, 400, { error: "Please choose a future travel date." });
  }

  const reference = "SITA-" + crypto.randomUUID().slice(0, 8).toUpperCase();
  const extrasText = extras.length ? extras.join(", ") : "None";
  const safe = {
    name: escapeHtml(name),
    email: escapeHtml(email),
    packageName: escapeHtml(packageName),
    date: escapeHtml(date),
    extras: escapeHtml(extrasText),
    notes: escapeHtml(notes || "None"),
    reference
  };

  const emailPayloads = [
    {
      from: SITA_FROM_EMAIL,
      to: [SITA_BOOKING_EMAIL],
      reply_to: email,
      subject: `New SITA booking request — ${reference}`,
      html: `<h2>New booking request</h2><p><b>Reference:</b> ${safe.reference}</p><p><b>Name:</b> ${safe.name}</p><p><b>Email:</b> ${safe.email}</p><p><b>Package:</b> ${safe.packageName}</p><p><b>Travel date:</b> ${safe.date}</p><p><b>Extras:</b> ${safe.extras}</p><p><b>Notes:</b> ${safe.notes}</p><p>This is a booking request, not a confirmed reservation.</p>`
    },
    {
      from: SITA_FROM_EMAIL,
      to: [email],
      subject: `We received your SITA travel request — ${reference}`,
      html: `<h2>Thank you, ${safe.name}!</h2><p>We received your request for <b>${safe.packageName}</b> starting on <b>${safe.date}</b>.</p><p>Your reference is <b>${safe.reference}</b>.</p><p>This is a request receipt, not a confirmed booking. The SITA team will contact you to confirm availability and final details.</p>`
    }
  ];

  try {
    const results = await Promise.all(emailPayloads.map(payload =>
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      })
    ));

    const responses = await Promise.all(results.map(response => response.json()));
    if (results.some(response => !response.ok)) {
      console.error("Resend delivery error:", responses);
      return json(res, 502, { error: "Your request could not be emailed. Please contact SITA directly." });
    }

    return json(res, 200, {
      success: true,
      reference,
      message: "Your request was emailed to you and the SITA team. It is not yet a confirmed booking."
    });
  } catch (error) {
    console.error("Booking email failed:", error);
    return json(res, 502, { error: "Could not send booking emails. Please try again or contact SITA." });
  }
}

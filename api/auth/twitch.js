const crypto = require("crypto");

module.exports = (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Método no permitido");
  }

  const clientId = process.env.TWITCH_CLIENT_ID;
  const redirectUri = process.env.TWITCH_REDIRECT_URI;
  if (!clientId || !redirectUri) {
    return res.status(500).send("Falta configurar Twitch en las variables de Vercel.");
  }

  const state = crypto.randomBytes(32).toString("hex");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "",
    state
  });

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Set-Cookie",
    `g7_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`
  );
  return res.redirect(302, `https://id.twitch.tv/oauth2/authorize?${params.toString()}`);
};

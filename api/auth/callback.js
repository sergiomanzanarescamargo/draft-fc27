const crypto = require("crypto");
const { parseCookies, createSession } = require("../_lib/session");

const CLEAR_STATE = "g7_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  try {
    const { code, state, error } = req.query || {};
    const savedState = parseCookies(req).g7_state;

    if (error || !code) {
      res.setHeader("Set-Cookie", CLEAR_STATE);
      return res.redirect(302, "/?twitch=denied");
    }

    if (!state || !savedState) {
      res.setHeader("Set-Cookie", CLEAR_STATE);
      return res.status(403).send("No se pudo verificar la solicitud de Twitch. Vuelve a intentarlo.");
    }

    const a = Buffer.from(String(state));
    const b = Buffer.from(String(savedState));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.setHeader("Set-Cookie", CLEAR_STATE);
      return res.status(403).send("La comprobación de seguridad ha fallado. Vuelve a intentarlo.");
    }

    const clientId = process.env.TWITCH_CLIENT_ID;
    const clientSecret = process.env.TWITCH_CLIENT_SECRET;
    const redirectUri = process.env.TWITCH_REDIRECT_URI;
    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error("Faltan variables de Twitch en Vercel.");
    }

    const tokenResponse = await fetch("https://id.twitch.tv/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code: String(code),
        grant_type: "authorization_code",
        redirect_uri: redirectUri
      })
    });

    if (!tokenResponse.ok) {
      console.error("Twitch token exchange failed:", await tokenResponse.text());
      throw new Error("Twitch no ha podido completar el inicio de sesión.");
    }

    const tokenData = await tokenResponse.json();
    const userResponse = await fetch("https://api.twitch.tv/helix/users", {
      headers: {
        "Client-Id": clientId,
        "Authorization": `Bearer ${tokenData.access_token}`
      }
    });

    if (!userResponse.ok) throw new Error("No se pudo obtener el perfil de Twitch.");
    const userData = await userResponse.json();
    const twitchUser = userData.data && userData.data[0];
    if (!twitchUser) throw new Error("Twitch no ha devuelto un perfil.");

    const user = {
      id: twitchUser.id,
      username: twitchUser.login,
      displayName: twitchUser.display_name,
      avatar: twitchUser.profile_image_url
    };

    const session = createSession(user);
    res.setHeader("Set-Cookie", [
      CLEAR_STATE,
      `g7_session=${encodeURIComponent(session)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`
    ]);
    return res.redirect(302, "/?twitch=success");
  } catch (err) {
    console.error("Twitch OAuth error:", err.message);
    res.setHeader("Set-Cookie", CLEAR_STATE);
    return res.redirect(302, "/?twitch=error");
  }
};

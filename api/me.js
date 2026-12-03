const { readSession } = require("./_lib/session");

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método no permitido" });
  }
  const user = readSession(req);
  return res.status(200).json({ loggedIn: Boolean(user), user: user || null });
};

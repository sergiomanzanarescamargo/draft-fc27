module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método no permitido" });
  }
  res.setHeader("Set-Cookie",
    "g7_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"
  );
  return res.status(200).json({ success: true });
};

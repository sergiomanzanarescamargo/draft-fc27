document.addEventListener("DOMContentLoaded", async () => {
  const container = document.getElementById("twitch-auth");
  if (!container) return;

  const status = document.getElementById("twitch-auth-status");
  const params = new URLSearchParams(window.location.search);
  const result = params.get("twitch");

  if (status && result) {
    const messages = {
      success: "¡Has iniciado sesión con Twitch!",
      denied: "Has cancelado el inicio de sesión con Twitch.",
      error: "No se pudo iniciar sesión. Inténtalo de nuevo."
    };
    status.textContent = messages[result] || "";
    params.delete("twitch");
    const query = params.toString();
    history.replaceState({}, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
  }

  try {
    const response = await fetch("/api/me", {
      credentials: "same-origin",
      cache: "no-store"
    });
    if (!response.ok) throw new Error("No se pudo comprobar la sesión");
    const data = await response.json();
    container.replaceChildren();

    if (data.loggedIn && data.user) {
      const user = data.user;
      const profile = document.createElement("div");
      profile.className = "g7-twitch-user";

      const avatar = document.createElement("img");
      avatar.src = user.avatar;
      avatar.alt = "Foto de perfil de Twitch";
      avatar.referrerPolicy = "no-referrer";

      const name = document.createElement("span");
      name.className = "g7-twitch-name";
      name.textContent = user.displayName || user.username;

      const logout = document.createElement("button");
      logout.type = "button";
      logout.className = "g7-twitch-logout";
      logout.textContent = "Cerrar sesión";
      logout.addEventListener("click", async () => {
        logout.disabled = true;
        try {
          const result = await fetch("/api/logout", {
            method: "POST",
            credentials: "same-origin"
          });
          if (!result.ok) throw new Error("No se pudo cerrar sesión");
          window.location.reload();
        } catch {
          logout.disabled = false;
          if (status) status.textContent = "No se pudo cerrar sesión. Vuelve a intentarlo.";
        }
      });

      profile.append(avatar, name, logout);
      container.append(profile);
    } else {
      const login = document.createElement("a");
      login.href = "/api/auth/twitch";
      login.className = "g7-twitch-login";
      login.textContent = "◉ Iniciar sesión con Twitch";
      container.append(login);
    }
  } catch (err) {
    console.error("GameSpeed7 Twitch:", err);
    if (status) status.textContent = "No se ha podido comprobar la conexión con Twitch.";
  }
});

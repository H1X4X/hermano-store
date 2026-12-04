/* ==========================================================================
   HERMANØ — Petit client Supabase sans dépendance
   - Insertion des commandes (clé anon, protégée par RLS)
   - Connexion admin (email / mot de passe)
   - Lecture et mise à jour des commandes (session admin)
   ========================================================================== */

(() => {
  "use strict";

  const CFG = window.HERMANO_CONFIG || {};
  const BASE = String(CFG.supabaseUrl || "").replace(/\/+$/, "");
  const KEY = String(CFG.supabaseAnonKey || "");
  const SESSION_KEY = "hermano_admin_session_v1";

  /* Une clé « secret » ne doit jamais se retrouver dans le navigateur. */
  function legacyRole(key) {
    if (!key.startsWith("eyJ")) return "";
    try {
      const part = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      const payload = JSON.parse(atob(part + "===".slice((part.length + 3) % 4)));
      return payload.role || "";
    } catch (error) {
      return "";
    }
  }

  const secretKey =
    KEY.startsWith("sb_secret_") || legacyRole(KEY) === "service_role";

  if (secretKey) {
    console.error(
      "HERMANØ : la clé Supabase fournie est une clé secrète. Utilise la clé publique (anon / publishable)."
    );
  }

  const configured =
    !secretKey &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(BASE) &&
    KEY.length > 20;

  /* Les clés publishable ne sont pas des JWT : elles vont uniquement dans
     l'en-tête « apikey ». « Authorization » sert au jeton de l'admin. */
  const baseHeaders = (token) => {
    const headers = { apikey: KEY, "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  };

  async function request(path, options = {}) {
    if (!configured) throw new Error("Supabase n'est pas configuré.");

    const response = await fetch(BASE + path, options);
    const raw = await response.text();
    let data = null;

    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch (error) {
        data = raw;
      }
    }

    if (!response.ok) {
      const message =
        (data && (data.msg || data.message || data.error_description || data.error)) ||
        `Erreur ${response.status}`;
      const error = new Error(message);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  }

  /* ----------------------------- Session ----------------------------- */

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch (error) {
      return null;
    }
  }

  function setSession(session) {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      /* stockage indisponible */
    }
  }

  const isFresh = (session) =>
    Boolean(
      session &&
        session.access_token &&
        session.expires_at &&
        Date.now() < session.expires_at - 60000
    );

  function normalizeSession(data, previous = {}) {
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token || previous.refresh_token,
      expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      email: (data.user && data.user.email) || previous.email || "",
      user_id: (data.user && data.user.id) || previous.user_id || ""
    };
  }

  async function signIn(email, password) {
    const data = await request("/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: baseHeaders(),
      body: JSON.stringify({ email, password })
    });

    const session = normalizeSession(data);
    setSession(session);
    return session;
  }

  async function refresh(session) {
    if (!session || !session.refresh_token) throw new Error("Session expirée.");

    const data = await request("/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: baseHeaders(),
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });

    const next = normalizeSession(data, session);
    setSession(next);
    return next;
  }

  async function ensureSession() {
    const session = getSession();
    if (!session) return null;
    if (isFresh(session)) return session;

    try {
      return await refresh(session);
    } catch (error) {
      setSession(null);
      return null;
    }
  }

  async function signOut() {
    const session = getSession();
    setSession(null);

    if (session && session.access_token) {
      try {
        await fetch(BASE + "/auth/v1/logout", {
          method: "POST",
          headers: baseHeaders(session.access_token)
        });
      } catch (error) {
        /* déconnexion locale suffisante */
      }
    }
  }

  /* ---------------------------- Commandes ---------------------------- */

  async function insertOrder(order) {
    if (!configured) return null;

    return request("/rest/v1/orders", {
      method: "POST",
      headers: { ...baseHeaders(), Prefer: "return=minimal" },
      body: JSON.stringify(order),
      keepalive: true
    });
  }

  async function listOrders(session) {
    return request("/rest/v1/orders?select=*&order=created_at.desc", {
      headers: baseHeaders(session.access_token)
    });
  }

  async function updateStatus(session, id, status) {
    return request(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...baseHeaders(session.access_token), Prefer: "return=minimal" },
      body: JSON.stringify({ status })
    });
  }

  window.HermanoDB = {
    configured,
    getSession,
    signIn,
    ensureSession,
    signOut,
    insertOrder,
    listOrders,
    updateStatus
  };
})();

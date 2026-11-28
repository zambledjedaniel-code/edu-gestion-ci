// EDU GESTION CI — configuration publique Supabase
// Remplace uniquement les deux valeurs ci-dessous.
// N'insère JAMAIS une clé service_role ou secret dans ce fichier.
const SUPABASE_URL = "https://zlzaulfkiscdfvkpyagj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_IiMDAGctwj8lWuQLe_J9BA_eNYQrRHM";

// Intégration Telegram Mini App
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const hasConfig =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("COLLER_ICI") &&
  !SUPABASE_ANON_KEY.includes("COLLER_ICI") &&
  SUPABASE_ANON_KEY.length > 20;

const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const setupNotice = document.getElementById("setupNotice");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");
let supabaseClient = null;

const roleNames = {
  admin: "Administrateur",
  teacher: "Enseignant",
  educator: "Éducateur"
};

const modulesByRole = {
  admin: [
    ["Élèves", "Inscription et dossiers des élèves"],
    ["Personnel", "Comptes et affectations"],
    ["Notes & bulletins", "Évaluations, moyennes et bulletins"],
    ["Présences", "Suivi des absences et retards"],
    ["Classes & matières", "Organisation pédagogique"],
    ["Exports", "Documents PDF et Excel"]
  ],
  teacher: [
    ["Mes classes", "Classes qui vous sont attribuées"],
    ["Mes notes", "Saisie et suivi des évaluations"],
    ["Mes élèves", "Listes de vos classes"]
  ],
  educator: [
    ["Présences", "Appel, absences et retards"],
    ["Élèves", "Consultation des élèves"],
    ["Suivi", "État des présences de l'établissement"]
  ]
};

function showDashboard(profile, email) {
  loginPanel.classList.add("hidden");
  dashboard.classList.remove("hidden");
  document.getElementById("welcomeTitle").textContent =
    `Bonjour ${profile.full_name || email}`;
  document.getElementById("roleLabel").textContent =
    `${roleNames[profile.role] || profile.role} · ${profile.status}`;
  const tiles = document.getElementById("tiles");
  tiles.replaceChildren();
  (modulesByRole[profile.role] || []).forEach(([name, description]) => {
    const card = document.createElement("div");
    card.className = "tile";
    card.textContent = name;
    const detail = document.createElement("span");
    detail.textContent = description;
    card.appendChild(detail);
    tiles.appendChild(card);
  });
}

async function loadProfile(user) {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("full_name, role, status")
    .eq("id", user.id)
    .single();

  if (error) throw new Error("Compte connecté, mais profil introuvable. Vérifie la ligne correspondante dans public.profiles.");
  if (data.status !== "active") {
    await supabaseClient.auth.signOut();
    throw new Error("Ton compte n'est pas encore activé par l'administrateur.");
  }
  if (!["admin", "teacher", "educator"].includes(data.role)) {
    await supabaseClient.auth.signOut();
    throw new Error("Rôle utilisateur non reconnu. Contacte l'administrateur.");
  }
  showDashboard(data, user.email);
}

if (!hasConfig) {
  setupNotice.classList.remove("hidden");
} else {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  supabaseClient.auth.getSession().then(async ({ data, error }) => {
    if (error) return;
    if (data.session) {
      try { await loadProfile(data.session.user); }
      catch (e) { loginMessage.textContent = e.message; }
    }
  });
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!hasConfig) {
    loginMessage.textContent = "La configuration Supabase n'est pas encore renseignée.";
    return;
  }
  loginButton.disabled = true;
  loginButton.textContent = "Connexion...";
  loginMessage.textContent = "";
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    loginMessage.textContent = "Connexion impossible : vérifie ton e-mail et ton mot de passe.";
  } else {
    try {
      await loadProfile(data.user);
    } catch (e) {
      loginMessage.textContent = e.message;
    }
  }
  loginButton.disabled = false;
  loginButton.textContent = "Se connecter";
});

document.getElementById("logoutButton").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  dashboard.classList.add("hidden");
  loginPanel.classList.remove("hidden");
  loginForm.reset();
  loginMessage.textContent = "";
});

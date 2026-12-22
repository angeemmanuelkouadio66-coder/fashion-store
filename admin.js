const URL_BASE = "https://kjaasrcxllgiralljfxb.supabase.co";
const KEY = "sb_publishable_4CC3ZJ-YNnTqHYPjwZKiDA_8SWZ9FKi";
let token = null;

const info = document.getElementById("info");
const liste = document.getElementById("liste");

async function api(chemin, options = {}) {
  const headers = { apikey: KEY, ...options.headers };
  if (token) headers.Authorization = "Bearer " + token;
  const r = await fetch(URL_BASE + chemin, { ...options, headers });
  if (!r.ok) throw new Error(r.status === 401 ? "Session expirée, actualisez la page." : "Action refusée (" + r.status + ")");
  const texte = await r.text();
  return texte ? JSON.parse(texte) : null;
}

const json = (method, corps) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });

document.getElementById("connexion").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  try {
    const s = await api("/auth/v1/token?grant_type=password", json("POST", { email: f.email.value, password: f.password.value }));
    token = s.access_token;
    const admin = await api("/rest/v1/admins?select=user_id");
    if (!admin.length) { token = null; info.textContent = "Ce compte n'est pas administrateur."; return; }
    f.hidden = true;
    document.getElementById("espace").hidden = false;
    info.textContent = "";
    await charger();
  } catch (err) {
    info.textContent = "Connexion impossible. Vérifiez l'e-mail et le mot de passe.";
  }
});

document.getElementById("ajout").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const bouton = f.querySelector("button");
  const photo = f.photo.files[0];
  if (photo.size > 5 * 1024 * 1024) { info.textContent = "Photo trop lourde (5 Mo maximum)."; return; }
  bouton.disabled = true;
  info.textContent = "Envoi en cours…";
  try {
    const fichier = Date.now() + "." + photo.type.split("/")[1];
    await api("/storage/v1/object/produits/" + fichier, { method: "POST", headers: { "Content-Type": photo.type }, body: photo });
    await api("/rest/v1/products", json("POST", {
      name: f.name.value.trim(),
      category: f.category.value,
      price: f.price.value ? Number(f.price.value) : null,
      sizes: f.sizes.value.trim() || null,
      image_url: URL_BASE + "/storage/v1/object/public/produits/" + fichier
    }));
    f.reset();
    info.textContent = "Article ajouté.";
    await charger();
  } catch (err) {
    info.textContent = err.message;
  }
  bouton.disabled = false;
});

function action(texte, faire) {
  const b = document.createElement("button");
  b.textContent = texte;
  b.onclick = async () => {
    try { await faire(); await charger(); }
    catch (err) { info.textContent = err.message; }
  };
  return b;
}

async function charger() {
  const articles = await api("/rest/v1/products?select=*&order=created_at.desc");
  liste.replaceChildren();
  for (const a of articles) {
    const li = document.createElement("li");
    li.append(`${a.name} : ${a.price ?? "sans prix"} ${a.available ? "" : "(masqué)"}`, document.createElement("br"));
    const chemin = "/rest/v1/products?id=eq." + a.id;
    li.append(
      action(a.available ? "Masquer" : "Afficher", () => api(chemin, json("PATCH", { available: !a.available }))),
      action("Supprimer", async () => { if (confirm("Supprimer cet article ?")) await api(chemin, { method: "DELETE" }); })
    );
    liste.append(li);
  }
}

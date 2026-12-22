const WHATSAPP = "2250585213369";
const SUPABASE_URL = "https://kjaasrcxllgiralljfxb.supabase.co";
const SUPABASE_KEY = "sb_publishable_4CC3ZJ-YNnTqHYPjwZKiDA_8SWZ9FKi";

const $ = id => document.getElementById(id);
const quand = (id, evenement, action) => $(id)?.addEventListener(evenement, action);
let articles = [], categorie = "Tous", choisi = null, messageCommande = "", favs = [];
try { favs = JSON.parse(localStorage.getItem("favoris")) || []; } catch (e) {}

const prixTexte = a => a.price === null ? "Prix sur demande" : a.price.toLocaleString("fr-FR") + " FCFA";
const lienWa = t => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const texteCommande = (a, taille) => `Bonjour, je souhaite commander : ${a.name}${taille ? ", taille " + taille : ""}.\nPrix : ${prixTexte(a)}.\nEst-il disponible ?`;

function creer(balise, texte, classe) {
  const el = document.createElement(balise);
  if (texte) el.textContent = texte;
  if (classe) el.className = classe;
  return el;
}
function image(a) {
  const img = creer("img");
  img.src = a.image_url; img.alt = a.name; img.loading = "lazy";
  return img;
}
function commander(message) {
  if (!$("client")) return window.open(lienWa(message), "_blank");
  messageCommande = message;
  $("fiche")?.close(); $("mes-favoris")?.close();
  $("client").showModal();
}
function boutonCommande(a) {
  const b = creer("button", "Ajouter au panier", "bouton");
  b.onclick = () => { ajouter(a); b.textContent = "Ajouté ✓"; };
  return b;
}
}
function majFavoris() {
  if ($("badge")) $("badge").textContent = favs.length;
  try { localStorage.setItem("favoris", JSON.stringify(favs)); } catch (e) {}
  document.querySelectorAll(".coeur").forEach(b => b.textContent = favs.includes(Number(b.dataset.id)) ? "♥" : "♡");
}
function basculer(id) {
  favs = favs.includes(id) ? favs.filter(x => x !== id) : [...favs, id];
  majFavoris();
}
function carte(a) {
  const c = creer("article", "", "carte");
  const photo = creer("div", "", "photo");
    const coeur = creer("button", "", favs.includes(a.id) ? "coeur actif" : "coeur");
  coeur.dataset.id = a.id;
  coeur.setAttribute("aria-label", "Favori : " + a.name);
  coeur.onclick = () => basculer(a.id);
  photo.append(a.image_url ? image(a) : creer("span", "Photo à venir"), coeur);
  const corps = creer("div", "", "corps");
  const details = creer("button", "Voir les détails", "details");
  details.onclick = () => ouvrir(a);
  corps.append(creer("small", a.category), creer("h3", a.name), creer("strong", prixTexte(a)), details, boutonCommande(a));
  c.append(photo, corps);
  return c;
}
function afficher() {
  const net = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const mot = net($("recherche").value.trim());
  const liste = articles.filter(a => (categorie === "Tous" || a.category === categorie) && net(a.name).includes(mot));
  $("grille").replaceChildren(...liste.map(carte));
  $("message").textContent = liste.length ? "" : "Aucun article trouvé.";
}
function filtrer(cat) {
  categorie = cat;
    document.querySelectorAll(".coeur").forEach(b => b.classList.toggle("actif", favs.includes(Number(b.dataset.id))));
  afficher();
}
function ouvrir(a) {
  choisi = a;
  $("fiche-nom").textContent = a.name;
  $("fiche-info").textContent = `${a.category} · ${prixTexte(a)}`;
  $("fiche-image").hidden = !a.image_url;
  if (a.image_url) $("fiche-image").src = a.image_url;
  const tailles = (a.sizes || "").split(",").map(t => t.trim()).filter(Boolean);
  $("fiche-taille").replaceChildren(...tailles.map(t => new Option(t, t)));
  $("bloc-taille").hidden = !tailles.length;
  $("fiche").showModal();
}
function montrerFavoris() {
  const liste = articles.filter(a => favs.includes(a.id));
  $("liste-favoris").replaceChildren(...liste.map(a => {
    const ligne = creer("div");
    const retirer = creer("button", "Retirer");
    retirer.onclick = () => { basculer(a.id); montrerFavoris(); };
    ligne.append(creer("strong", a.name), creer("span", prixTexte(a)), boutonCommande(a), retirer);
    return ligne;
  }));
  if (!liste.length) $("liste-favoris").textContent = "Aucun favori. Touchez un cœur.";
  if (!$("mes-favoris").open) $("mes-favoris").showModal();
}
function menu(ouvert) {
  $("nav").classList.toggle("ouvert", ouvert);
  $("menu").setAttribute("aria-expanded", ouvert);
}

quand("menu", "click", () => menu(!$("nav").classList.contains("ouvert")));
quand("nav", "click", e => {
  const lien = e.target.closest("a");
  if (lien) { menu(false); filtrer(lien.dataset.aller || "Tous"); }
});
quand("filtres", "click", e => { const b = e.target.closest("button"); if (b) filtrer(b.dataset.cat); });
quand("recherche", "input", afficher);
quand("fermer", "click", () => $("fiche").close());
quand("favoris", "click", montrerFavoris);
quand("client-annuler", "click", () => $("client").close());
quand("fiche-commande", "click", e => {
  e.preventDefault();
  commander(texteCommande(choisi, $("fiche-taille").value));
});
quand("client-form", "submit", e => {
  e.preventDefault();
  const f = e.target.elements;
  $("client").close();
  window.open(lienWa(`${messageCommande}\n\nNom : ${f.nom.value}\nNuméro : ${f.tel.value}\nVille / quartier : ${f.lieu.value}`), "_blank");
});
document.querySelectorAll("[data-wa]").forEach(a => {
  a.href = lienWa("Bonjour Fashion Store Boutique, je souhaite des informations.");
  a.target = "_blank";
});
document.addEventListener("pointerdown", e => {
  const b = e.target.closest("button, .bouton");
  if (!b) return;
  const z = b.getBoundingClientRect();
  const onde = creer("span", "", "onde");
  onde.style.left = e.clientX - z.left + "px";
  onde.style.top = e.clientY - z.top + "px";
  b.append(onde);
  setTimeout(() => onde.remove(), 500);
});

async function charger() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/products?select=*&available=is.true&order=created_at.desc`, { headers: { apikey: SUPABASE_KEY } });
    if (!r.ok) throw new Error(r.status);
    articles = await r.json();
    afficher();
    const recents = articles.filter(a => a.image_url);
    if (recents.length) {
      $("vitrine").replaceChildren(image(recents[0]));
      $("recents").replaceChildren(...recents.slice(0, 4).map(carte));
      $("nouveautes").hidden = false;
    }
  } catch (e) {
    console.error(e);
    $("message").textContent = "Impossible de charger les articles. Actualisez la page.";
  }
}
majFavoris();
charger();
// Panier, gardé sur le téléphone du visiteur
let panier = [];
try { panier = JSON.parse(localStorage.getItem("panier")) || []; } catch (e) {}

const tailles = a => (a.sizes || "").split(",").map(t => t.trim()).filter(Boolean);
const lignes = () => panier.map(l => ({ ...l, a: articles.find(a => a.id === l.id) })).filter(l => l.a);

function sauver() {
  try { localStorage.setItem("panier", JSON.stringify(panier)); } catch (e) {}
  $("nb-panier").textContent = panier.reduce((n, l) => n + l.qte, 0);
}

function ajouter(a, n = 1) {
  const ligne = panier.find(l => l.id === a.id);
  if (ligne) ligne.qte += n;
  else panier.push({ id: a.id, qte: 1, taille: tailles(a)[0] || "" });
  panier = panier.filter(l => l.qte > 0);
  sauver();
}

function totalTexte() {
  const l = lignes();
  const somme = l.reduce((s, x) => s + (x.a.price || 0) * x.qte, 0);
  const inconnu = l.some(x => x.a.price === null) ? " + articles au prix à confirmer" : "";
  return `Total hors livraison : ${somme.toLocaleString("fr-FR")} FCFA${inconnu}`;
}

function montrerPanier() {
  $("liste-panier").replaceChildren(...lignes().map(l => {
    const div = creer("div", "", "ligne");
    const moins = creer("button", "−");
    const plus = creer("button", "+");
    moins.onclick = () => { ajouter(l.a, -1); montrerPanier(); };
    plus.onclick = () => { ajouter(l.a); montrerPanier(); };
    div.append(creer("strong", `${l.a.name} : ${prixTexte(l.a)}`), moins, creer("span", l.qte), plus);
    if (tailles(l.a).length) {
      const choix = creer("select");
      choix.append(...tailles(l.a).map(t => new Option("Taille " + t, t)));
      choix.value = l.taille;
      choix.onchange = () => { panier.find(x => x.id === l.id).taille = choix.value; sauver(); };
      div.append(choix);
    }
    return div;
  }));
  const vide = !lignes().length;
  $("total").textContent = vide ? "Votre panier est vide." : totalTexte();
  $("valider").hidden = vide;
  if (!$("panier").open) $("panier").showModal();
}

// Bouton « Ajouter au panier » sur chaque article
const carteSansPanier = carte;
carte = a => {
  const c = carteSansPanier(a);
  const b = creer("button", "Ajouter au panier", "ajout");
  b.onclick = () => { ajouter(a); b.textContent = "Ajouté ✓"; };
  c.querySelector(".corps").append(b);
  return c;
};

$("btn-panier").onclick = montrerPanier;
$("valider").onclick = () => {
  const detail = lignes().map(l => `- ${l.qte} x ${l.a.name}${l.taille ? " (taille " + l.taille + ")" : ""} : ${prixTexte(l.a)}`).join("\n");
  $("panier").close();
  commander(`Bonjour, je souhaite commander :\n${detail}\n${totalTexte()}`);
};
sauver();

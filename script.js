// Numéro de la boutique : modifiez-le ici (les liens WhatsApp suivent)
const WHATSAPP = "2250585213369";
const SUPABASE_URL = "https://kjaasrcxllgiralljfxb.supabase.co";
const SUPABASE_KEY = "sb_publishable_4CC3ZJ-YNnTqHYPjwZKiDA_8SWZ9FKi";

const $ = id => document.getElementById(id);
let articles = [], categorie = "Tous", choisi = null;

const prixTexte = a => a.price === null ? "Prix sur demande" : a.price.toLocaleString("fr-FR") + " FCFA";
const lienWa = texte => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texte)}`;
const commande = (a, taille = "") => lienWa(`Bonjour, je souhaite commander : ${a.name}${taille ? ", taille " + taille : ""}.\nPrix : ${prixTexte(a)}.\nEst-il disponible ? Merci de me préciser les tailles et la livraison.`);

function creer(balise, texte, classe) {
  const el = document.createElement(balise);
  if (texte) el.textContent = texte;
  if (classe) el.className = classe;
  return el;
}

function image(a) {
  const img = creer("img");
  img.src = a.image_url;
  img.alt = a.name;
  img.loading = "lazy";
  return img;
}

function carte(a) {
  const c = creer("article", "", "carte");
  const photo = creer("div", "", "photo");
  photo.append(a.image_url ? image(a) : creer("span", "Photo à venir"));
  const corps = creer("div", "", "corps");
  const details = creer("button", "Voir les détails");
  details.onclick = () => ouvrir(a);
  const lien = creer("a", "COMMANDER", "bouton");
  lien.href = commande(a);
  lien.target = "_blank";
  lien.rel = "noopener";
  corps.append(creer("small", a.category), creer("h3", a.name), creer("strong", prixTexte(a)), details, lien);
  c.append(photo, corps);
  return c;
}

function afficher() {
  const net = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const mot = net($("recherche").value.trim());
  const liste = articles.filter(a => (categorie === "Tous" || a.category === categorie) && net(a.name).includes(mot));
  $("grille").replaceChildren(...liste.map(carte));
  $("message").textContent = liste.length ? "" : "Aucun article trouvé pour le moment.";
}

function filtrer(cat) {
  categorie = cat;
  document.querySelectorAll("#filtres button").forEach(b => b.setAttribute("aria-pressed", b.dataset.cat === cat));
  afficher();
}

function ouvrir(a) {
  choisi = a;
  $("fiche-nom").textContent = a.name;
  $("fiche-info").textContent = `${a.category} · ${prixTexte(a)}`;
  $("fiche-image").hidden = !a.image_url;
  if (a.image_url) { $("fiche-image").src = a.image_url; $("fiche-image").alt = a.name; }
  const tailles = (a.sizes || "").split(",").map(t => t.trim()).filter(Boolean);
  $("fiche-taille").replaceChildren(...tailles.map(t => new Option(t, t)));
  $("bloc-taille").hidden = !tailles.length;
  $("fiche-commande").href = commande(a, $("fiche-taille").value);
  $("fiche").showModal();
}

function menu(ouvert) {
  $("nav").classList.toggle("ouvert", ouvert);
  $("menu").setAttribute("aria-expanded", ouvert);
}

$("menu").onclick = () => menu(!$("nav").classList.contains("ouvert"));
$("nav").onclick = e => {
  const lien = e.target.closest("a");
  if (!lien) return;
  menu(false);
  filtrer(lien.dataset.aller || "Tous");
};
$("filtres").onclick = e => { const b = e.target.closest("button"); if (b) filtrer(b.dataset.cat); };
$("recherche").oninput = afficher;
$("fermer").onclick = () => $("fiche").close();
$("fiche-taille").onchange = () => $("fiche-commande").href = commande(choisi, $("fiche-taille").value);
document.querySelectorAll("[data-wa]").forEach(a => {
  a.href = lienWa("Bonjour Fashion Store Boutique, je souhaite des informations sur vos articles.");
  a.target = "_blank";
  a.rel = "noopener";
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

charger();
// Formulaire avant l'envoi de la commande
let messageCommande = "";

document.addEventListener("click", e => {
  const lien = e.target.closest("a[href^='https://wa.me']");
  if (!lien) return;
  const texte = new URL(lien.href).searchParams.get("text") || "";
  if (!texte.startsWith("Bonjour, je souhaite commander")) return;
  e.preventDefault();
  messageCommande = texte;
  $("fiche").close();
  $("client").showModal();
});

$("client-annuler").onclick = () => $("client").close();

$("client-form").onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  const infos = `\n\nNom : ${f.nom.value.trim()}\nNuméro : ${f.tel.value.trim()}\nVille / quartier : ${f.lieu.value.trim()}`;
  $("client").close();
  window.open(lienWa(messageCommande + infos), "_blank", "noopener");
};

// Animation en onde au toucher d'un bouton
document.addEventListener("pointerdown", e => {
  const bouton = e.target.closest("button, .bouton");
  if (!bouton) return;
  const zone = bouton.getBoundingClientRect();
  const onde = creer("span", "", "onde");
  onde.style.left = e.clientX - zone.left + "px";
  onde.style.top = e.clientY - zone.top + "px";
  bouton.append(onde);
  setTimeout(() => onde.remove(), 500);
});
// Favoris, gardés sur le téléphone du visiteur
let favs = [];
try { favs = JSON.parse(localStorage.getItem("favoris")) || []; } catch (e) {}

function majFavoris() {
  $("badge").textContent = favs.length;
  try { localStorage.setItem("favoris", JSON.stringify(favs)); } catch (e) {}
  document.querySelectorAll(".coeur").forEach(b => {
    const actif = favs.includes(Number(b.dataset.id));
    b.textContent = actif ? "♥" : "♡";
    b.setAttribute("aria-pressed", actif);
  });
}

function basculer(id) {
  favs = favs.includes(id) ? favs.filter(x => x !== id) : [...favs, id];
  majFavoris();
}

// Ajoute un cœur sur chaque carte
const carteSansCoeur = carte;
carte = a => {
  const c = carteSansCoeur(a);
  const coeur = creer("button", favs.includes(a.id) ? "♥" : "♡", "coeur");
  coeur.dataset.id = a.id;
  coeur.setAttribute("aria-label", "Favori : " + a.name);
  coeur.onclick = () => basculer(a.id);
  c.querySelector(".photo").append(coeur);
  return c;
};

function montrerFavoris() {
  const liste = articles.filter(a => favs.includes(a.id));
  $("liste-favoris").replaceChildren(...liste.map(a => {
    const ligne = creer("div");
    const lien = creer("a", "Commander", "bouton");
    lien.href = commande(a);
    lien.target = "_blank";
    const retirer = creer("button", "Retirer");
    retirer.onclick = () => { basculer(a.id); montrerFavoris(); };
    ligne.append(creer("strong", a.name), creer("span", prixTexte(a)), lien, retirer);
    return ligne;
  }));
  if (!liste.length) $("liste-favoris").textContent = "Aucun favori pour le moment. Touchez un cœur pour en ajouter.";
}

$("favoris").onclick = () => { montrerFavoris(); $("mes-favoris").showModal(); };
majFavoris();

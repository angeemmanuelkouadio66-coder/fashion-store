const WHATSAPP = "2250585213369";
const URL_BASE = "https://kjaasrcxllgiralljfxb.supabase.co";
const KEY = "sb_publishable_4CC3ZJ-YNnTqHYPjwZKiDA_8SWZ9FKi";

const $ = id => document.getElementById(id);
const lire = cle => { try { return JSON.parse(localStorage.getItem(cle)) || []; } catch (e) { return []; } };
const garder = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) {} };
let articles = [], categorie = "Tous", choisi = null, messageCommande = "";
let favs = lire("favoris"), panier = lire("panier");

const prix = a => a.price === null ? "Prix sur demande" : a.price.toLocaleString("fr-FR") + " FCFA";
const tailles = a => (a.sizes || "").split(",").map(t => t.trim()).filter(Boolean);
const lienWa = t => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const lignes = () => panier.map(l => ({ ...l, a: articles.find(a => a.id === l.id) })).filter(l => l.a);

function creer(balise, texte = "", classe = "") {
  const el = document.createElement(balise);
  el.textContent = texte;
  el.className = classe;
  return el;
}
function bouton(texte, action, classe) {
  const b = creer("button", texte, classe);
  b.onclick = () => action(b);
  return b;
}
function image(a) {
  const img = creer("img");
  img.src = a.image_url; img.alt = a.name;
  return img;
}
function compter() {
  $("nb-panier").textContent = panier.reduce((n, l) => n + l.qte, 0);
  $("badge").textContent = favs.length;
  document.querySelectorAll(".coeur").forEach(b => b.classList.toggle("actif", favs.includes(+b.dataset.id)));
}
function ajouter(a, n = 1, taille) {
  let l = panier.find(x => x.id === a.id);
  if (!l) { l = { id: a.id, qte: 0, taille: tailles(a)[0] || "" }; panier.push(l); }
  l.qte += n;
  if (taille) l.taille = taille;
  panier = panier.filter(x => x.qte > 0);
  garder("panier", panier);
  compter();
}
function basculer(id) {
  favs = favs.includes(id) ? favs.filter(x => x !== id) : [...favs, id];
  garder("favoris", favs);
  compter();
}
const boutonPanier = a => bouton("Ajouter au panier", b => { ajouter(a); b.textContent = "Ajouté ✓"; }, "bouton");

function carte(a) {
  const c = creer("article", "", "carte");
  const photo = creer("div", "", "photo");
  const coeur = bouton("", () => basculer(a.id), "coeur");
  coeur.dataset.id = a.id;
  coeur.setAttribute("aria-label", "Favori : " + a.name);
  coeur.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 3h14v18l-7-8-7 8z"/></svg>';
  photo.append(a.image_url ? image(a) : creer("span", "Photo à venir"), coeur);
  const corps = creer("div", "", "corps");
  corps.append(creer("small", a.category), creer("h3", a.name), creer("strong", prix(a)),
    bouton("Voir les détails", () => ouvrir(a), "details"), boutonPanier(a));
  c.append(photo, corps);
  return c;
}
function afficher() {
  const net = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const mot = net($("recherche").value.trim());
  const liste = articles.filter(a => (categorie === "Tous" || a.category === categorie) && net(a.name).includes(mot));
  $("grille").replaceChildren(...liste.map(carte));
  $("message").textContent = liste.length ? "" : "Aucun article trouvé.";
  compter();
}
function filtrer(cat) {
  categorie = cat;
  document.querySelectorAll("#filtres button").forEach(b => b.setAttribute("aria-pressed", b.dataset.cat === cat));
  afficher();
}
function ouvrir(a) {
  choisi = a;
  $("fiche-nom").textContent = a.name;
  $("fiche-info").textContent = `${a.category} · ${prix(a)}`;
  $("fiche-image").hidden = !a.image_url;
  if (a.image_url) $("fiche-image").src = a.image_url;
  $("fiche-taille").replaceChildren(...tailles(a).map(t => new Option(t, t)));
  $("bloc-taille").hidden = !tailles(a).length;
  $("fiche").showModal();
}
function montrerFavoris() {
  const liste = articles.filter(a => favs.includes(a.id));
  $("liste-favoris").replaceChildren(...liste.map(a => {
    const d = creer("div", "", "ligne");
    d.append(creer("strong", `${a.name} : ${prix(a)}`), boutonPanier(a), bouton("Retirer", () => { basculer(a.id); montrerFavoris(); }));
    return d;
  }));
  if (!liste.length) $("liste-favoris").textContent = "Aucun favori pour le moment.";
  if (!$("mes-favoris").open) $("mes-favoris").showModal();
}
function total() {
  const l = lignes();
  const somme = l.reduce((s, x) => s + (x.a.price || 0) * x.qte, 0);
  const inconnu = l.some(x => x.a.price === null) ? " + prix à confirmer" : "";
  return `Total hors livraison : ${somme.toLocaleString("fr-FR")} FCFA${inconnu}`;
}
function montrerPanier() {
  $("liste-panier").replaceChildren(...lignes().map(l => {
    const d = creer("div", "", "ligne");
    d.append(creer("strong", `${l.a.name} : ${prix(l.a)}`),
      bouton("−", () => { ajouter(l.a, -1); montrerPanier(); }), creer("span", l.qte),
      bouton("+", () => { ajouter(l.a); montrerPanier(); }));
    if (tailles(l.a).length) {
      const s = creer("select");
      s.append(...tailles(l.a).map(t => new Option("Taille " + t, t)));
      s.value = l.taille;
      s.onchange = () => ajouter(l.a, 0, s.value);
      d.append(s);
    }
    return d;
  }));
  const vide = !lignes().length;
  $("total").textContent = vide ? "Votre panier est vide." : total();
  $("valider").hidden = vide;
  if (!$("panier").open) $("panier").showModal();
}
function menu(ouvert) {
  $("nav").classList.toggle("ouvert", ouvert);
  $("menu").setAttribute("aria-expanded", ouvert);
}

$("menu").onclick = () => menu(!$("nav").classList.contains("ouvert"));
$("nav").onclick = e => {
  const lien = e.target.closest("a");
  if (lien) { menu(false); filtrer(lien.dataset.aller || "Tous"); }
};
$("filtres").onclick = e => { const b = e.target.closest("button"); if (b) filtrer(b.dataset.cat); };
$("recherche").oninput = afficher;
$("favoris").onclick = montrerFavoris;
$("btn-panier").onclick = montrerPanier;
$("fiche-commande").onclick = () => { ajouter(choisi, 1, $("fiche-taille").value); $("fiche").close(); };
$("valider").onclick = () => {
  const detail = lignes().map(l => `- ${l.qte} x ${l.a.name}${l.taille ? " (taille " + l.taille + ")" : ""} : ${prix(l.a)}`).join("\n");
  messageCommande = `Bonjour, je souhaite commander :\n${detail}\n${total()}`;
  $("panier").close();
  $("client").showModal();
};
$("client-form").onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  $("client").close();
  window.open(lienWa(`${messageCommande}\n\nNom : ${f.nom.value}\nNuméro : ${f.tel.value}\nVille / quartier : ${f.lieu.value}`), "_blank");
};
document.querySelectorAll("[data-wa]").forEach(a => a.href = lienWa("Bonjour, je souhaite des informations."));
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
    const r = await fetch(`${URL_BASE}/rest/v1/products?select=*&available=is.true&order=created_at.desc`, { headers: { apikey: KEY } });
    if (!r.ok) throw new Error(r.status);
    articles = await r.json();
    const recents = articles.filter(a => a.image_url);
    if (recents.length) {
      $("vitrine").replaceChildren(image(recents[0]));
      $("recents").replaceChildren(...recents.slice(0, 4).map(carte));
      $("nouveautes").hidden = false;
    }
    afficher();
  } catch (e) {
    console.error(e);
    $("message").textContent = "Impossible de charger les articles. Actualisez la page.";
  }
}
compter();
charger();

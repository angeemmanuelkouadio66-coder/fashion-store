const SUPABASE_URL = "https://kjaasrcxllgiralljfxb.supabase.co";
const SUPABASE_KEY = "sb_publishable_4CC3ZJ-YNnTqHYPjwZKiDA_8SWZ9FKi";
const WHATSAPP = "2250585213369";

const $ = id => document.getElementById(id);
let articles = [];
let categorie = "Tous";
let choisi = null;

const prixTexte = a => a.price === null ? "Prix sur demande" : a.price.toLocaleString("fr-FR") + " FCFA";

function creer(balise, texte, classe) {
  const el = document.createElement(balise);
  if (texte) el.textContent = texte;
  if (classe) el.className = classe;
  return el;
}

function afficher() {
  const mot = $("recherche").value.trim().toLowerCase();
  const liste = articles.filter(a => (categorie === "Tous" || a.category === categorie) && a.name.toLowerCase().includes(mot));
  $("grille").replaceChildren();
  $("message").textContent = liste.length ? "" : "Aucun article trouvé.";
  for (const a of liste) {
    const carte = creer("button", "", "carte");
    if (a.image_url) {
      const img = creer("img");
      img.src = a.image_url;
      img.alt = a.name;
      img.loading = "lazy";
      carte.append(img);
    } else {
      carte.append(creer("span", "Photo à venir", "sans-photo"));
    }
    carte.append(creer("span", a.name), creer("strong", prixTexte(a)));
    carte.onclick = () => ouvrir(a);
    $("grille").append(carte);
  }
}

function lienCommande() {
  const taille = $("fiche-taille").value;
  const texte = `Bonjour, je veux commander : ${choisi.name}${taille ? ", taille " + taille : ""} (${prixTexte(choisi)})`;
  $("fiche-commande").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texte)}`;
}

function ouvrir(a) {
  choisi = a;
  $("fiche-nom").textContent = a.name;
  $("fiche-prix").textContent = prixTexte(a);
  $("fiche-image").hidden = !a.image_url;
  $("fiche-image").src = a.image_url || "";
  $("fiche-image").alt = a.name;
  const tailles = (a.sizes || "").split(",").map(t => t.trim()).filter(Boolean);
  $("fiche-taille").replaceChildren(...tailles.map(t => new Option(t, t)));
  $("bloc-taille").hidden = !tailles.length;
  lienCommande();
  $("fiche").showModal();
}

$("fiche-taille").onchange = lienCommande;
$("fermer").onclick = () => $("fiche").close();
$("recherche").oninput = afficher;
$("filtres").onclick = e => {
  const bouton = e.target.closest("button");
  if (!bouton) return;
  categorie = bouton.dataset.cat;
  document.querySelectorAll("#filtres button").forEach(b => b.setAttribute("aria-pressed", b === bouton));
  afficher();
};

async function charger() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/products?select=*&available=is.true&order=created_at.desc`, {
      headers: { apikey: SUPABASE_KEY }
    });
    if (!r.ok) throw new Error(r.status);
    articles = await r.json();
    afficher();
  } catch (e) {
    console.error(e);
    $("message").textContent = "Impossible de charger les articles. Actualisez la page.";
  }
}

charger();

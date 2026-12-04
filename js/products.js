/* ==========================================================================
   HERMANØ — Catalogue produits
   Toutes les images sont dans /assets/img
   ========================================================================== */

const PRODUCTS = [
  {
    id: "toggle-noir",
    name: "The Toggle Set",
    color: "Noir",
    category: "Ensemble 2 pièces",
    badge: "Best-seller",
    tags: ["bestseller"],
    price: 790,
    compareAt: 890,
    swatch: "#141210",
    images: [
      "noir-model-1.jpg",
      "noir-flat-1.jpg",
      "noir-model-2.jpg",
      "noir-flat-2.jpg",
      "noir-flat-3.jpg"
    ],
    short:
      "Molleton 400 g/m², fermetures à boucle argentées, coupe oversize. Le set signature de la maison.",
    description:
      "Le set qui a lancé HERMANØ. Un molleton lourd de 400 g/m², une coupe oversize qui tombe juste, et ces fermetures à boucle argentées héritées de l'artisanat marocain. Hoodie zippé + jogger wide-leg assorti, pensés pour être portés ensemble — ou séparément.",
    details: [
      "Molleton brossé 400 g/m² — 80 % coton, 20 % polyester",
      "Coupe oversize unisexe, épaules tombantes",
      "Fermetures à boucle en métal argenté",
      "Poche kangourou, cordon de serrage renforcé",
      "Lavage à 30°, séchage à l'air libre"
    ],
    variants: [
      { id: "set", label: "Ensemble complet", price: 790 },
      { id: "hoodie", label: "Hoodie seul", price: 450 },
      { id: "pants", label: "Jogger seul", price: 390 }
    ],
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "casablanca-2030",
    name: "Casablanca 2030",
    color: "Gris chiné",
    category: "Ensemble 2 pièces",
    badge: "Nouveau",
    tags: ["new"],
    price: 790,
    swatch: "#b9b7b0",
    images: [
      "grey-model-1.jpg",
      "grey-back.jpg",
      "grey-flat-1.jpg",
      "grey-detail.jpg",
      "grey-fit.jpg"
    ],
    short:
      "Print timbre vintage « Foire Internationale de Casablanca ». Gris chiné, molleton lourd, jogger wide-leg.",
    description:
      "Un hommage à la Foire Internationale de Casablanca de 1957. Le dos du hoodie reçoit un timbre vintage grand format — étoile marocaine, typographie arabe et lettrage 2030 — imprimé en noir délavé sur un gris chiné profond. Le jogger wide-leg complète la silhouette.",
    details: [
      "Molleton gris chiné 400 g/m²",
      "Impression sérigraphiée dos & poitrine",
      "Coupe oversize, bord-côtes élastiques",
      "Jogger wide-leg avec pinces devant",
      "Lavage à 30° sur l'envers"
    ],
    variants: [
      { id: "set", label: "Ensemble complet", price: 790 },
      { id: "hoodie", label: "Hoodie seul", price: 450 },
      { id: "pants", label: "Jogger seul", price: 390 }
    ],
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "little-things",
    name: "Little Things",
    color: "Prune",
    category: "Ensemble 2 pièces",
    badge: "Édition limitée",
    tags: ["limited", "bestseller"],
    price: 820,
    swatch: "#3d1b26",
    images: [
      "burgundy-model-front.jpg",
      "burgundy-model-2.jpg",
      "burgundy-flat-2.jpg",
      "burgundy-back.jpg",
      "burgundy-model-3.jpg"
    ],
    short:
      "Manches crème contrastées et citation signature dans le dos. Une pièce pensée pour durer.",
    description:
      "« Little things make big things happen. » La phrase est brodée dans le dos, en serif crème, sur un prune profond. Les manches contrastées crème et l'écusson circulaire ØM signent une pièce limitée, produite en petite série.",
    details: [
      "Molleton premium 420 g/m² — coton majoritaire",
      "Manches et poignets contrastés crème",
      "Citation brodée dans le dos",
      "Écusson ØM brodé poitrine & ourlet",
      "Édition limitée — tirage unique"
    ],
    variants: [
      { id: "set", label: "Ensemble complet", price: 820 },
      { id: "hoodie", label: "Hoodie seul", price: 470 },
      { id: "pants", label: "Jogger seul", price: 400 }
    ],
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "atlas-contrast",
    name: "Atlas Contrast",
    color: "Espresso",
    category: "Ensemble 2 pièces",
    badge: "Nouveau",
    tags: ["new", "limited"],
    price: 820,
    swatch: "#2b1c16",
    images: [
      "espresso-back.jpg",
      "espresso-flat-1.jpg",
      "espresso-flat-2.jpg",
      "espresso-flat-3.jpg"
    ],
    short:
      "Espresso profond, manches gris chiné, lettrage « Maroc, by your side ». La terre de l'Atlas rencontre le béton.",
    description:
      "Espresso profond contre gris chiné : le contraste entre la terre de l'Atlas et le béton de la ville. Le lettrage « Maroc, by your side » est imprimé dans le dos, accompagné du sceau de la maison. Une silhouette ample, confortable, faite pour la rue.",
    details: [
      "Molleton 400 g/m², toucher brossé",
      "Manches contrastées gris chiné",
      "Impression dos « Maroc, by your side »",
      "Coupe oversize, bas élastique",
      "Lavage à 30°, repassage doux"
    ],
    variants: [
      { id: "set", label: "Ensemble complet", price: 820 },
      { id: "hoodie", label: "Hoodie seul", price: 470 },
      { id: "pants", label: "Jogger seul", price: 400 }
    ],
    sizes: ["S", "M", "L", "XL", "XXL"]
  }
];

const SIZE_GUIDE = [
  { size: "S", chest: "104", length: "68", waist: "72–80" },
  { size: "M", chest: "110", length: "70", waist: "76–86" },
  { size: "L", chest: "116", length: "72", waist: "82–92" },
  { size: "XL", chest: "122", length: "74", waist: "88–98" },
  { size: "XXL", chest: "128", length: "76", waist: "94–104" }
];

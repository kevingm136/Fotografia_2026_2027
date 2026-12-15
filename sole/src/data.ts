// Catálogo de Sole. Productos, precios, calificaciones y reseñas son contenido de muestra.

export type View = "side" | "front" | "back" | "top";
export type Gender = "hombre" | "mujer" | "unisex";
export type CategoryId = "running" | "urbano" | "clasicos" | "trail";
export type FamilyId = "neutro" | "verde" | "azul" | "calido" | "pastel";

export interface Color {
  id: string;
  name: string;
  swatch: string;
  family: FamilyId;
}
export interface Hotspot {
  x: number;
  y: number;
  title: string;
  text: string;
}
export interface Product {
  id: string;
  name: string;
  sub: string;
  category: CategoryId;
  gender: Gender;
  tag: string;
  price: number;
  rating: number;
  count: number;
  fit: number;
  desc: string;
  colors: Color[];
  soldOut: Record<string, number[]>;
  specs: [string, string][];
  hotspots: Hotspot[];
  dims: Record<View, [number, number]>;
}
export interface Review {
  name: string;
  rating: number;
  date: string;
  size: number;
  title: string;
  text: string;
}

export const VIEWS: { id: View; label: string }[] = [
  { id: "side", label: "Lateral" },
  { id: "front", label: "Frontal" },
  { id: "back", label: "Trasera" },
  { id: "top", label: "Superior" },
];

export const CATEGORIES: { id: CategoryId; label: string; blurb: string }[] = [
  { id: "running", label: "Running", blurb: "Espumas con rebote y capelladas que respiran, para tus kilómetros de cada día." },
  { id: "urbano", label: "Urbano", blurb: "Siluetas para la ciudad: cómodas de la mañana a la noche." },
  { id: "clasicos", label: "Clásicos", blurb: "Cuero, nobuk y suelas cosidas que mejoran con el uso." },
  { id: "trail", label: "Trail", blurb: "Agarre y protección para el barro, la piedra y el páramo." },
];

export const GENDERS: { id: "todo" | "hombre" | "mujer"; label: string }[] = [
  { id: "todo", label: "Todo" },
  { id: "hombre", label: "Hombre" },
  { id: "mujer", label: "Mujer" },
];

export const FAMILIES: { id: FamilyId; label: string; swatch: string }[] = [
  { id: "neutro", label: "Neutros", swatch: "#BDBEBA" },
  { id: "verde", label: "Verdes", swatch: "#5E6B4E" },
  { id: "azul", label: "Azules", swatch: "#2C3C64" },
  { id: "calido", label: "Cálidos", swatch: "#9A4A34" },
  { id: "pastel", label: "Pasteles", swatch: "#C9B8DE" },
];

export const SIZES: Record<Gender, number[]> = {
  hombre: [38, 39, 40, 41, 42, 43, 44, 45],
  mujer: [35, 36, 37, 38, 39, 40, 41],
  unisex: [36, 37, 38, 39, 40, 41, 42, 43, 44, 45],
};

export const GENDER_LABEL: Record<Gender, string> = { hombre: "Hombre", mujer: "Mujer", unisex: "Unisex" };

const DIMS: Record<string, Record<View, [number, number]>> = {
  aero: { side: [1394, 653], front: [1161, 740], back: [621, 833], top: [1278, 510] },
  court: { side: [1421, 584], front: [1081, 629], back: [595, 848], top: [1291, 499] },
  terra: { side: [1375, 646], front: [1247, 763], back: [641, 971], top: [1413, 581] },
  form: { side: [1369, 685], front: [1185, 760], back: [638, 883], top: [1311, 567] },
  glide: { side: [1315, 594], front: [1173, 762], back: [608, 830], top: [1275, 509] },
  retro: { side: [1318, 582], front: [1198, 697], back: [603, 881], top: [1273, 508] },
  nube: { side: [1355, 648], front: [1174, 754], back: [569, 932], top: [1257, 524] },
  vela: { side: [1409, 623], front: [1172, 734], back: [630, 828], top: [1315, 517] },
  alto: { side: [1328, 747], front: [1034, 773], back: [533, 949], top: [1257, 490] },
  pulso: { side: [1406, 658], front: [1288, 776], back: [662, 932], top: [1369, 571] },
  sendero: { side: [1389, 657], front: [1199, 725], back: [602, 886], top: [1350, 563] },
  lona: { side: [1430, 539], front: [1265, 655], back: [591, 811], top: [1314, 489] },
};

type Raw = Omit<Product, "dims">;

const RAW: Raw[] = [
  {
    id: "aero",
    name: "Aero",
    sub: "Running de punto",
    category: "running",
    gender: "unisex",
    tag: "Nuevo",
    price: 489900,
    rating: 4.8,
    count: 214,
    fit: 0.5,
    desc: "Un running de punto ultraligero sobre una plataforma de espuma con rocker, pensado para tus kilómetros de cada día.",
    colors: [
      { id: "sage", name: "Salvia", swatch: "#7E8C79", family: "verde" },
      { id: "fog", name: "Niebla", swatch: "#BDBEBA", family: "neutro" },
      { id: "midnight", name: "Medianoche", swatch: "#283454", family: "azul" },
    ],
    soldOut: { sage: [45], fog: [36, 44], midnight: [37] },
    specs: [
      ["Peso", "248 g en talla 42"],
      ["Drop", "8 mm"],
      ["Altura", "36 / 28 mm"],
      ["Capellada", "Punto, 70 % poliéster reciclado"],
      ["Entresuela", "EVA supercrítica con rocker"],
      ["Suela", "Caucho translúcido"],
    ],
    hotspots: [
      { x: 52, y: 40, title: "Punto ingeniado", text: "Zonas de punto abierto sacan el calor del antepié." },
      { x: 90, y: 50, title: "Talón en gamuza", text: "Un contrafuerte suave que sujeta sin apretar." },
      { x: 56, y: 79, title: "Espuma rocker", text: "Espuma supercrítica con un rocker que te impulsa hacia adelante." },
    ],
  },
  {
    id: "vela",
    name: "Vela",
    sub: "Running ligero",
    category: "running",
    gender: "mujer",
    tag: "Nuevo",
    price: 419900,
    rating: 4.6,
    count: 131,
    fit: 0.45,
    desc: "Malla transpirable y una espuma blanca y liviana. Un running fácil para tus primeras carreras y para todos los días.",
    colors: [
      { id: "coral", name: "Coral", swatch: "#F39A85", family: "calido" },
      { id: "lavanda", name: "Lavanda", swatch: "#B7A9E0", family: "pastel" },
      { id: "aqua", name: "Aguamarina", swatch: "#86C1BD", family: "pastel" },
    ],
    soldOut: { coral: [35], lavanda: [41], aqua: [35, 36] },
    specs: [
      ["Peso", "212 g en talla 38"],
      ["Drop", "6 mm"],
      ["Capellada", "Malla técnica transpirable"],
      ["Entresuela", "EVA ligera con rocker suave"],
      ["Suela", "Caucho en zonas de apoyo"],
      ["Plantilla", "Removible, espuma reciclada"],
    ],
    hotspots: [
      { x: 45, y: 45, title: "Malla que respira", text: "Un tejido abierto que deja pasar el aire en cada zancada." },
      { x: 94, y: 14, title: "Tirador de talón", text: "Para calzarte rápido, sin agacharte." },
      { x: 50, y: 85, title: "Espuma ligera", text: "Amortiguación suave y una transición fluida." },
    ],
  },
  {
    id: "pulso",
    name: "Pulso",
    sub: "Running de rendimiento",
    category: "running",
    gender: "hombre",
    tag: "Rendimiento",
    price: 559900,
    rating: 4.8,
    count: 203,
    fit: 0.5,
    desc: "Espuma alta de gran rebote, un rocker marcado y una capellada técnica que sujeta el pie en los ritmos rápidos.",
    colors: [
      { id: "naranja", name: "Carbón / Naranja", swatch: "#DF5814", family: "calido" },
      { id: "azul", name: "Carbón / Azul", swatch: "#0083BD", family: "azul" },
      { id: "rojo", name: "Carbón / Rojo", swatch: "#C83545", family: "calido" },
    ],
    soldOut: { naranja: [45], azul: [38, 39], rojo: [44] },
    specs: [
      ["Peso", "265 g en talla 42"],
      ["Drop", "8 mm"],
      ["Altura", "40 / 32 mm"],
      ["Capellada", "Malla técnica de una capa"],
      ["Entresuela", "Espuma PEBA de alto rebote"],
      ["Suela", "Caucho de carbono en zonas de desgaste"],
    ],
    hotspots: [
      { x: 92, y: 42, title: "Contrafuerte de color", text: "Estabiliza el talón en las curvas y bajadas." },
      { x: 45, y: 38, title: "Malla técnica", text: "Una sola capa, ligera y con buena sujeción." },
      { x: 50, y: 80, title: "Espuma de alto rebote", text: "Devuelve energía en cada paso a ritmo de carrera." },
    ],
  },
  {
    id: "retro",
    name: "Retro 77",
    sub: "Runner de archivo",
    category: "running",
    gender: "hombre",
    tag: "Archivo",
    price: 459900,
    rating: 4.7,
    count: 176,
    fit: 0.55,
    desc: "Una silueta de carreras de los años setenta en gamuza y malla de nailon, sobre una cuña baja y suela waffle de caucho natural.",
    colors: [
      { id: "navy", name: "Azul marino", swatch: "#25344A", family: "azul" },
      { id: "burgundy", name: "Vino", swatch: "#60272A", family: "calido" },
      { id: "forest", name: "Bosque", swatch: "#1C462F", family: "verde" },
    ],
    soldOut: { navy: [44, 45], burgundy: [38], forest: [45] },
    specs: [
      ["Peso", "305 g en talla 42"],
      ["Capellada", "Gamuza y malla de nailon"],
      ["Entresuela", "Cuña de EVA"],
      ["Suela", "Waffle de caucho natural"],
      ["Forro", "Textil de algodón"],
    ],
    hotspots: [
      { x: 12, y: 70, title: "Puntera en gamuza", text: "Gamuza cepillada que refuerza la punta y los ojales." },
      { x: 55, y: 44, title: "Malla de nailon", text: "Una malla ligera de archivo que mantiene el pie fresco." },
      { x: 45, y: 95, title: "Waffle de caucho", text: "Suela waffle de caucho natural con agarre en cualquier andén." },
    ],
  },
  {
    id: "nube",
    name: "Nube",
    sub: "Plataforma de cuero",
    category: "urbano",
    gender: "mujer",
    tag: "Nuevo",
    price: 399900,
    rating: 4.7,
    count: 88,
    fit: 0.48,
    desc: "Cuero blanco y suave con detalles en gamuza pastel sobre una plataforma plana que suma altura sin perder comodidad.",
    colors: [
      { id: "lila", name: "Lila", swatch: "#B9AED3", family: "pastel" },
      { id: "rosa", name: "Rosa", swatch: "#D6AFC0", family: "pastel" },
      { id: "menta", name: "Menta", swatch: "#A9CDBF", family: "pastel" },
    ],
    soldOut: { lila: [41], rosa: [35, 36], menta: [40] },
    specs: [
      ["Peso", "390 g en talla 38"],
      ["Plataforma", "4,5 cm"],
      ["Capellada", "Cuero y gamuza"],
      ["Suela", "Caucho texturizado"],
      ["Plantilla", "Memory foam removible"],
    ],
    hotspots: [
      { x: 12, y: 58, title: "Gamuza pastel", text: "Superposiciones suaves en la punta, los ojales y el talón." },
      { x: 48, y: 42, title: "Cuero blanco", text: "Cuero liso y mate, fácil de limpiar." },
      { x: 50, y: 86, title: "Plataforma", text: "4,5 cm de suela plana y liviana." },
    ],
  },
  {
    id: "form",
    name: "Form",
    sub: "Urbano esculpido",
    category: "urbano",
    gender: "mujer",
    tag: "Edición limitada",
    price: 579900,
    rating: 4.5,
    count: 96,
    fit: 0.58,
    desc: "Gamuza en capas sobre malla abierta y una entresuela esculpida. Hecho para la ciudad, todo el día.",
    colors: [
      { id: "rust", name: "Óxido", swatch: "#A25238", family: "calido" },
      { id: "moss", name: "Musgo", swatch: "#5D684D", family: "verde" },
      { id: "ink", name: "Tinta", swatch: "#2A3353", family: "azul" },
    ],
    soldOut: { rust: [35, 41], moss: [40], ink: [35, 36] },
    specs: [
      ["Peso", "395 g en talla 38"],
      ["Altura", "48 mm en el talón"],
      ["Capellada", "Gamuza y malla reciclada"],
      ["Entresuela", "EVA en capas con relieves"],
      ["Suela", "Caucho con labrado por zonas"],
    ],
    hotspots: [
      { x: 30, y: 63, title: "Gamuza en capas", text: "Tres tonos de gamuza cosidos en paneles superpuestos." },
      { x: 60, y: 37, title: "Malla abierta", text: "Una base de malla reciclada que respira bajo las capas." },
      { x: 55, y: 81, title: "Entresuela esculpida", text: "Capas de EVA que suman altura sin sumar peso." },
    ],
  },
  {
    id: "glide",
    name: "Glide",
    sub: "Slip-on de punto",
    category: "urbano",
    gender: "mujer",
    tag: "Ligero",
    price: 369900,
    rating: 4.4,
    count: 258,
    fit: 0.4,
    desc: "Un slip-on de punto elástico que se calza como una media, sobre una espuma suave para todo el día.",
    colors: [
      { id: "cornflower", name: "Aciano", swatch: "#567199", family: "azul" },
      { id: "blush", name: "Rosa viejo", swatch: "#A9797A", family: "pastel" },
      { id: "onyx", name: "Ónix", swatch: "#27292B", family: "neutro" },
    ],
    soldOut: { cornflower: [41], blush: [35], onyx: [] },
    specs: [
      ["Peso", "198 g en talla 38"],
      ["Capellada", "Punto elástico sin costuras"],
      ["Entresuela", "EVA suave"],
      ["Ajuste", "Sin cordones, con tirador"],
      ["Cuidado", "Lavable a mano"],
    ],
    hotspots: [
      { x: 45, y: 50, title: "Punto sin costuras", text: "Una sola pieza de punto, sin costuras que rocen." },
      { x: 93, y: 12, title: "Tirador", text: "Para ponértelos sin usar las manos." },
      { x: 50, y: 84, title: "Espuma nube", text: "EVA suave y ligera para todo el día." },
    ],
  },
  {
    id: "lona",
    name: "Lona",
    sub: "Lona vulcanizada",
    category: "urbano",
    gender: "hombre",
    tag: "Esencial",
    price: 249900,
    rating: 4.5,
    count: 312,
    fit: 0.6,
    desc: "Lona de algodón gruesa, puntera de caucho y suela vulcanizada. El tenis de todos los días, en tres colores.",
    colors: [
      { id: "denim", name: "Denim", swatch: "#496281", family: "azul" },
      { id: "negro", name: "Negro", swatch: "#1B1C1E", family: "neutro" },
      { id: "ladrillo", name: "Ladrillo", swatch: "#8F492E", family: "calido" },
    ],
    soldOut: { denim: [45], negro: [], ladrillo: [38, 39] },
    specs: [
      ["Peso", "330 g en talla 42"],
      ["Capellada", "Lona de algodón de 12 oz"],
      ["Suela", "Caucho vulcanizado"],
      ["Plantilla", "Espuma con forro de algodón"],
      ["Cuidado", "Lavar a mano con agua fría"],
    ],
    hotspots: [
      { x: 8, y: 74, title: "Puntera de caucho", text: "Protege la punta y aguanta el uso diario." },
      { x: 55, y: 40, title: "Lona gruesa", text: "Algodón de 12 oz con un lavado suave." },
      { x: 55, y: 88, title: "Suela vulcanizada", text: "Flexible desde el primer día." },
    ],
  },
  {
    id: "court",
    name: "Court 01",
    sub: "Cuero clásico",
    category: "clasicos",
    gender: "unisex",
    tag: "Clásico",
    price: 429900,
    rating: 4.7,
    count: 389,
    fit: 0.45,
    desc: "Cuero plena flor sobre una suela cosida, con talón en gamuza y caucho natural color miel.",
    colors: [
      { id: "forest", name: "Blanco / Bosque", swatch: "#1E4D33", family: "verde" },
      { id: "navy", name: "Blanco / Azul marino", swatch: "#22345A", family: "azul" },
      { id: "burgundy", name: "Blanco / Vino", swatch: "#5E1F27", family: "calido" },
    ],
    soldOut: { forest: [45], navy: [37, 45], burgundy: [36] },
    specs: [
      ["Peso", "410 g en talla 42"],
      ["Capellada", "Cuero plena flor"],
      ["Talón", "Lengüeta y forro en gamuza"],
      ["Suela", "Cosida, caucho natural"],
      ["Plantilla", "Corcho y látex, removible"],
    ],
    hotspots: [
      { x: 36, y: 56, title: "Cuero plena flor", text: "Liso y mate; se suaviza y toma forma con el uso." },
      { x: 94, y: 30, title: "Talón en gamuza", text: "Una lengüeta de contraste que envuelve el cuello." },
      { x: 55, y: 86, title: "Suela cosida", text: "Una suela con ribete sobre caucho natural, reparable." },
    ],
  },
  {
    id: "alto",
    name: "Alto",
    sub: "Caña alta de nobuk",
    category: "clasicos",
    gender: "hombre",
    tag: "Nuevo",
    price: 499900,
    rating: 4.8,
    count: 64,
    fit: 0.52,
    desc: "Nobuk suave, cuello acolchado y una suela de copa cosida. La caña alta que combina con todo.",
    colors: [
      { id: "cognac", name: "Coñac", swatch: "#844923", family: "calido" },
      { id: "cafe", name: "Café", swatch: "#4A2B1C", family: "calido" },
      { id: "arena", name: "Arena", swatch: "#A0846C", family: "neutro" },
    ],
    soldOut: { cognac: [45], cafe: [38], arena: [44, 45] },
    specs: [
      ["Peso", "520 g en talla 42"],
      ["Capellada", "Nobuk"],
      ["Cuello", "Acolchado, forro textil"],
      ["Suela", "Copa cosida, caucho natural"],
      ["Plantilla", "Cuero sobre espuma"],
    ],
    hotspots: [
      { x: 84, y: 14, title: "Cuello acolchado", text: "Sujeta el tobillo con suavidad." },
      { x: 40, y: 55, title: "Nobuk", text: "Cuero lijado con un tacto aterciopelado." },
      { x: 50, y: 90, title: "Suela de copa", text: "Cosida al corte, con borde de caucho color miel." },
    ],
  },
  {
    id: "terra",
    name: "Terra",
    sub: "Trail todoterreno",
    category: "trail",
    gender: "hombre",
    tag: "Outdoor",
    price: 529900,
    rating: 4.6,
    count: 142,
    fit: 0.5,
    desc: "Ripstop repelente al agua, puntera de caucho y tacos de 5 mm para salir del pavimento con confianza.",
    colors: [
      { id: "olive", name: "Oliva", swatch: "#5A5A42", family: "verde" },
      { id: "clay", name: "Arcilla", swatch: "#835A43", family: "calido" },
      { id: "slate", name: "Pizarra", swatch: "#4A535C", family: "neutro" },
    ],
    soldOut: { olive: [45], clay: [38, 39], slate: [] },
    specs: [
      ["Peso", "340 g en talla 42"],
      ["Drop", "6 mm"],
      ["Capellada", "Ripstop repelente al agua"],
      ["Entresuela", "EVA de doble densidad"],
      ["Suela", "Caucho con tacos de 5 mm"],
    ],
    hotspots: [
      { x: 8, y: 62, title: "Puntera de caucho", text: "Protege los dedos de raíces y piedras." },
      { x: 50, y: 45, title: "Ripstop", text: "Un tejido antidesgarro que repele el agua." },
      { x: 35, y: 92, title: "Tacos de 5 mm", text: "Agarre multidireccional en barro y terreno suelto." },
    ],
  },
  {
    id: "sendero",
    name: "Sendero",
    sub: "Trail de montaña",
    category: "trail",
    gender: "mujer",
    tag: "Agarre total",
    price: 509900,
    rating: 4.7,
    count: 77,
    fit: 0.5,
    desc: "Malla ripstop, refuerzos de gamuza y una suela con tacos profundos. Para caminatas largas y senderos técnicos.",
    colors: [
      { id: "petroleo", name: "Petróleo", swatch: "#315E69", family: "azul" },
      { id: "ciruela", name: "Ciruela", swatch: "#6A495C", family: "calido" },
      { id: "terracota", name: "Terracota", swatch: "#935B42", family: "calido" },
    ],
    soldOut: { petroleo: [41], ciruela: [35], terracota: [40, 41] },
    specs: [
      ["Peso", "305 g en talla 38"],
      ["Drop", "6 mm"],
      ["Capellada", "Malla ripstop y gamuza"],
      ["Protección", "Puntera de caucho"],
      ["Suela", "Tacos profundos multidireccionales"],
    ],
    hotspots: [
      { x: 6, y: 70, title: "Puntera protectora", text: "Caucho que envuelve la punta contra golpes." },
      { x: 48, y: 42, title: "Malla ripstop", text: "Resistente a los enganches y fácil de secar." },
      { x: 40, y: 93, title: "Tacos profundos", text: "Agarre firme en barro, piedra y pasto húmedo." },
    ],
  },
];

export const PRODUCTS: Product[] = RAW.map((p) => ({ ...p, dims: DIMS[p.id] }));
export const byId = (id: string) => PRODUCTS.find((p) => p.id === id);

export const SIZE_GUIDE: [number, string, string, string][] = [
  [35, "5", "3,5", "22,5"],
  [36, "6", "4,5", "23"],
  [37, "6,5", "5", "23,5"],
  [38, "7,5", "6", "24,5"],
  [39, "8", "6,5", "25"],
  [40, "9", "7,5", "25,5"],
  [41, "10", "8", "26,5"],
  [42, "10,5", "8,5", "27"],
  [43, "11", "9,5", "27,5"],
  [44, "12", "10", "28,5"],
  [45, "12,5", "11", "29"],
];

export interface Slide {
  id: string;
  bg: string;
  kicker: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  shoe: { pid: string; cid: string; x: number; y: number; w: number; rot: number };
  focus: number;
  tone: "light" | "dark";
}

// x, y: punto donde se apoya la suela, en % de la foto; w: ancho del tenis en % de la foto.
// focus: punto horizontal (0 a 1) que se mantiene visible cuando la foto se recorta.
export const SLIDES: Slide[] = [
  {
    id: "coleccion",
    bg: "assets/hero/h1.webp",
    kicker: "Nueva colección",
    title: "Menos ruido. Más paso.",
    text: "Doce modelos y treinta y seis colores, hechos para caminar tu ciudad.",
    cta: "Ver la colección",
    href: "#catalogo",
    shoe: { pid: "aero", cid: "sage", x: 77, y: 68.5, w: 30, rot: -3 },
    focus: 0.74,
    tone: "light",
  },
  {
    id: "pulso",
    bg: "assets/hero/h2.webp",
    kicker: "Running",
    title: "Hecho para el kilómetro 21",
    text: "Pulso: espuma de alto rebote y un rocker que te lleva hasta la meta.",
    cta: "Comprar Pulso",
    href: "#pulso",
    shoe: { pid: "pulso", cid: "naranja", x: 66, y: 85, w: 34, rot: -5 },
    focus: 0.66,
    tone: "dark",
  },
  {
    id: "mujer",
    bg: "assets/hero/h3.webp",
    kicker: "Mujer",
    title: "Suave como una nube",
    text: "Nube, en cuero blanco y gamuza pastel, sobre una plataforma de 4,5 cm.",
    cta: "Ver Mujer",
    href: "#mujer",
    shoe: { pid: "nube", cid: "lila", x: 74, y: 75.5, w: 29, rot: -2 },
    focus: 0.74,
    tone: "light",
  },
  {
    id: "trail",
    bg: "assets/hero/h4.webp",
    kicker: "Trail",
    title: "Del asfalto al páramo",
    text: "Sendero y Terra: tacos profundos y puntera protectora para la montaña.",
    cta: "Ver Trail",
    href: "#trail",
    shoe: { pid: "sendero", cid: "petroleo", x: 80, y: 76, w: 27, rot: -6 },
    focus: 0.8,
    tone: "dark",
  },
  {
    id: "hombre",
    bg: "assets/hero/h5.webp",
    kicker: "Hombre",
    title: "Urbano, con carácter",
    text: "Alto, en nobuk coñac con suela cosida. La caña alta que combina con todo.",
    cta: "Ver Hombre",
    href: "#hombre",
    shoe: { pid: "alto", cid: "cognac", x: 80, y: 65.5, w: 27, rot: -2 },
    focus: 0.8,
    tone: "dark",
  },
];

const R = (name: string, rating: number, date: string, size: number, title: string, text: string): Review => ({
  name, rating, date, size, title, text,
});

export const REVIEWS: Record<string, Review[]> = {
  aero: [
    R("Valentina R.", 5, "2026-11-28", 38, "Livianísimos", "Los uso para trotar en el parque y para el día a día. No pesan nada y el punto respira muy bien."),
    R("Andrés M.", 5, "2026-11-12", 42, "Mi par favorito", "La espuma con rocker se siente rápida. Talla exacta."),
    R("Camila P.", 4, "2026-10-21", 37, "Bonitos y cómodos", "El color salvia es precioso. Un poco justos al principio en el empeine."),
  ],
  vela: [
    R("Mariana L.", 5, "2026-11-30", 37, "Perfectos para empezar", "Empecé a correr con estos y cero ampollas. El coral se ve aún más lindo en persona."),
    R("Daniela V.", 4, "2026-11-02", 38, "Muy frescos", "La malla respira mucho; ideal para el calor de Cali."),
    R("Laura C.", 5, "2026-10-15", 36, "Cómodos desde el día uno", "Suaves y ligeros. Pedí mi talla de siempre."),
  ],
  pulso: [
    R("Santiago G.", 5, "2026-12-01", 42, "Rebote de verdad", "Hice mi media maratón con ellos. La espuma devuelve mucha energía."),
    R("Mateo H.", 5, "2026-11-18", 43, "Rápidos y estables", "El contrafuerte ayuda mucho en las bajadas. Recomendados."),
    R("Sebastián R.", 4, "2026-10-27", 41, "Excelentes", "Muy buenos para ritmos rápidos. La suela se gasta poco."),
  ],
  retro: [
    R("Juan Pablo O.", 5, "2026-11-25", 42, "Estilo de archivo", "Se ven increíbles con jeans. La gamuza es de muy buena calidad."),
    R("Nicolás D.", 5, "2026-11-09", 43, "Clásicos", "La suela waffle agarra muy bien, incluso con lluvia."),
    R("Felipe A.", 4, "2026-10-19", 41, "Muy bonitos", "Tallan un poquito grande; pedí media talla menos."),
  ],
  nube: [
    R("Isabella T.", 5, "2026-12-02", 37, "Lindísimos", "La plataforma da altura y son súper cómodos para caminar todo el día."),
    R("Sara M.", 5, "2026-11-14", 38, "Me encantan", "El lila es delicado y combina con todo. Fáciles de limpiar."),
    R("Gabriela F.", 4, "2026-10-30", 36, "Muy cómodos", "Al principio un poco rígidos, después de unos días perfectos."),
  ],
  form: [
    R("Paula N.", 5, "2026-11-22", 38, "Llaman la atención", "Los colores en capas se ven muy bien. Me los preguntan siempre."),
    R("Manuela S.", 4, "2026-11-04", 37, "Cómodos", "Pesan un poco más que otros, pero la entresuela es muy cómoda."),
    R("Lucía B.", 4, "2026-10-12", 39, "Bonitos", "Tallan algo grande. La gamuza es suave."),
  ],
  glide: [
    R("Ana María G.", 5, "2026-11-27", 37, "Como una media", "Me los pongo sin manos y no me los quito en todo el día."),
    R("Juliana R.", 4, "2026-11-08", 38, "Ligeros", "Perfectos para viajar. Pide tu talla de siempre o media menos."),
    R("Carolina P.", 4, "2026-10-20", 36, "Muy prácticos", "El aciano es un color muy bonito."),
  ],
  lona: [
    R("Daniel C.", 5, "2026-12-03", 42, "Los de siempre", "Simples y bien hechos. La lona es gruesa."),
    R("Esteban Q.", 4, "2026-11-16", 43, "Buenos para todo", "Los uso con todo. El negro es mi favorito."),
    R("Tomás V.", 4, "2026-10-25", 41, "Buenísimos por el precio", "Se ablandan rápido y quedan muy cómodos."),
  ],
  court: [
    R("Hannah L.", 5, "2026-11-30", 38, "El blanco perfecto", "El cuero es suave y la suela color miel le da calidez. Mi par de todos los días."),
    R("Marco P.", 5, "2026-11-08", 42, "Vale cada peso", "Suela cosida y buen cuero. Se sienten como algo que va a durar años."),
    R("Aisha B.", 4, "2026-10-17", 37, "Justos al principio", "Un poco ajustados en el empeine la primera semana, luego perfectos."),
  ],
  alto: [
    R("Alejandro M.", 5, "2026-12-04", 42, "Calidad total", "El nobuk se siente premium y el cuello acolchado es muy cómodo."),
    R("David R.", 5, "2026-11-19", 43, "Combinan con todo", "Los uso con jeans y con pantalón de vestir. Muy versátiles."),
    R("Samuel G.", 4, "2026-11-01", 41, "Muy bonitos", "Hay que cuidarlos de la lluvia, pero valen la pena."),
  ],
  terra: [
    R("Jorge E.", 5, "2026-11-26", 42, "Para la montaña", "Subí al Nevado con ellos y el agarre fue excelente."),
    R("Martín L.", 4, "2026-11-10", 43, "Resistentes", "El ripstop aguanta mucho. Un poco firmes al inicio."),
    R("Ricardo T.", 5, "2026-10-22", 41, "Muy buenos", "Secaron rápido después de cruzar una quebrada."),
  ],
  sendero: [
    R("Natalia O.", 5, "2026-12-01", 38, "Agarre increíble", "Hice el Valle de Cocora con barro y ni un resbalón."),
    R("María José C.", 5, "2026-11-13", 37, "Cómodos y bonitos", "El color petróleo es hermoso y protegen muy bien la punta."),
    R("Andrea S.", 4, "2026-10-24", 39, "Buenos", "Un poco rígidos los primeros días; después perfectos."),
  ],
};

// Número de WhatsApp de la tienda en formato internacional sin "+" (ej. 573001234567).
// Vacío: WhatsApp abre el mensaje y deja elegir el contacto.
export const WHATSAPP_NUMBER = "";

export const FREE_SHIPPING = 500000;
export const SHIPPING_FEE = 14900;

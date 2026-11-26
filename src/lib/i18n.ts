import { catalog, type ToolId } from "./tools";

export const languages = {
  en: "English", sk: "Slovenčina", cs: "Čeština", de: "Deutsch", es: "Español", fr: "Français",
};

export type Locale = keyof typeof languages;

export const locales = ["en", "sk", "cs", "de", "es", "fr"] as const;

const en = {
  home: "Home", scan: "Scan", history: "History", profile: "Profile", workspace: "Workspace",
  allTools: "All tools", quickTools: "Quick tools", viewAllTools: "View all tools", favorites: "Essentials",
  welcome: "Your everyday life assistant", question: "How can we help you today?",
  tagline: "One app. Everyday problems solved.",
  input: "Type, take a photo, or upload anything...", ask: "Ask", upload: "Upload", camera: "Camera",
  barcode: "Barcode", upcoming: "Upcoming reminders", recent: "Recent activity", viewAll: "View all",
  addReminder: "Add reminder", noReminders: "No upcoming reminders", reminderTip: "Add a date you don’t want to miss.",
  noActivity: "A fresh start", activityTip: "Tools you use will show up here.",
  toolTip: "Pick the right tool for the task in front of you.",
  install: "Install LifeFix", installTip: "Keep LifeFix one tap away.", settings: "Settings",
  privacy: "Privacy", helper: "Everyday tools, always free.", tryNext: "You might also need",
};

type Copy = Record<keyof typeof en, string>;

const sk: Copy = {
  home: "Domov", scan: "Skenovať", history: "História", profile: "Profil", workspace: "Pracovný priestor",
  allTools: "Všetky nástroje", quickTools: "Rýchle nástroje", viewAllTools: "Zobraziť všetky", favorites: "Najpoužívanejšie",
  welcome: "Asistent na každý deň", question: "S čím ti dnes pomôžeme?",
  tagline: "Jedna appka na každodenné problémy.",
  input: "Napíš otázku, odfoť alebo nahraj súbor...", ask: "Opýtať sa", upload: "Nahrať", camera: "Fotoaparát",
  barcode: "Čiarový kód", upcoming: "Najbližšie pripomienky", recent: "Nedávna aktivita", viewAll: "Zobraziť všetko",
  addReminder: "Pridať pripomienku", noReminders: "Žiadne nadchádzajúce pripomienky", reminderTip: "Pridaj termín, na ktorý nechceš zabudnúť.",
  noActivity: "Zatiaľ bez aktivity", activityTip: "Tu nájdeš nástroje, ktoré si použil.",
  toolTip: "Vyber nástroj pre úlohu, ktorú práve riešiš.",
  install: "Nainštalovať LifeFix", installTip: "Maj LifeFix po ruke.", settings: "Nastavenia",
  privacy: "Súkromie", helper: "Každodenné nástroje zadarmo.", tryNext: "Mohlo by sa ti zísť",
};

const cs: Copy = {
  home: "Domů", scan: "Skenovat", history: "Historie", profile: "Profil", workspace: "Pracovní prostor",
  allTools: "Všechny nástroje", quickTools: "Rychlé nástroje", viewAllTools: "Zobrazit všechny", favorites: "Oblíbené nástroje",
  welcome: "Asistent pro každý den", question: "S čím ti dnes pomůžeme?",
  tagline: "Jedna aplikace pro každodenní problémy.",
  input: "Napiš otázku, vyfoť nebo nahraj soubor...", ask: "Zeptat se", upload: "Nahrát", camera: "Fotoaparát",
  barcode: "Čárový kód", upcoming: "Nadcházející připomínky", recent: "Nedávná aktivita", viewAll: "Zobrazit vše",
  addReminder: "Přidat připomínku", noReminders: "Žádné nadcházející připomínky", reminderTip: "Přidej termín, na který nechceš zapomenout.",
  noActivity: "Zatím bez aktivity", activityTip: "Tady najdeš nástroje, které jsi použil.",
  toolTip: "Vyber nástroj pro úkol, který právě řešíš.",
  install: "Nainstalovat LifeFix", installTip: "Měj LifeFix po ruce.", settings: "Nastavení",
  privacy: "Soukromí", helper: "Každodenní nástroje zdarma.", tryNext: "Mohlo by se hodit",
};

const de: Copy = {
  home: "Start", scan: "Scannen", history: "Verlauf", profile: "Profil", workspace: "Arbeitsbereich",
  allTools: "Alle Tools", quickTools: "Schnellzugriff", viewAllTools: "Alle Tools anzeigen", favorites: "Wichtige Tools",
  welcome: "Dein Helfer für den Alltag", question: "Wie können wir dir heute helfen?",
  tagline: "Eine App für die Probleme des Alltags.",
  input: "Schreiben, fotografieren oder hochladen...", ask: "Fragen", upload: "Hochladen", camera: "Kamera",
  barcode: "Barcode", upcoming: "Anstehende Erinnerungen", recent: "Letzte Aktivitäten", viewAll: "Alle anzeigen",
  addReminder: "Erinnerung hinzufügen", noReminders: "Keine anstehenden Erinnerungen", reminderTip: "Füge einen wichtigen Termin hinzu.",
  noActivity: "Noch keine Aktivitäten", activityTip: "Verwendete Tools erscheinen hier.",
  toolTip: "Wähle das passende Tool für deine Aufgabe.",
  install: "LifeFix installieren", installTip: "LifeFix ist mit einem Tipp erreichbar.", settings: "Einstellungen",
  privacy: "Datenschutz", helper: "Kostenlose Tools für den Alltag.", tryNext: "Das könnte helfen",
};

const es: Copy = {
  home: "Inicio", scan: "Escanear", history: "Historial", profile: "Perfil", workspace: "Espacio de trabajo",
  allTools: "Todas las herramientas", quickTools: "Herramientas rápidas", viewAllTools: "Ver todas las herramientas", favorites: "Imprescindibles",
  welcome: "Tu asistente para el día a día", question: "¿En qué te podemos ayudar hoy?",
  tagline: "Una app para resolver problemas cotidianos.",
  input: "Escribe, haz una foto o sube un archivo...", ask: "Preguntar", upload: "Subir", camera: "Cámara",
  barcode: "Código de barras", upcoming: "Próximos recordatorios", recent: "Actividad reciente", viewAll: "Ver todo",
  addReminder: "Añadir recordatorio", noReminders: "No hay recordatorios próximos", reminderTip: "Añade una fecha que no quieras olvidar.",
  noActivity: "Todavía sin actividad", activityTip: "Aquí aparecerán las herramientas que uses.",
  toolTip: "Elige la herramienta adecuada para tu tarea.",
  install: "Instalar LifeFix", installTip: "Ten LifeFix siempre a mano.", settings: "Ajustes",
  privacy: "Privacidad", helper: "Herramientas gratuitas para el día a día.", tryNext: "También te puede servir",
};

const fr: Copy = {
  home: "Accueil", scan: "Scanner", history: "Historique", profile: "Profil", workspace: "Espace de travail",
  allTools: "Tous les outils", quickTools: "Outils rapides", viewAllTools: "Voir tous les outils", favorites: "Essentiels",
  welcome: "Ton assistant du quotidien", question: "Comment peut-on t’aider aujourd’hui ?",
  tagline: "Une appli pour résoudre les problèmes du quotidien.",
  input: "Écris, prends une photo ou importe un fichier...", ask: "Demander", upload: "Importer", camera: "Appareil photo",
  barcode: "Code-barres", upcoming: "Rappels à venir", recent: "Activité récente", viewAll: "Tout afficher",
  addReminder: "Ajouter un rappel", noReminders: "Aucun rappel à venir", reminderTip: "Ajoute une date que tu ne veux pas oublier.",
  noActivity: "Aucune activité pour le moment", activityTip: "Les outils utilisés apparaîtront ici.",
  toolTip: "Choisis l’outil adapté à ta tâche.",
  install: "Installer LifeFix", installTip: "Garde LifeFix à portée de main.", settings: "Paramètres",
  privacy: "Confidentialité", helper: "Des outils gratuits pour le quotidien.", tryNext: "Cela pourrait aussi t’aider",
};

export const copy = { en, sk, cs, de, es, fr };

const labels: Record<Exclude<Locale, "en">, string[]> = {
  sk: ["AI asistent", "Inteligentné varenie", "Asistent opráv", "PriceRadar", "NeverForget", "Skenovanie faktúr", "Ochrana pred podvodmi", "Analýza zmlúv", "Sledovanie výdavkov", "Asistent dokumentov", "Asistent komunikácie", "Inteligentný prekladač", "Kalkulačky"],
  cs: ["AI asistent", "Chytré vaření", "Asistent oprav", "PriceRadar", "NeverForget", "Skenování faktur", "Ochrana před podvody", "Analýza smluv", "Sledování výdajů", "Asistent dokumentů", "Asistent komunikace", "Chytrý překladač", "Kalkulačky"],
  de: ["KI-Assistent", "Intelligentes Kochen", "Reparaturassistent", "PriceRadar", "NeverForget", "Rechnungsscanner", "Betrugsschutz", "Vertragsanalyse", "Ausgabenübersicht", "Dokumentassistent", "Kommunikationsassistent", "Übersetzer", "Alltagsrechner"],
  es: ["Asistente de IA", "Cocina inteligente", "Asistente de reparaciones", "PriceRadar", "NeverForget", "Escáner de facturas", "Protección contra estafas", "Análisis de contratos", "Control de gastos", "Asistente de documentos", "Asistente de comunicación", "Traductor inteligente", "Calculadoras"],
  fr: ["Assistant IA", "Cuisine intelligente", "Assistant réparation", "PriceRadar", "NeverForget", "Scanner de factures", "Protection anti-arnaques", "Analyse de contrats", "Suivi des dépenses", "Assistant documentaire", "Assistant de communication", "Traducteur intelligent", "Calculatrices"],
};

export function toolTitle(id: ToolId, locale: Locale) {
  const index = catalog.findIndex((tool) => tool.id === id);
  const translated = locale === "en" ? undefined : labels[locale][index];
  return translated ?? catalog[index]?.title ?? id;
}

const descriptions: Record<Exclude<Locale, "en">, string[]> = {
  sk: [
    "Získaj odpoveď a konkrétne ďalšie kroky.", "Nájdi recepty zo surovín, ktoré máš.", "Zisti, čo sa doma pokazilo a ako postupovať.",
    "Vyhľadaj produkty a porovnaj ceny.", "Maj prehľad o dôležitých termínoch.", "Zisti, čo a dokedy máš zaplatiť.",
    "Odhaľ rizikové znaky v správach a odkazoch.", "Prečítaj si zmluvné podmienky v bežnom jazyku.", "Zaznamenaj účtenky a sleduj výdavky.",
    "Zisti, čo znamená úradný list.", "Nájdi správne slová na odpoveď.", "Prelož text, obrázok alebo dokument.", "Vypočítaj zľavy, náklady a ďalšie hodnoty.",
  ],
  cs: [
    "Získej odpověď a konkrétní další kroky.", "Najdi recepty ze surovin, které máš.", "Zjisti, co se doma porouchalo a jak postupovat.",
    "Vyhledej produkty a porovnej ceny.", "Měj přehled o důležitých termínech.", "Zjisti, co a dokdy máš zaplatit.",
    "Odhal varovné znaky ve zprávách a odkazech.", "Přečti si smluvní podmínky běžným jazykem.", "Zaznamenej účtenky a sleduj výdaje.",
    "Zjisti, co znamená úřední dopis.", "Najdi správná slova pro odpověď.", "Přelož text, obrázek nebo dokument.", "Vypočítej slevy, náklady a další hodnoty.",
  ],
  de: [
    "Erhalte Antworten und konkrete nächste Schritte.", "Finde Rezepte für deine vorhandenen Zutaten.", "Untersuche Defekte im Haushalt.",
    "Suche Produkte und vergleiche Preise.", "Behalte wichtige Fristen im Blick.", "Verstehe Beträge und Zahlungsfristen.",
    "Erkenne Warnzeichen in Nachrichten und Links.", "Lies Vertragsklauseln in verständlicher Sprache.", "Erfasse Belege und behalte deine Ausgaben im Blick.",
    "Verstehe amtliche Schreiben.", "Finde die richtigen Worte für deine Antwort.", "Übersetze Texte, Bilder und Dokumente.", "Berechne Rabatte, Kosten und mehr.",
  ],
  es: [
    "Recibe respuestas y pasos concretos.", "Encuentra recetas con tus ingredientes.", "Identifica averías en casa.",
    "Busca productos y compara precios.", "Controla tus fechas importantes.", "Entiende importes y fechas de pago.",
    "Detecta señales de alarma en mensajes y enlaces.", "Lee cláusulas en un lenguaje claro.", "Registra recibos y consulta tus gastos.",
    "Entiende las cartas oficiales.", "Encuentra las palabras adecuadas para responder.", "Traduce textos, imágenes y documentos.", "Calcula descuentos, costes y más.",
  ],
  fr: [
    "Obtiens des réponses et des étapes concrètes.", "Trouve des recettes avec tes ingrédients.", "Identifie les pannes à la maison.",
    "Cherche des produits et compare les prix.", "Garde un œil sur les échéances importantes.", "Comprends les montants et les dates de paiement.",
    "Repère les signaux suspects dans les messages et les liens.", "Lis les clauses en langage clair.", "Enregistre les reçus et suis tes dépenses.",
    "Comprends les courriers officiels.", "Trouve les bons mots pour répondre.", "Traduis des textes, des images et des documents.", "Calcule les remises, les coûts et plus encore.",
  ],
};

export function toolDescription(id: ToolId, locale: Locale) {
  const index = catalog.findIndex((tool) => tool.id === id);
  const translated = locale === "en" ? undefined : descriptions[locale][index];
  return translated ?? catalog[index]?.description ?? "";
}

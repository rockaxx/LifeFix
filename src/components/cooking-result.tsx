import { Clock3, UsersRound } from "lucide-react";
import type { CookingRecipe, CookingResult } from "@/lib/cooking";
import type { Locale } from "@/lib/i18n";
import type { AiResult } from "@/lib/workspace";

const labels = {
  en: {
    photo: "Recognized in the photo", listed: "You listed", uncertain: "Needs confirmation",
    servings: "Servings", available: "From your ingredients", pantry: "Pantry basics, if you have them",
    missing: "Extra ingredients needed", steps: "Method", notes: "Notes", basics: ["Oil", "Salt", "Pepper", "Water"],
  },
  sk: {
    photo: "Rozpoznané na fotke", listed: "Suroviny, ktoré si uviedol", uncertain: "Na potvrdenie",
    servings: "Porcie", available: "Z tvojich surovín", pantry: "Základné suroviny, ak ich máš",
    missing: "Čo ešte potrebuješ", steps: "Postup", notes: "Poznámky", basics: ["Olej", "Soľ", "Čierne korenie", "Voda"],
  },
  cs: {
    photo: "Rozpoznáno na fotce", listed: "Uvedené suroviny", uncertain: "K potvrzení",
    servings: "Porce", available: "Z tvých surovin", pantry: "Základní suroviny, pokud je máš",
    missing: "Co ještě potřebuješ", steps: "Postup", notes: "Poznámky", basics: ["Olej", "Sůl", "Pepř", "Voda"],
  },
  de: {
    photo: "Auf dem Foto erkannt", listed: "Von dir angegeben", uncertain: "Bitte prüfen",
    servings: "Portionen", available: "Aus deinen Zutaten", pantry: "Vorräte, falls vorhanden",
    missing: "Zusätzlich benötigt", steps: "Zubereitung", notes: "Hinweise", basics: ["Öl", "Salz", "Pfeffer", "Wasser"],
  },
  es: {
    photo: "Identificado en la foto", listed: "Tus ingredientes", uncertain: "Por confirmar",
    servings: "Raciones", available: "De tus ingredientes", pantry: "Básicos de despensa, si los tienes",
    missing: "Ingredientes adicionales", steps: "Preparación", notes: "Notas", basics: ["Aceite", "Sal", "Pimienta", "Agua"],
  },
  fr: {
    photo: "Identifié sur la photo", listed: "Ingrédients indiqués", uncertain: "À confirmer",
    servings: "Portions", available: "Avec tes ingrédients", pantry: "Basiques du placard, si tu en as",
    missing: "Ingrédients supplémentaires", steps: "Préparation", notes: "Notes", basics: ["Huile", "Sel", "Poivre", "Eau"],
  },
} as const;

const sources = ["photo", "listed", "uncertain"] as const;
const pantry = ["oil", "salt", "pepper", "water"] as const;

function ingredientGroups(recipe: CookingRecipe, locale: Locale) {
  return [
    { title: labels[locale].available, rows: recipe.available },
    { title: labels[locale].pantry, rows: recipe.pantry.map((item) => ({
      ...item, name: labels[locale].basics[pantry.indexOf(item.name)],
    })) },
    { title: labels[locale].missing, rows: recipe.missing },
  ].filter(({ rows }) => rows.length > 0);
}

export function CookingContent({ cooking, locale }: { cooking: CookingResult; locale: Locale }) {
  const copy = labels[locale];
  return <>
    {sources.map((source) => {
      const group = cooking.ingredients.filter((item) => item.source === source);
      return group.length > 0 && <div key={source} className={`ingredient-group ${source === "uncertain" ? "ingredient-uncertain" : ""}`}>
        <h3>{copy[source]}</h3>
        <ul>{group.map(({ name }) => <li key={name}>{name}</li>)}</ul>
      </div>;
    })}
    <div className="recipe-list">
      {cooking.recipes.map((recipe, index) => <article className="recipe-card" key={`${recipe.title}-${index}`}>
        <div className="recipe-heading">
          <h3>{recipe.title}</h3>
          <div className="recipe-meta">
            <span><Clock3 size={15} aria-hidden="true" /> {recipe.minutes} min</span>
            <span><UsersRound size={15} aria-hidden="true" /> {copy.servings} {recipe.servings}</span>
          </div>
        </div>
        <div className="recipe-ingredients">
          {ingredientGroups(recipe, locale).map(({ title, rows }) => <div key={title}>
            <h4>{title}</h4>
            <ul>{rows.map(({ name, quantity }, index) => <li key={`${name}-${index}`}><span>{name}</span> <strong>{quantity}</strong></li>)}</ul>
          </div>)}
        </div>
        <h4>{copy.steps}</h4>
        <ol>{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
      </article>)}
    </div>
  </>;
}

export function cookingClipboardText(result: AiResult, locale: Locale) {
  const cooking = result.cooking;
  if (!cooking) return [result.title, result.summary, ...result.steps].join("\n\n");
  const copy = labels[locale];
  const inventory = sources.flatMap((source) => {
    const names = cooking.ingredients.filter((item) => item.source === source).map(({ name }) => name);
    return names.length ? [`${copy[source]}\n${names.join(", ")}`] : [];
  });
  const recipes = cooking.recipes.map((recipe) => [
    recipe.title,
    `${recipe.minutes} min · ${copy.servings} ${recipe.servings}`,
    ...ingredientGroups(recipe, locale).map(({ title, rows }) => [
      title, ...rows.map(({ name, quantity }) => `- ${quantity} ${name}`),
    ].join("\n")),
    [copy.steps, ...recipe.steps.map((step, index) => `${index + 1}. ${step}`)].join("\n"),
  ].join("\n\n"));
  const notes = result.notes.length ? [[copy.notes, ...result.notes].join("\n")] : [];
  return [result.title, ...inventory, ...(recipes.length ? recipes : [result.summary]), ...notes].join("\n\n");
}

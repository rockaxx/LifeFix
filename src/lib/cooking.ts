import { z } from "zod";

const name = z.string().trim().min(1).max(90);
const quantity = z.string().trim().min(1).max(65);

export const detectedIngredientSchema = z.object({
  name,
  source: z.enum(["photo", "listed", "uncertain"]),
});

const measuredIngredientSchema = z.object({ name, quantity });
const pantryIngredientSchema = measuredIngredientSchema.extend({
  name: z.enum(["oil", "salt", "pepper", "water"]),
});

export const cookingRecipeSchema = z.object({
  title: name,
  servings: z.number().int().min(1).max(12),
  minutes: z.number().int().min(1).max(180),
  available: z.array(measuredIngredientSchema).min(1).max(9),
  pantry: z.array(pantryIngredientSchema).max(4),
  missing: z.array(measuredIngredientSchema).max(4),
  steps: z.array(z.string().trim().min(1).max(450)).min(2).max(8),
});

export const cookingResultSchema = z.object({
  ingredients: z.array(detectedIngredientSchema).max(14),
  recipes: z.array(cookingRecipeSchema).max(2),
});

export type CookingResult = z.infer<typeof cookingResultSchema>;
export type CookingRecipe = z.infer<typeof cookingRecipeSchema>;

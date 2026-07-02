import { ArrowLeft, Coffee, Cookie, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import React from "react";
import { useEffect, useRef, useState } from "react";
import { CollapsiblePanel } from "../components/CollapsiblePanel";
import { PageStack } from "../components/PageStack";
import type { Ingredient, Recipe, RecipeGroup } from "../types";
import styles from "./RecipesPage.module.css";

const recipeGroups: RecipeGroup[] = ["Закуска", "Снак", "Основни"];

const groupConfig: Record<RecipeGroup, { icon: React.ReactNode; color: string }> = {
  "Закуска": { icon: <Coffee size={18} />, color: "#f59e0b" },
  "Снак": { icon: <Cookie size={18} />, color: "#10b981" },
  "Основни": { icon: <UtensilsCrossed size={18} />, color: "#3b82f6" },
};

interface RecipesPageProps {
  recipes: Recipe[];
  isEditing: boolean;
  addRecipe: (group: RecipeGroup) => string;
  removeRecipe: (id: string) => void;
  updateRecipe: (id: string, patch: Partial<Recipe>) => void;
  addIngredient: (recipeId: string) => void;
  updateIngredient: (
    recipeId: string,
    ingredientId: string,
    patch: Partial<Pick<Ingredient, "text">>
  ) => void;
  removeIngredient: (recipeId: string, ingredientId: string) => void;
}

export function RecipesPage({
  recipes,
  isEditing,
  addRecipe,
  removeRecipe,
  updateRecipe,
  addIngredient,
  updateIngredient,
  removeIngredient,
}: RecipesPageProps) {
  const [openGroups, setOpenGroups] = useState<Partial<Record<RecipeGroup, boolean>>>({});
  const [activeRecipeId, setActiveRecipeId] = useState<string | null>(null);
  const [isNewRecipe, setIsNewRecipe] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const activeRecipe = activeRecipeId
    ? recipes.find((r) => r.id === activeRecipeId) ?? null
    : null;

  useEffect(() => {
    if (isNewRecipe && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
      setIsNewRecipe(false);
    }
  }, [isNewRecipe]);

  function toggleGroup(group: RecipeGroup) {
    setOpenGroups((s) => ({ ...s, [group]: !s[group] }));
  }

  function handleAddRecipe(group: RecipeGroup) {
    const id = addRecipe(group);
    setActiveRecipeId(id);
    setIsNewRecipe(true);
  }

  // Level 1: Grouped recipe list (collapsible sections)
  if (!activeRecipeId) {
    return (
      <PageStack>
        {recipeGroups.map((group) => {
          const groupRecipes = recipes.filter((r) => r.group === group);
          const { icon, color } = groupConfig[group];
          return (
            <CollapsiblePanel
              key={group}
              icon={<span style={{ color }}>{icon}</span>}
              title={`${group} (${groupRecipes.length})`}
              isOpen={!!openGroups[group]}
              onToggle={() => toggleGroup(group)}
            >
              {isEditing && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => handleAddRecipe(group)}
                >
                  <Plus size={16} />
                  Добави
                </button>
              )}
              {groupRecipes.length === 0 ? (
                <p className={styles.emptyText}>Няма рецепти в тази група.</p>
              ) : (
                <div className={styles.recipeList}>
                  {groupRecipes.map((recipe) => (
                    <button
                      key={recipe.id}
                      type="button"
                      className={styles.recipeCard}
                      onClick={() => setActiveRecipeId(recipe.id)}
                    >
                      {recipe.name}
                    </button>
                  ))}
                </div>
              )}
            </CollapsiblePanel>
          );
        })}
      </PageStack>
    );
  }

  // Level 2: Recipe detail
  return (
    <PageStack>
      <div className={styles.levelHeader}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => setActiveRecipeId(null)}
        >
          <ArrowLeft size={16} />
          Назад
        </button>
      </div>

      {activeRecipe ? (
        <section className="panel">
          <div className={styles.recipeDetail}>
            {isEditing ? (
              <>
                <input
                  ref={nameInputRef}
                  className="title-input"
                  value={activeRecipe.name}
                  onChange={(e) => updateRecipe(activeRecipe.id, { name: e.target.value })}
                  aria-label="Наименование на рецептата"
                />
                <h3>Съставки</h3>
                <div className={styles.ingredientList}>
                  {activeRecipe.ingredients.map((ingredient) => (
                    <div className={styles.ingredientRow} key={ingredient.id}>
                      <input
                        value={ingredient.text}
                        onChange={(e) =>
                          updateIngredient(activeRecipe.id, ingredient.id, {
                            text: e.target.value,
                          })
                        }
                        placeholder="Продукт и количество"
                      />
                      <button
                        type="button"
                        className="icon-button danger"
                        onClick={() => removeIngredient(activeRecipe.id, ingredient.id)}
                        aria-label="Изтрий съставка"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => addIngredient(activeRecipe.id)}
                >
                  <Plus size={16} />
                  Добави съставка
                </button>
                <label className="full-field">
                  Приготвяне
                  <textarea
                    value={activeRecipe.preparation}
                    onChange={(e) =>
                      updateRecipe(activeRecipe.id, { preparation: e.target.value })
                    }
                  />
                </label>
                <button
                  type="button"
                  className="icon-button danger"
                  onClick={() => {
                    removeRecipe(activeRecipe.id);
                    setActiveRecipeId(null);
                  }}
                  aria-label="Изтрий рецепта"
                >
                  <Trash2 size={16} />
                </button>
              </>
            ) : (
              <>
                <h3 className={styles.recipeName}>{activeRecipe.name}</h3>
                <h4>Съставки</h4>
                <ul className="compact-list">
                  {activeRecipe.ingredients.map((ingredient) => (
                    <li key={ingredient.id}>{ingredient.text || "—"}</li>
                  ))}
                </ul>
                {activeRecipe.preparation ? (
                  <>
                    <h4>Приготвяне</h4>
                    <p className={styles.preparationText}>{activeRecipe.preparation}</p>
                  </>
                ) : null}
              </>
            )}
          </div>
        </section>
      ) : null}
    </PageStack>
  );
}

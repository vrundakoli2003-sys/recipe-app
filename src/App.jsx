import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  recipes as defaultRecipes,
  categories,
} from "./data/recipes.js";

import LanguageSwitcher from "./components/LanguageSwitcher.jsx";

import RecipeCard from "./components/RecipeCard.jsx";
import RecipeDetail from "./components/RecipeDetail.jsx";
import RecipeForm from "./components/RecipeForm.jsx";
import SkeletonCard from "./components/SkeletonCard.jsx";
import Toast from "./components/Toast.jsx";

const FAVORITES_KEY = "hearth-favorites";
const RECIPES_KEY = "hearth-custom-recipes";
const RATINGS_KEY = "hearth-ratings";
const REVIEWS_KEY = "hearth-reviews";

export default function App() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [timeFilter, setTimeFilter] = useState("All");
  const [showFavorites, setShowFavorites] = useState(false);
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [navOpen, setNavOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);

  // Loading & Toast States
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "info") => {
    setToast({ message, type });
  };

  // Initial Loading Simulation
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [customRecipes, setCustomRecipes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECIPES_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [ratings, setRatings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RATINGS_KEY)) || {};
    } catch {
      return {};
    }
  });

  const [reviews, setReviews] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(REVIEWS_KEY)) || {};
    } catch {
      return {};
    }
  });

  const allRecipes = useMemo(
    () => [...defaultRecipes, ...customRecipes],
    [customRecipes]
  );

  /* =========================
     LOCAL STORAGE
  ========================= */

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(RECIPES_KEY, JSON.stringify(customRecipes));
  }, [customRecipes]);

  useEffect(() => {
    localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings));
  }, [ratings]);

  useEffect(() => {
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
  }, [reviews]);

  /* =========================
     FAVORITES
  ========================= */

  function toggleFavorite(id) {
    setFavorites((current) => {
      const isFav = current.includes(id);
      if (isFav) {
        showToast("Removed from saved recipes", "info");
        return current.filter((item) => item !== id);
      } else {
        showToast("Added to saved recipes!", "success");
        return [...current, id];
      }
    });
  }

  /* =========================
     CATEGORY
  ========================= */

  function selectCategory(category) {
    setActiveCategory(category);
    setShowFavorites(false);
    setNavOpen(false);
  }

  function selectFavorites() {
    setShowFavorites(true);
    setNavOpen(false);
  }

  /* =========================
     ADD / EDIT
  ========================= */

  function saveRecipe(recipe) {
    setCustomRecipes((current) => {
      const exists = current.some((item) => item.id === recipe.id);
      if (exists) {
        showToast("Recipe updated successfully!", "success");
        return current.map((item) => (item.id === recipe.id ? recipe : item));
      }
      showToast("New recipe created!", "success");
      return [...current, recipe];
    });

    setShowForm(false);
    setEditingRecipe(null);
    setActiveRecipe(recipe);
  }

  function editRecipe(recipe) {
    setEditingRecipe(recipe);
    setShowForm(true);
  }

  /* =========================
     DELETE
  ========================= */

  function deleteRecipe(id) {
    setCustomRecipes((current) =>
      current.filter((recipe) => recipe.id !== id)
    );

    setFavorites((current) =>
      current.filter((favorite) => favorite !== id)
    );

    setActiveRecipe(null);
    showToast("Recipe deleted", "info");
  }

  /* =========================
     RATING & REVIEWS
  ========================= */

  function rateRecipe(id, rating) {
    setRatings((current) => ({
      ...current,
      [id]: rating,
    }));
    showToast(`Rated ${rating} star${rating > 1 ? "s" : ""}`, "success");
  }

  function addReview(id, review) {
    setReviews((current) => ({
      ...current,
      [id]: [...(current[id] || []), review],
    }));
    showToast("Review submitted!", "success");
  }

  /* =========================
     COUNTS
  ========================= */

  const counts = useMemo(() => {
    const map = {
      All: allRecipes.length,
    };

    categories.forEach((category) => {
      map[category] = allRecipes.filter(
        (recipe) => recipe.category === category
      ).length;
    });

    return map;
  }, [allRecipes]);

  /* =========================
     FILTER
  ========================= */

  const filtered = useMemo(() => {
    return allRecipes.filter((recipe) => {
      const matchesSearch =
        recipe.title.toLowerCase().includes(query.toLowerCase()) ||
        recipe.blurb.toLowerCase().includes(query.toLowerCase());

      const matchesCategory =
        activeCategory === "All" || recipe.category === activeCategory;

      const matchesFavorite =
        !showFavorites || favorites.includes(recipe.id);

      const matchesDifficulty =
        difficulty === "All" || recipe.difficulty === difficulty;

      let matchesTime = true;

      if (timeFilter === "under15") {
        matchesTime = recipe.time < 15;
      }

      if (timeFilter === "15to30") {
        matchesTime = recipe.time >= 15 && recipe.time <= 30;
      }

      if (timeFilter === "30to60") {
        matchesTime = recipe.time > 30 && recipe.time <= 60;
      }

      if (timeFilter === "60plus") {
        matchesTime = recipe.time > 60;
      }

      return (
        matchesSearch &&
        matchesCategory &&
        matchesFavorite &&
        matchesDifficulty &&
        matchesTime
      );
    });
  }, [
    allRecipes,
    query,
    activeCategory,
    showFavorites,
    favorites,
    difficulty,
    timeFilter,
  ]);

  const heading = showFavorites
    ? "Saved recipes"
    : activeCategory === "All"
    ? "All recipes"
    : activeCategory;

  return (
    <div className="shell">
      {/* TOAST NOTIFICATION */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* MOBILE NAV */}
      <button
        className="nav-toggle"
        onClick={() => setNavOpen((current) => !current)}
      >
        <span />
        <span />
        <span />
      </button>

      {/* SIDEBAR */}
      <aside className={`sidebar ${navOpen ? "is-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">H</span>
          <span className="brand-name">Hearth</span>
          <LanguageSwitcher />
        </div>

        <nav>
          <span className="nav-label">Browse</span>

          <ul className="nav-list">
            <li>
              <button
                className={
                  activeCategory === "All" && !showFavorites ? "is-active" : ""
                }
                onClick={() => selectCategory("All")}
              >
                <span>All recipes</span>
                <span className="nav-count">{counts.All}</span>
              </button>
            </li>

            {categories.map((category) => (
              <li key={category}>
                <button
                  className={
                    activeCategory === category && !showFavorites
                      ? "is-active"
                      : ""
                  }
                  onClick={() => selectCategory(category)}
                >
                  <span>{category}</span>
                  <span className="nav-count">{counts[category]}</span>
                </button>
              </li>
            ))}
          </ul>

          <span className="nav-label">Library</span>

          <ul className="nav-list">
            <li>
              <button
                className={showFavorites ? "is-active" : ""}
                onClick={selectFavorites}
              >
                <span>Saved</span>
                <span className="nav-count">{favorites.length}</span>
              </button>
            </li>

            <li>
              <button
                onClick={() => {
                  setShowFavorites(false);
                  setEditingRecipe(null);
                  setShowForm(true);
                }}
              >
                <span>+ Add Recipe</span>
              </button>
            </li>
          </ul>
        </nav>
      </aside>

      {/* MAIN */}
      <main className="content">
        <header className="content-header">
          <div>
            <h1>{heading}</h1>
            <p>
              {filtered.length} of {allRecipes.length} recipes
            </p>
          </div>

          <div className="search-wrap">
            <svg
              className="search-icon"
              viewBox="0 0 20 20"
              fill="none"
            >
              <circle
                cx="9"
                cy="9"
                r="6.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M14 14L18 18"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>

            <input
              type="search"
              placeholder="Search recipes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </header>

        {/* FILTERS */}
        <div className="filter-bar">
          <div className="filter-group">
            <span>Difficulty</span>

            {["All", "Easy", "Medium", "Hard"].map((item) => (
              <button
                key={item}
                className={difficulty === item ? "filter-active" : ""}
                onClick={() => setDifficulty(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="filter-group">
            <span>Cooking time</span>

            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
            >
              <option value="All">All times</option>
              <option value="under15">Under 15 min</option>
              <option value="15to30">15–30 min</option>
              <option value="30to60">30–60 min</option>
              <option value="60plus">60+ min</option>
            </select>
          </div>
        </div>

        {/* GRID / SKELETON LOADING */}
        {isLoading ? (
          <div className="grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <p>No recipes match</p>
            <span>Try changing your search or filters.</span>
          </div>
        ) : (
          <div className="grid">
            {filtered.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                isFavorite={favorites.includes(recipe.id)}
                onOpen={() => setActiveRecipe(recipe)}
                onToggleFavorite={() => toggleFavorite(recipe.id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* DETAIL */}
      {activeRecipe && (
        <RecipeDetail
          recipe={activeRecipe}
          isFavorite={favorites.includes(activeRecipe.id)}
          onClose={() => setActiveRecipe(null)}
          onToggleFavorite={() => toggleFavorite(activeRecipe.id)}
          rating={ratings[activeRecipe.id] || 0}
          reviews={reviews[activeRecipe.id] || []}
          onRate={rateRecipe}
          onAddReview={(review) => addReview(activeRecipe.id, review)}
          onDelete={deleteRecipe}
          onEdit={editRecipe}
        />
      )}

      {/* ADD / EDIT FORM */}
      {showForm && (
        <RecipeForm
          recipe={editingRecipe}
          categories={categories}
          onSave={saveRecipe}
          onClose={() => {
            setShowForm(false);
            setEditingRecipe(null);
          }}
        />
      )}
    </div>
  );
}
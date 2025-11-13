import React, { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import "./App.css";

export default function App() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  // Load unique categories
  useEffect(() => {
    let mounted = true;
    async function loadCategories() {
      const { data, error } = await supabase
        .from("items")
        .select("category")
        .order("category", { ascending: true });

      if (!mounted) return;
      if (error) {
        console.error("Supabase categories error:", error);
        return;
      }

      const unique = Array.from(new Set((data || []).map((r) => r.category)));
      setCategories(unique);
    }

    loadCategories();
    return () => {
      mounted = false;
    };
  }, []);

  // Fetch items from Supabase with search + category filter
  async function fetchItems({ q = "", category = "all" } = {}) {
    setSearchLoading(true);

    let queryBuilder = supabase
      .from("items")
      .select("id, category, name, code")
      .order("id", { ascending: true })
      .limit(200);

    if (category && category !== "all") {
      queryBuilder = queryBuilder.eq("category", category);
    }

    const search = q.trim();
    if (search) {
      const safe = search.replace(/%/g, "\\%").replace(/_/g, "\\_");
      queryBuilder = queryBuilder.or(
        `name.ilike.%${safe}%,code.ilike.%${safe}%`
      );
    }

    const { data, error } = await queryBuilder;
    setSearchLoading(false);
    if (error) {
      console.error("Supabase items error:", error);
      return;
    }
    setItems(data || []);
    setLoading(false);
  }

  // Initial fetch
  useEffect(() => {
    setLoading(true);
    fetchItems({ q: "", category: "all" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced search and category filtering
  useEffect(() => {
    setSelectedCode(null);
    const timeout = setTimeout(() => {
      fetchItems({ q: query, category: categoryFilter });
    }, 280);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, categoryFilter]);

  const resultsCount = items.length;

  return (
    <div className="app">
      <header className="topHeader">
        <h1 className="title">Search: Category — Name — Code</h1>

        <div className="searchRow">
          <input
            className="searchInput"
            placeholder="Search by name or code..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search"
          />
        </div>

        <div className="centerCard" role="status" aria-live="polite">
          <div className="centerLabel">Selected Code</div>
          <div className="centerValue">
            {selectedCode ? (
              selectedCode
            ) : (
              <span className="hint">— none selected —</span>
            )}
          </div>
        </div>
      </header>

      <main className="main">
        <div className="filterRow">
          <label className="filterLabel" htmlFor="categorySelect">
            Category
          </label>
          <select
            id="categorySelect"
            className="categorySelect"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="meta">
            {searchLoading ? "Searching..." : `${resultsCount} results`}
          </div>
        </div>

        <section className="tableWrap">
          {loading ? (
            <div className="empty">Loading...</div>
          ) : items.length === 0 ? (
            <div className="empty">No results found.</div>
          ) : (
            <ul className="tableList">
              {items.map((it) => (
                <li
                  key={it.id}
                  className={`tableRow ${
                    selectedCode === it.code ? "activeRow" : ""
                  }`}
                  onClick={() => setSelectedCode(it.code)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) =>
                    e.key === "Enter" && setSelectedCode(it.code)
                  }
                >
                  <div className="cell cellCategory">{it.category}</div>
                  <div className="cell cellName">{it.name}</div>
                  <div className="cell cellCode">{it.code}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer className="footer">
        <small>
          Use search and filters — the interface is optimized for mobile devices.
        </small>
      </footer>
    </div>
  );
}

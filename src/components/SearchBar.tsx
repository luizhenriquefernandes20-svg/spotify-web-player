import { useState } from "react";
import type { FormEvent } from "react";

export function SearchBar({ onSearch, loading }: { onSearch: (query: string) => void; loading: boolean }) {
  const [value, setValue] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (value.trim()) onSearch(value.trim());
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Buscar músicas, artistas, álbuns..."
        autoFocus
      />
      <button type="submit" disabled={loading || !value.trim()}>
        {loading ? "Buscando..." : "Buscar"}
      </button>
    </form>
  );
}

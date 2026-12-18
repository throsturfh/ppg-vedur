import { useMemo, useState } from "react";
import { terrainLabel } from "../data/spots";
import { sanitizeSector } from "../lib/storage";
import { sectorLabel } from "../lib/wind";
import type { Sector, Spot } from "../types";
import { Dialog } from "./Dialog";

type Draft = {
  id: string | null;
  builtin: boolean;
  name: string;
  region: string;
  lat: string;
  lon: string;
  anyDir: boolean;
  from: string;
  to: string;
  note: string;
  terrain: Spot["terrain"];
};

export function SpotPanel({
  spots,
  selectedId,
  favorites,
  onSelect,
  onToggleFavorite,
  onSave,
  onDelete,
  onSaveSector,
}: {
  spots: Spot[];
  selectedId: string;
  favorites: string[];
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onSave: (spot: Spot) => void;
  onDelete: (id: string) => void;
  onSaveSector: (id: string, sector: Sector) => void;
}) {
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const favoriteSpots = spots.filter((spot) => favorites.includes(spot.id));
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return spots;
    return spots.filter((spot) => `${spot.name} ${spot.region}`.toLowerCase().includes(q));
  }, [query, spots]);
  const regions = [...new Set(filtered.map((spot) => spot.region))];

  function openNew() {
    setFormError(null);
    setDraft({
      id: null,
      builtin: false,
      name: "",
      region: "Eigin staðir",
      lat: "",
      lon: "",
      anyDir: true,
      from: "180",
      to: "240",
      note: "",
      terrain: "flat",
    });
  }

  function openEdit(spot: Spot) {
    setFormError(null);
    setDraft({
      id: spot.id,
      builtin: !spot.custom,
      name: spot.name,
      region: spot.region,
      lat: String(spot.lat),
      lon: String(spot.lon),
      anyDir: spot.sector.kind === "any",
      from: spot.sector.kind === "sector" ? String(Math.round(spot.sector.from)) : "180",
      to: spot.sector.kind === "sector" ? String(Math.round(spot.sector.to)) : "240",
      note: spot.note ?? "",
      terrain: spot.terrain,
    });
  }

  function saveDraft() {
    if (!draft) return;
    const sector = sanitizeSector(
      draft.anyDir
        ? { kind: "any" }
        : { kind: "sector", from: Number(draft.from.replace(",", ".")), to: Number(draft.to.replace(",", ".")) },
    );
    if (!sector) {
      setFormError("Kjörátt þarf að vera tölur í gráðum, eða allar áttir.");
      return;
    }
    if (draft.builtin && draft.id) {
      onSaveSector(draft.id, sector);
      setDraft(null);
      return;
    }
    const lat = Number(draft.lat.replace(",", "."));
    const lon = Number(draft.lon.replace(",", "."));
    if (!draft.name.trim()) {
      setFormError("Staðurinn þarf nafn.");
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      setFormError("Breidd þarf að vera −90 til 90 og lengd −180 til 180.");
      return;
    }
    onSave({
      id: draft.id ?? `c-${crypto.randomUUID()}`,
      name: draft.name.trim(),
      region: draft.region.trim() || "Eigin staðir",
      lat,
      lon,
      terrain: draft.terrain,
      sector,
      note: draft.note.trim() || undefined,
      custom: true,
    });
    setDraft(null);
  }

  return (
    <section className="panel spots">
      <div className="panel-head">
        <h2>Staðir</h2>
        <button type="button" className="btn small" onClick={openNew}>
          Nýr staður
        </button>
      </div>
      <input
        className="field"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Leita að stað"
        aria-label="Leita að stað"
      />
      {favoriteSpots.length > 0 && !query && (
        <SpotGroup
          title="Uppáhald"
          spots={favoriteSpots}
          selectedId={selectedId}
          favorites={favorites}
          onSelect={onSelect}
          onToggleFavorite={onToggleFavorite}
          onEdit={openEdit}
        />
      )}
      {regions.map((region) => (
        <SpotGroup
          key={region}
          title={region}
          spots={filtered.filter((spot) => spot.region === region)}
          selectedId={selectedId}
          favorites={favorites}
          onSelect={onSelect}
          onToggleFavorite={onToggleFavorite}
          onEdit={openEdit}
        />
      ))}
      {filtered.length === 0 && <p className="muted">Enginn staður passar við leitina.</p>}
      <Dialog open={draft != null} title={draft?.id ? "Breyta stað" : "Nýr staður"} onClose={() => setDraft(null)}>
        {draft && (
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              saveDraft();
            }}
          >
            <label>
              Nafn
              <input className="field" value={draft.name} disabled={draft.builtin} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </label>
            <label>
              Svæði
              <input className="field" value={draft.region} disabled={draft.builtin} onChange={(event) => setDraft({ ...draft, region: event.target.value })} />
            </label>
            <div className="split">
              <label>
                Breidd
                <input className="field" inputMode="decimal" value={draft.lat} disabled={draft.builtin} onChange={(event) => setDraft({ ...draft, lat: event.target.value })} />
              </label>
              <label>
                Lengd
                <input className="field" inputMode="decimal" value={draft.lon} disabled={draft.builtin} onChange={(event) => setDraft({ ...draft, lon: event.target.value })} />
              </label>
            </div>
            {!draft.builtin && (
              <label>
                Tegund
                <select className="field" value={draft.terrain} onChange={(event) => setDraft({ ...draft, terrain: event.target.value as Spot["terrain"] })}>
                  <option value="hill">Hæð</option>
                  <option value="flat">Slétta</option>
                  <option value="coast">Strönd</option>
                </select>
              </label>
            )}
            <label className="check">
              <input type="checkbox" checked={draft.anyDir} onChange={(event) => setDraft({ ...draft, anyDir: event.target.checked })} />
              Allar áttir
            </label>
            {!draft.anyDir && (
              <div className="split">
                <label>
                  Kjörátt frá °
                  <input className="field" inputMode="numeric" value={draft.from} onChange={(event) => setDraft({ ...draft, from: event.target.value })} />
                </label>
                <label>
                  til °
                  <input className="field" inputMode="numeric" value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
                </label>
              </div>
            )}
            <p className="muted">Vindurinn kemur úr þessum geira. Þetta er tillaga sem þú getur breytt.</p>
            <label>
              Athugasemd
              <textarea className="field" rows={3} value={draft.note} disabled={draft.builtin} onChange={(event) => setDraft({ ...draft, note: event.target.value })} />
            </label>
            {formError && <p className="form-error">{formError}</p>}
            <div className="form-actions">
              <button type="submit" className="btn">
                Vista
              </button>
              {draft.id && !draft.builtin && (
                <button
                  type="button"
                  className="btn danger"
                  onClick={() => {
                    onDelete(draft.id as string);
                    setDraft(null);
                  }}
                >
                  Eyða
                </button>
              )}
            </div>
          </form>
        )}
      </Dialog>
    </section>
  );
}

function SpotGroup({
  title,
  spots,
  selectedId,
  favorites,
  onSelect,
  onToggleFavorite,
  onEdit,
}: {
  title: string;
  spots: Spot[];
  selectedId: string;
  favorites: string[];
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (spot: Spot) => void;
}) {
  if (!spots.length) return null;
  return (
    <div className="spot-group">
      <h3>{title}</h3>
      <ul>
        {spots.map((spot) => {
          const active = spot.id === selectedId;
          const favorite = favorites.includes(spot.id);
          return (
            <li key={`${title}-${spot.id}`}>
              <button type="button" className={active ? "spot active" : "spot"} onClick={() => onSelect(spot.id)}>
                <span className="spot-name">{spot.name}</span>
                <span className="spot-meta">
                  {terrainLabel(spot.terrain)} · {sectorLabel(spot.sector)} · {spot.lat.toFixed(3)}, {spot.lon.toFixed(3)}
                </span>
              </button>
              <button type="button" className="icon-btn" aria-label={favorite ? "Taka úr uppáhaldi" : "Setja í uppáhald"} onClick={() => onToggleFavorite(spot.id)}>
                {favorite ? "★" : "☆"}
              </button>
              <button type="button" className="icon-btn" aria-label={`Breyta ${spot.name}`} onClick={() => onEdit(spot)}>
                Átt
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

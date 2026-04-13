import { useState, useRef, useEffect } from 'react';
import {
  REGION_GROUPS,
  COUNTRY_NAMES,
  getCountryName,
  getFlagEmoji,
} from '../lib/constants';

function PillTag({ label, onRemove }) {
  return (
    <span className="pill">
      {label}
      <button onClick={onRemove} aria-label={`Remove ${label}`}>
        ×
      </button>
    </span>
  );
}

function AddDropdown({ options, onSelect, placeholder }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (options.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="text-xs text-brand-purple-light hover:text-accent-white transition-colors flex items-center gap-1"
      >
        <span className="text-brand-purple">+</span> Add
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 w-48 max-h-40 overflow-y-auto glass rounded-lg shadow-xl z-50 py-1 animate-scale-in">
          {options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => {
                onSelect(opt.value);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-text-muted hover:text-accent-white hover:bg-brand-purple/10 transition-colors"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CountrySearch({ coveredCountries, selectedCountries, onSelect }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = coveredCountries
    .filter(
      (code) =>
        !selectedCountries.includes(code) &&
        getCountryName(code).toLowerCase().includes(query.toLowerCase())
    )
    .slice(0, 10);

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <svg
          className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search countries..."
          className="search-input"
        />
      </div>
      {open && query.length > 0 && filtered.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 glass rounded-lg shadow-xl z-50 py-1 animate-scale-in max-h-40 overflow-y-auto">
          {filtered.map((code) => (
            <button
              key={code}
              onClick={() => {
                onSelect(code);
                setQuery('');
                setOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-text-muted hover:text-accent-white hover:bg-brand-purple/10 transition-colors flex items-center gap-2"
            >
              <span>{getFlagEmoji(code)}</span>
              <span>{getCountryName(code)}</span>
            </button>
          ))}
        </div>
      )}
      {open && query.length > 0 && filtered.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 glass rounded-lg shadow-xl z-50 py-2 px-3 text-xs text-text-muted">
          No matching countries
        </div>
      )}
    </div>
  );
}

export default function FilterBar({
  allRegions,
  allMethods,
  coveredCountries,
  filters,
  onFilterChange,
  totalCountries,
  filteredCount,
}) {
  const regionGroupNames = Object.keys(REGION_GROUPS);
  const availableRegions = regionGroupNames.filter(
    (r) => !filters.regions.includes(r)
  );
  const availableMethods = allMethods.filter(
    (m) => !filters.methods.includes(m)
  );

  const removeRegion = (r) =>
    onFilterChange({ ...filters, regions: filters.regions.filter((x) => x !== r) });
  const removeCountry = (c) =>
    onFilterChange({ ...filters, countries: filters.countries.filter((x) => x !== c) });
  const removeMethod = (m) =>
    onFilterChange({ ...filters, methods: filters.methods.filter((x) => x !== m) });

  const addRegion = (r) =>
    onFilterChange({ ...filters, regions: [...filters.regions, r] });
  const addCountry = (c) =>
    onFilterChange({ ...filters, countries: [...filters.countries, c] });
  const addMethod = (m) =>
    onFilterChange({ ...filters, methods: [...filters.methods, m] });

  const totalActive =
    filters.regions.length + filters.countries.length + filters.methods.length;

  const clearAll = () =>
    onFilterChange({ regions: [], countries: [], methods: [] });

  return (
    <div className="h-full flex flex-col p-4 space-y-5 overflow-y-auto">
      <div>
        <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1">
          Explore
        </h3>
        <p className="text-[11px] text-text-muted/60">
          Filter coverage by region, country, or payment method
        </p>
      </div>

      {/* Region */}
      <div>
        <label className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 block">
          Region
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {filters.regions.map((r) => (
            <PillTag key={r} label={r} onRemove={() => removeRegion(r)} />
          ))}
        </div>
        <AddDropdown
          options={availableRegions.map((r) => ({ value: r, label: r }))}
          onSelect={addRegion}
          placeholder="Add region"
        />
      </div>

      {/* Country */}
      <div>
        <label className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 block">
          Country
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {filters.countries.map((c) => (
            <PillTag
              key={c}
              label={`${getFlagEmoji(c)} ${getCountryName(c)}`}
              onRemove={() => removeCountry(c)}
            />
          ))}
        </div>
        <CountrySearch
          coveredCountries={coveredCountries}
          selectedCountries={filters.countries}
          onSelect={addCountry}
        />
      </div>

      {/* Payment Method */}
      <div>
        <label className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 block">
          Payment Method
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {filters.methods.map((m) => (
            <PillTag key={m} label={m} onRemove={() => removeMethod(m)} />
          ))}
        </div>
        <AddDropdown
          options={availableMethods.map((m) => ({ value: m, label: m }))}
          onSelect={addMethod}
          placeholder="Add method"
        />
      </div>

      {/* Divider + status */}
      <div className="border-t border-border pt-4 mt-auto">
        {totalActive > 0 && (
          <button
            onClick={clearAll}
            className="text-xs text-text-muted hover:text-brand-purple-light transition-colors mb-3 block"
          >
            Clear All ({totalActive})
          </button>
        )}
        <div className="text-center">
          <div className="text-2xl font-bold text-accent-white">
            {filteredCount}
          </div>
          <div className="text-[11px] text-text-muted">
            of {totalCountries} countries highlighted
          </div>
        </div>
      </div>
    </div>
  );
}

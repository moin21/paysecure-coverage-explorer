import { useState, useMemo, useCallback } from 'react';
import { getFlagEmoji, getCountryName } from '../lib/constants';
import { fetchCountryDetail } from '../lib/api';

// Cache country methods
const countryMethodsCache = new Map();
async function getCountryMethods(code) {
  if (countryMethodsCache.has(code)) return countryMethodsCache.get(code);
  const data = await fetchCountryDetail(code);
  countryMethodsCache.set(code, data.methods);
  return data.methods;
}

export default function LeftPanel({
  groupedData,
  onAddMethod,
  onRemoveMethod,
  onFlyToRegion,
  onFlyToCountry,
  basketItems,
}) {
  const [search, setSearch] = useState('');
  const [expandedRegions, setExpandedRegions] = useState({});
  const [expandedCountries, setExpandedCountries] = useState({});
  const [countryMethods, setCountryMethods] = useState({}); // { code: methods[] }

  const toggleRegion = (region) => {
    setExpandedRegions((prev) => ({ ...prev, [region]: !prev[region] }));
  };

  const toggleCountries = (region) => {
    setExpandedCountries((prev) => ({ ...prev, [region]: !prev[region] }));
  };

  const loadCountryMethods = useCallback(async (code) => {
    if (countryMethods[code]) return;
    const methods = await getCountryMethods(code);
    setCountryMethods((prev) => ({ ...prev, [code]: methods }));
  }, [countryMethods]);

  const [expandedCountryMethods, setExpandedCountryMethods] = useState({});
  const toggleCountryMethods = (code) => {
    setExpandedCountryMethods((prev) => ({ ...prev, [code]: !prev[code] }));
    loadCountryMethods(code);
  };

  const isInBasket = (country, method) =>
    basketItems.some((i) => i.country === country && i.method === method);

  // Filter data based on search
  const filteredData = useMemo(() => {
    if (!search.trim()) return { groups: groupedData, countryMatches: [] };
    const q = search.toLowerCase();

    // Match regions/methods
    const groups = groupedData
      .map((group) => ({
        ...group,
        methods: group.methods.filter(
          (m) =>
            m.method.toLowerCase().includes(q) ||
            group.region.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.methods.length > 0 || group.region.toLowerCase().includes(q));

    // Match countries
    const allCountries = groupedData.flatMap((g) =>
      g.countries.map((code) => ({ code, region: g.region }))
    );
    const countryMatches = allCountries.filter((c) =>
      getCountryName(c.code).toLowerCase().includes(q)
    );

    return { groups, countryMatches };
  }, [groupedData, search]);

  if (!groupedData || groupedData.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <div className="text-sm text-text-muted animate-pulse">Loading coverage...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Search */}
      <div className="p-3 border-b border-border/30">
        <div className="relative">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search regions, methods, countries..."
            className="search-input"
          />
        </div>

        {/* Country search results — show with methods */}
        {filteredData.countryMatches?.length > 0 && (
          <div className="mt-2 border-b border-border/20 pb-2">
            <div className="text-[10px] text-text-muted/50 uppercase tracking-wider mb-1">Countries</div>
            {filteredData.countryMatches.slice(0, 6).map(({ code, region }) => (
              <CountryWithMethods
                key={code}
                code={code}
                region={region}
                methods={countryMethods[code]}
                expanded={expandedCountryMethods[code]}
                onToggle={() => toggleCountryMethods(code)}
                onFlyTo={() => {
                  onFlyToCountry?.(code);
                  setSearch('');
                }}
                onAddMethod={onAddMethod}
                onRemoveMethod={onRemoveMethod}
                isInBasket={isInBasket}
              />
            ))}
          </div>
        )}
      </div>

      {/* Region tree */}
      <div className="flex-1 overflow-y-auto">
        {filteredData.groups.map((group) => {
          const isExpanded = expandedRegions[group.region] !== false;
          const showCountries = expandedCountries[group.region];

          return (
            <div key={group.region} className="border-b border-border/20">
              {/* Region header */}
              <button
                onClick={() => {
                  toggleRegion(group.region);
                  onFlyToRegion?.(group.region);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-brand-purple/5 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <svg
                    className={`w-3 h-3 text-text-muted transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                    fill="currentColor" viewBox="0 0 20 20"
                  >
                    <path d="M6 4l8 6-8 6V4z" />
                  </svg>
                  <span className="text-sm font-medium text-accent-white">{group.region}</span>
                </div>
                <span className="text-[11px] text-text-muted">
                  {group.methods.length} method{group.methods.length !== 1 ? 's' : ''}
                </span>
              </button>

              {isExpanded && (
                <div className="pb-1">
                  {/* Region-level methods */}
                  {group.methods.map((m) => {
                    const added = isInBasket(group.region, m.method);
                    return (
                      <button
                        key={m.method}
                        onClick={() => {
                          if (added) {
                            onRemoveMethod?.(group.region, m.method);
                          } else {
                            onAddMethod({
                              region: group.region,
                              country: group.region,
                              countryCode: null,
                              method: m.method,
                              status: m.status,
                            });
                          }
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 pl-8 transition-colors cursor-pointer ${
                          added ? 'bg-brand-purple/10' : 'hover:bg-brand-purple/5'
                        }`}
                      >
                        <span className={`text-xs truncate ${added ? 'text-brand-purple-light' : 'text-accent-white/80'}`}>
                          {m.method}
                        </span>
                        <span className={`flex-shrink-0 text-sm ${added ? 'text-brand-purple-light' : 'text-brand-purple-light/50'}`}>
                          {added ? '✓' : '+'}
                        </span>
                      </button>
                    );
                  })}

                  {/* Expandable countries with methods */}
                  {group.countries.length > 0 && (
                    <div className="px-3 pl-8 py-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCountries(group.region);
                        }}
                        className="text-[11px] text-text-muted/60 hover:text-brand-purple-light transition-colors flex items-center gap-1 py-1"
                      >
                        <svg
                          className={`w-2.5 h-2.5 transition-transform ${showCountries ? 'rotate-90' : ''}`}
                          fill="currentColor" viewBox="0 0 20 20"
                        >
                          <path d="M6 4l8 6-8 6V4z" />
                        </svg>
                        {group.countries.length} countr{group.countries.length !== 1 ? 'ies' : 'y'}
                      </button>
                      {showCountries && (
                        <div className="mt-1 space-y-0.5 pb-1">
                          {group.countries.map((code) => (
                            <CountryWithMethods
                              key={code}
                              code={code}
                              region={group.region}
                              methods={countryMethods[code]}
                              expanded={expandedCountryMethods[code]}
                              onToggle={() => toggleCountryMethods(code)}
                              onFlyTo={() => onFlyToCountry?.(code)}
                              onAddMethod={onAddMethod}
                              onRemoveMethod={onRemoveMethod}
                              isInBasket={isInBasket}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Country row with expandable methods */
function CountryWithMethods({
  code,
  region,
  methods,
  expanded,
  onToggle,
  onFlyTo,
  onAddMethod,
  onRemoveMethod,
  isInBasket,
}) {
  const name = getCountryName(code);
  const flag = getFlagEmoji(code);

  // Both chevron and name toggle THIS country's methods only.
  // No sibling countries are touched. No globe-fly side effect.
  const toggle = (e) => {
    e.stopPropagation();
    onToggle();
  };

  return (
    <div>
      <div className="flex items-center w-full hover:bg-brand-purple/5 rounded transition-colors group">
        <button
          onClick={toggle}
          className="flex-shrink-0 flex items-center justify-center w-6 h-7 rounded hover:bg-brand-purple/10 transition-colors"
          aria-label={expanded ? 'Collapse methods' : 'Expand methods'}
        >
          <svg
            className={`w-2.5 h-2.5 text-text-muted/60 transition-transform ${expanded ? 'rotate-90' : ''}`}
            fill="currentColor" viewBox="0 0 20 20"
          >
            <path d="M6 4l8 6-8 6V4z" />
          </svg>
        </button>
        <button
          onClick={toggle}
          className="flex-1 min-w-0 text-left text-xs px-1 py-1.5 truncate"
        >
          <span className="text-text-muted/80 group-hover:text-brand-purple-light">
            {flag} {name}
          </span>
        </button>
        {methods && (
          <span className="text-[10px] text-text-muted/40 px-1.5 flex-shrink-0">{methods.length}</span>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onFlyTo(); }}
          className="flex-shrink-0 flex items-center justify-center w-6 h-7 rounded opacity-0 group-hover:opacity-100 text-text-muted/50 hover:text-brand-purple-light hover:bg-brand-purple/10 transition-all"
          aria-label={`Fly globe to ${name}`}
          title="Show on globe"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
          </svg>
        </button>
      </div>

      {expanded && methods && (
        <div className="ml-6 mb-1">
          {methods.map((m) => {
            const added = isInBasket(name, m.method);
            return (
              <button
                key={m.method}
                onClick={() => {
                  if (added) {
                    onRemoveMethod?.(name, m.method);
                  } else {
                    onAddMethod({
                      region,
                      country: name,
                      countryCode: code,
                      method: m.method,
                      status: m.status,
                    });
                  }
                }}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded transition-colors text-xs ${
                  added ? 'bg-brand-purple/10 text-brand-purple-light' : 'text-accent-white/70 hover:bg-brand-purple/5'
                }`}
              >
                <span className="truncate">{m.method}</span>
                <span className={`flex-shrink-0 text-sm ${added ? 'text-brand-purple-light' : 'text-brand-purple-light/40'}`}>
                  {added ? '✓' : '+'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {expanded && !methods && (
        <div className="ml-6 py-2 text-[11px] text-text-muted/40 animate-pulse">Loading...</div>
      )}
    </div>
  );
}

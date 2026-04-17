import { useEffect, useRef, useState } from 'react';
import { REGION_ACCENTS, getFlagEmoji } from '../lib/constants';

/**
 * Selection Panel — Country cards with method pills.
 * Design: paysecure.com 2026 brand (primary #5223BC, lime accent #DFF34F on 3+ countries)
 */
export default function SelectionPanel({
  items,
  onRemoveItem,
  onOpenInquiry,
  groupedData,
}) {
  // Build a countryCode/name → region lookup from groupedData
  const countryToRegion = {};
  if (groupedData) {
    for (const g of groupedData) {
      for (const code of g.countries) {
        countryToRegion[code] = g.region;
      }
    }
  }

  if (!items || items.length === 0) {
    return <EmptyState />;
  }

  // Group by country (display name)
  const grouped = {};
  for (const item of items) {
    const key = item.country;
    if (!grouped[key]) grouped[key] = { items: [], countryCode: item.countryCode, region: item.region || countryToRegion[item.countryCode] };
    grouped[key].items.push(item);
  }

  const totalMethods = items.length;
  const totalCountries = Object.keys(grouped).length;
  const isMilestone = totalCountries >= 3;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-border/30 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-accent-white uppercase tracking-wider">
            Your Selection
          </h3>
          <p className="text-[11px] text-text-muted mt-0.5">
            <AnimatedCount value={totalMethods} /> method{totalMethods !== 1 ? 's' : ''}
            <span className="mx-1 text-text-muted/50">·</span>
            <AnimatedCount value={totalCountries} /> countr{totalCountries !== 1 ? 'ies' : 'y'}
          </p>
        </div>
        <button
          onClick={() => {
            // clear every item
            for (const item of [...items]) {
              onRemoveItem(item.country, item.method);
            }
          }}
          className="text-[11px] text-text-muted/60 hover:text-red-400 transition-colors mt-0.5 whitespace-nowrap"
        >
          Clear all
        </button>
      </div>

      {/* Country cards */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {Object.entries(grouped).map(([country, group], idx) => (
          <CountryCard
            key={country}
            country={country}
            countryCode={group.countryCode}
            region={group.region}
            items={group.items}
            onRemoveItem={onRemoveItem}
            stagger={Math.min(idx + 1, 8)}
          />
        ))}
      </div>

      {/* CTA */}
      <div className="p-3 border-t border-border/30">
        <button
          onClick={onOpenInquiry}
          className={`group w-full py-2.5 bg-brand-purple text-white text-sm font-medium rounded-lg transition-all hover:shadow-lg hover:shadow-brand-purple/30 flex items-center justify-center gap-1 ${
            isMilestone ? 'animate-lime-pulse' : ''
          }`}
          title={isMilestone ? '3+ countries — strong inquiry ready' : undefined}
        >
          Start Inquiry
          <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </button>
      </div>
    </div>
  );
}

/** Single country card — flag, name, method pills, left-edge region accent */
function CountryCard({ country, countryCode, region, items, onRemoveItem, stagger }) {
  const accent = REGION_ACCENTS[region] || REGION_ACCENTS['Global'];
  const flag = countryCode ? getFlagEmoji(countryCode) : '';
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  return (
    <div
      className={`region-accent glass-card rounded-lg pl-3 pr-2.5 py-2 animate-fade-in-up stagger-${stagger}`}
      style={{ '--region-color': accent }}
    >
      {/* Card header */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {flag && <span className="text-sm leading-none">{flag}</span>}
          <span className="text-sm font-medium text-accent-white truncate">{country}</span>
          <span className="text-[10px] text-text-muted ml-0.5 whitespace-nowrap">
            · {items.length} method{items.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="w-5 h-5 flex items-center justify-center text-text-muted/60 hover:text-accent-white hover:bg-white/5 rounded transition-colors"
            aria-label="Country actions"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
              <circle cx="10" cy="4" r="1.5" />
              <circle cx="10" cy="10" r="1.5" />
              <circle cx="10" cy="16" r="1.5" />
            </svg>
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 z-10 glass rounded-md py-1 min-w-[120px] animate-scale-in">
              <button
                onClick={() => {
                  for (const it of items) onRemoveItem(it.country, it.method);
                  setMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-[11px] text-text-muted hover:text-red-400 hover:bg-red-400/5 transition-colors"
              >
                Remove all
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Method pills */}
      <div className="flex flex-wrap gap-1">
        {items.map((item) => (
          <MethodPill
            key={`${item.country}-${item.method}`}
            item={item}
            onRemove={() => onRemoveItem(item.country, item.method)}
          />
        ))}
      </div>
    </div>
  );
}

/** Method pill with status dot + remove × */
function MethodPill({ item, onRemove }) {
  const [exiting, setExiting] = useState(false);
  const statusColor = item.status === 'Live' ? 'bg-status-live' : 'bg-status-ready';

  const handleRemove = (e) => {
    e.stopPropagation();
    setExiting(true);
    // allow scale-out animation before actual removal (150ms)
    setTimeout(onRemove, 140);
  };

  return (
    <span className={`pill text-[11px] ${exiting ? 'animate-pill-remove' : ''}`}>
      <span className={`w-1 h-1 rounded-full ${statusColor}`} title={item.status} />
      <span className="truncate max-w-[140px]">{item.method}</span>
      <button onClick={handleRemove} aria-label={`Remove ${item.method}`}>×</button>
    </span>
  );
}

/** Animated counter that bumps when value changes */
function AnimatedCount({ value }) {
  const [anim, setAnim] = useState(false);
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current !== value) {
      setAnim(true);
      const t = setTimeout(() => setAnim(false), 240);
      prev.current = value;
      return () => clearTimeout(t);
    }
  }, [value]);

  return (
    <span className={`text-accent-white font-medium ${anim ? 'animate-counter-bump' : ''}`}>
      {value}
    </span>
  );
}

/** Empty state — 3-step visual guide */
function EmptyState() {
  const steps = [
    { icon: '🌍', text: 'Click a country on the globe' },
    { icon: '📋', text: 'Or expand a region on the left' },
    { icon: '✨', text: 'Methods appear here' },
  ];

  return (
    <div className="h-full flex flex-col items-center justify-center p-6 text-center">
      <div className="w-10 h-10 rounded-full bg-brand-purple/15 flex items-center justify-center mb-4">
        <svg className="w-5 h-5 text-brand-purple-light/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
        </svg>
      </div>
      <p className="text-xs text-text-muted/70 mb-4 max-w-[180px]">
        Build your inquiry in 3 steps
      </p>
      <ol className="space-y-2.5 w-full max-w-[200px]">
        {steps.map((step, i) => (
          <li
            key={i}
            className={`flex items-start gap-2.5 text-left animate-fade-in-up stagger-${i + 1}`}
          >
            <span className="text-base leading-[1.1] flex-shrink-0 mt-px">{step.icon}</span>
            <span className="text-[11px] text-text-muted/80 leading-snug">{step.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

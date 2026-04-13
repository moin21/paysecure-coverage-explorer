export default function SelectionPanel({
  items,
  onRemoveItem,
  onOpenInquiry,
}) {
  if (items.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 rounded-full bg-brand-purple/10 flex items-center justify-center mb-3">
          <svg className="w-5 h-5 text-brand-purple-light/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </div>
        <p className="text-xs text-text-muted/60 max-w-[180px] leading-relaxed">
          Click <span className="text-brand-purple-light">+</span> on methods in the left panel or on the globe to build your inquiry
        </p>
      </div>
    );
  }

  // Group by country (display name)
  const grouped = {};
  for (const item of items) {
    const key = item.country;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  }

  const totalMethods = items.length;
  const totalCountries = Object.keys(grouped).length;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-border/30">
        <h3 className="text-xs font-semibold text-accent-white uppercase tracking-wider">
          Your Selection
        </h3>
        <p className="text-[11px] text-text-muted mt-0.5">
          {totalMethods} method{totalMethods !== 1 ? 's' : ''} across {totalCountries} region{totalCountries !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Items grouped by country */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {Object.entries(grouped).map(([country, countryItems]) => (
          <div key={country}>
            <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider mb-1.5">
              {country}
            </div>
            <div className="space-y-1">
              {countryItems.map((item) => (
                <button
                  key={`${item.country}-${item.method}`}
                  onClick={() => onRemoveItem(item.country, item.method)}
                  className="w-full glass-card rounded-lg px-3 py-2 flex items-center justify-between cursor-pointer hover:border-red-400/30 transition-all group"
                >
                  <span className="text-xs text-accent-white/80 truncate group-hover:text-red-300 transition-colors">
                    {item.method}
                  </span>
                  <span className="flex-shrink-0 text-text-muted/30 group-hover:text-red-400 transition-colors text-sm">
                    ×
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="p-3 border-t border-border/30">
        <button
          onClick={onOpenInquiry}
          className="w-full py-2.5 bg-brand-purple text-white text-sm font-medium rounded-lg hover:bg-brand-purple-light transition-all hover:shadow-lg hover:shadow-brand-purple/20"
        >
          Start Inquiry →
        </button>
      </div>
    </div>
  );
}

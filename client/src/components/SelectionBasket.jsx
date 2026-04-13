import { getFlagEmoji, getCountryName } from '../lib/constants';

export default function SelectionBasket({
  items,
  onRemoveItem,
  onOpenInquiry,
}) {
  if (items.length === 0) return null;

  // Group by country
  const grouped = {};
  for (const item of items) {
    if (!grouped[item.countryCode]) {
      grouped[item.countryCode] = {
        countryName: item.countryName,
        methods: [],
      };
    }
    grouped[item.countryCode].methods.push(item);
  }

  const countryCount = Object.keys(grouped).length;

  return (
    <div className="border-t border-border/50 p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wider">
          Your Selection
        </h4>
        <span className="text-[11px] text-text-muted">
          {items.length} method{items.length !== 1 ? 's' : ''} · {countryCount} countr{countryCount !== 1 ? 'ies' : 'y'}
        </span>
      </div>

      <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
        {Object.entries(grouped).map(([code, group]) => (
          <div key={code} className="glass-card rounded-lg p-2.5">
            <div className="text-xs font-medium text-accent-white mb-1.5 flex items-center gap-1.5">
              <span>{getFlagEmoji(code)}</span>
              {group.countryName}
            </div>
            <div className="flex flex-wrap gap-1">
              {group.methods.map((item) => (
                <span key={item.method} className="pill text-[10px]">
                  {item.method}
                  <button
                    onClick={() => onRemoveItem(item.countryCode, item.method)}
                    aria-label={`Remove ${item.method}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={onOpenInquiry}
        className="w-full py-2.5 bg-brand-purple text-white text-sm font-medium rounded-lg hover:bg-brand-purple-light transition-all hover:shadow-lg hover:shadow-brand-purple/20"
      >
        Start Inquiry →
      </button>
    </div>
  );
}

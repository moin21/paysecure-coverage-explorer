import { useEffect, useState } from 'react';
import { fetchCountryDetail } from '../lib/api';
import { getFlagEmoji } from '../lib/constants';

export default function CoveragePanel({
  countryCode,
  countryName,
  onClose,
  onAddMethod,
  onAddAll,
  basketItems,
}) {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!countryCode) return;
    setLoading(true);
    fetchCountryDetail(countryCode)
      .then((data) => setMethods(data.methods))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [countryCode]);

  if (!countryCode) return null;

  const flag = getFlagEmoji(countryCode);
  const isInBasket = (method) =>
    basketItems.some(
      (item) => item.countryCode === countryCode && item.method === method
    );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/50">
        <div>
          <h2 className="text-lg font-semibold text-accent-white flex items-center gap-2">
            <span className="text-xl">{flag}</span>
            {countryName || countryCode}
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            {loading
              ? 'Loading...'
              : `${methods.length} payment method${methods.length !== 1 ? 's' : ''} available`}
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-brand-purple/10 transition-colors text-text-muted hover:text-accent-white"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Methods */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 rounded-lg animate-pulse"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  animationDelay: `${i * 100}ms`,
                }}
              />
            ))}
          </div>
        ) : methods.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-3xl mb-3 opacity-40">🌐</div>
            <p className="text-text-muted text-sm">No coverage yet</p>
            <button
              onClick={() =>
                onAddMethod({
                  countryCode,
                  countryName: countryName || countryCode,
                  method: 'Coverage Request',
                  status: 'Requested',
                })
              }
              className="mt-3 px-4 py-2 bg-brand-purple text-white text-sm rounded-lg hover:bg-brand-purple-light transition-colors"
            >
              Request Coverage
            </button>
          </div>
        ) : (
          methods.map((m, i) => (
            <div
              key={m.method}
              className={`glass-card rounded-lg p-3 animate-fade-in-up stagger-${Math.min(i + 1, 8)}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-accent-white">
                    {m.method}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    {m.status === 'Live' ? (
                      <span className="flex items-center gap-1 text-[11px] text-status-live">
                        <span className="w-1.5 h-1.5 rounded-full bg-status-live animate-pulse-dot" />
                        Live
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] text-status-ready">
                        <span className="w-1.5 h-1.5 rounded-full bg-status-ready" />
                        Ready to go Live
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() =>
                    onAddMethod({
                      countryCode,
                      countryName: countryName || countryCode,
                      method: m.method,
                      status: m.status,
                    })
                  }
                  disabled={isInBasket(m.method)}
                  className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
                    isInBasket(m.method)
                      ? 'bg-brand-purple/15 text-brand-purple-light/60 cursor-default'
                      : 'bg-brand-purple/10 text-brand-purple-light hover:bg-brand-purple hover:text-white hover:shadow-lg hover:shadow-brand-purple/20'
                  }`}
                >
                  {isInBasket(m.method) ? '✓ Added' : '+ Add'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add All */}
      {methods.length > 0 && (
        <div className="p-4 border-t border-border/50">
          <button
            onClick={() =>
              onAddAll(
                methods.map((m) => ({
                  countryCode,
                  countryName: countryName || countryCode,
                  method: m.method,
                  status: m.status,
                }))
              )
            }
            className="w-full py-2 text-sm bg-brand-purple/10 text-brand-purple-light rounded-lg hover:bg-brand-purple hover:text-white transition-all"
          >
            Add All ({methods.length})
          </button>
        </div>
      )}
    </div>
  );
}

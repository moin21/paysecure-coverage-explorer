import CoveragePanel from './CoveragePanel';
import SelectionBasket from './SelectionBasket';

export default function RightPanel({
  selectedCountry,
  selectedCountryName,
  onCloseCountry,
  onAddMethod,
  onAddAll,
  basketItems,
  onRemoveBasketItem,
  onOpenInquiry,
}) {
  const hasCountry = !!selectedCountry;
  const hasBasket = basketItems.length > 0;

  return (
    <div className="h-full flex flex-col glass overflow-hidden">
      {hasCountry ? (
        <>
          {/* Country detail takes available space */}
          <div className="flex-1 overflow-hidden flex flex-col min-h-0">
            <CoveragePanel
              countryCode={selectedCountry}
              countryName={selectedCountryName}
              onClose={onCloseCountry}
              onAddMethod={onAddMethod}
              onAddAll={onAddAll}
              basketItems={basketItems}
            />
          </div>
          {/* Basket at bottom */}
          {hasBasket && (
            <SelectionBasket
              items={basketItems}
              onRemoveItem={onRemoveBasketItem}
              onOpenInquiry={onOpenInquiry}
            />
          )}
        </>
      ) : hasBasket ? (
        /* Basket only, no country selected */
        <div className="flex-1 flex flex-col">
          <div className="p-4 border-b border-border/50">
            <h3 className="text-sm font-semibold text-accent-white">
              Your Selection
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Continue exploring or start your inquiry
            </p>
          </div>
          <div className="flex-1 overflow-y-auto">
            <SelectionBasket
              items={basketItems}
              onRemoveItem={onRemoveBasketItem}
              onOpenInquiry={onOpenInquiry}
            />
          </div>
        </div>
      ) : (
        /* Empty state */
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-brand-purple/10 flex items-center justify-center mb-4">
            <svg
              className="w-6 h-6 text-brand-purple-light"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-sm font-semibold text-accent-white mb-1.5">
            Select a Country
          </h3>
          <p className="text-xs text-text-muted leading-relaxed max-w-[200px]">
            Click any highlighted country on the globe to see available payment methods
          </p>
          <div className="flex items-center gap-2 mt-4 text-[11px] text-text-muted/60">
            <span>or search by country</span>
            <span>←</span>
          </div>
        </div>
      )}
    </div>
  );
}

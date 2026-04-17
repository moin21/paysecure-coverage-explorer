import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Globe from './components/Globe';
import LeftPanel from './components/LeftPanel';
import SelectionPanel from './components/SelectionPanel';
import InquiryForm from './components/InquiryForm';
import Stats from './components/Stats';
import { fetchCountries, fetchGroupedCoverage } from './lib/api';
import { REGION_GROUPS } from './lib/constants';

export default function App() {
  const [coverageData, setCoverageData] = useState(null);
  const [hasGlobalCoverage, setHasGlobalCoverage] = useState(false);
  const [groupedData, setGroupedData] = useState([]);

  const [formOpen, setFormOpen] = useState(false);
  const [basketItems, setBasketItems] = useState([]);
  const [flyToTarget, setFlyToTarget] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(null);

  // Fetch data on mount
  useEffect(() => {
    fetchCountries()
      .then((data) => {
        setCoverageData(data.countries);
        setHasGlobalCoverage(data.hasGlobalCoverage);
      })
      .catch(console.error);

    fetchGroupedCoverage()
      .then(setGroupedData)
      .catch(console.error);
  }, []);

  // Add method to basket (from left panel or globe popup)
  // item: { region, country, countryCode, method, status }
  const handleAddMethod = useCallback((item) => {
    setBasketItems((prev) => {
      const exists = prev.some(
        (i) => i.country === item.country && i.method === item.method
      );
      if (exists) return prev;
      return [...prev, item];
    });
  }, []);

  // Remove from basket — keyed by country + method
  const handleRemoveItem = useCallback((country, method) => {
    setBasketItems((prev) =>
      prev.filter((i) => !(i.country === country && i.method === method))
    );
  }, []);

  // Fly globe to region
  const handleFlyToRegion = useCallback((region) => {
    setFlyToTarget({ type: 'region', value: region, ts: Date.now() });
  }, []);

  // Fly globe to country
  const handleFlyToCountry = useCallback((code) => {
    setFlyToTarget({ type: 'country', value: code, ts: Date.now() });
    setSelectedCountry(code);
  }, []);

  // Globe country click — fetch methods and add via popup
  const handleGlobeCountryClick = useCallback((code, name) => {
    setSelectedCountry(code);
  }, []);

  const totalCountries = coverageData?.length || 0;

  return (
    <div className="flex flex-col h-screen bg-bg-primary">
      <Header onInquiryClick={() => setFormOpen(true)} />

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Region tree with methods */}
        <aside className="w-64 flex-shrink-0 border-r border-border/30 hidden lg:flex flex-col glass">
          <LeftPanel
            groupedData={groupedData}
            onAddMethod={handleAddMethod}
            onRemoveMethod={handleRemoveItem}
            onFlyToRegion={handleFlyToRegion}
            onFlyToCountry={handleFlyToCountry}
            basketItems={basketItems}
          />
        </aside>

        {/* Center: Globe */}
        <main className="flex-1 relative min-w-0">
          <Globe
            coverageData={coverageData}
            hasGlobalCoverage={hasGlobalCoverage}
            onCountryClick={handleGlobeCountryClick}
            selectedCountry={selectedCountry}
            flyToTarget={flyToTarget}
            onAddMethod={handleAddMethod}
            basketItems={basketItems}
            groupedData={groupedData}
          />
        </main>

        {/* Right: Selections only */}
        <aside className="w-64 flex-shrink-0 border-l border-border/30 hidden lg:flex flex-col glass">
          <SelectionPanel
            items={basketItems}
            onRemoveItem={handleRemoveItem}
            onOpenInquiry={() => setFormOpen(true)}
            groupedData={groupedData}
          />
        </aside>
      </div>

      <Stats
        countries={totalCountries}
        methods={new Set(groupedData.flatMap((g) => g.methods.map((m) => m.method))).size}
        regions={groupedData.length}
      />

      <InquiryForm
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        basketItems={basketItems}
        onClearBasket={() => setBasketItems([])}
      />
    </div>
  );
}

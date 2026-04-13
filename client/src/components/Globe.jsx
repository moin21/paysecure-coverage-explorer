import { useEffect, useRef, useState, useCallback } from 'react';
import GlobeGL from 'globe.gl';
import {
  getCountryColor,
  getFlagEmoji,
  getCountryName,
  COUNTRY_CENTERS,
  REGION_CENTERS,
} from '../lib/constants';

const GEOJSON_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson';

const detailCache = new Map();
async function getCountryMethods(code) {
  if (detailCache.has(code)) return detailCache.get(code);
  const res = await fetch(`/api/coverage/${code}`);
  const data = await res.json();
  detailCache.set(code, data.methods);
  return data.methods;
}

export default function Globe({
  coverageData,
  hasGlobalCoverage,
  onCountryClick,
  selectedCountry,
  flyToTarget,
  onAddMethod,
  basketItems,
  groupedData,
}) {
  const wrapperRef = useRef(null);
  const globeContainerRef = useRef(null);
  const globeRef = useRef(null);
  const [geoData, setGeoData] = useState(null);
  const [popup, setPopup] = useState(null);

  const buildCoverageMap = useCallback(() => {
    const map = new Map();
    if (coverageData) {
      for (const c of coverageData) map.set(c.countryCode, c);
    }
    return map;
  }, [coverageData]);

  const findRegionForCountry = useCallback((code) => {
    if (!groupedData) return 'Global';
    for (const group of groupedData) {
      if (group.countries.includes(code)) return group.region;
    }
    return 'Global';
  }, [groupedData]);

  const isInBasket = useCallback((country, method) => {
    return basketItems?.some((i) => i.country === country && i.method === method);
  }, [basketItems]);

  useEffect(() => {
    fetch(GEOJSON_URL).then((r) => r.json()).then(setGeoData).catch(console.error);
  }, []);

  useEffect(() => {
    if (!globeContainerRef.current || !geoData) return;
    const map = buildCoverageMap();

    for (const [code] of map) {
      if (code !== '*') getCountryMethods(code);
    }

    const globe = GlobeGL()
      .globeImageUrl('//unpkg.com/three-globe/example/img/earth-dark.jpg')
      .backgroundColor('rgba(0,0,0,0)')
      .showAtmosphere(true)
      .atmosphereColor('#6B3FA0')
      .atmosphereAltitude(0.2)
      .polygonsData(geoData.features)
      .polygonAltitude((d) => {
        const code = d.properties?.ISO_A2 || d.properties?.ISO_A2_EH;
        return code === selectedCountry ? 0.025 : 0.006;
      })
      .polygonCapColor((d) => {
        const code = d.properties?.ISO_A2 || d.properties?.ISO_A2_EH;
        if (!code || code === '-99') return '#1A1A2E';
        const coverage = map.get(code);
        if (coverage) return getCountryColor(coverage.providerCount, hasGlobalCoverage);
        return hasGlobalCoverage ? '#3D2A5E' : '#1A1A2E';
      })
      .polygonSideColor(() => 'rgba(42, 42, 74, 0.4)')
      .polygonStrokeColor(() => 'rgba(42, 42, 74, 0.6)')
      // Hover: show all methods as non-interactive preview
      .polygonLabel((d) => {
        const code = d.properties?.ISO_A2 || d.properties?.ISO_A2_EH;
        if (!code || code === '-99') return '';
        const name = d.properties?.NAME || d.properties?.ADMIN || code;
        const coverage = map.get(code);
        const methodCount = coverage?.methodCount || 0;
        const flag = getFlagEmoji(code);
        const hasCoverage = methodCount > 0 || hasGlobalCoverage;

        const cached = detailCache.get(code);
        let methodsHtml = '';
        if (cached && cached.length > 0) {
          methodsHtml = `<div style="border-top:1px solid rgba(255,255,255,0.06);margin-top:6px;padding-top:6px;">` +
            cached.map((m) =>
              `<div style="padding:2px 0;font-size:11px;color:rgba(255,255,255,0.7);">
                <span style="color:#9B6FD0;margin-right:5px;">+</span>${m.method}
              </div>`
            ).join('') +
            `</div>`;
        }

        const subtitle = !hasCoverage
          ? 'No coverage yet'
          : cached
            ? `${cached.length} method${cached.length !== 1 ? 's' : ''}`
            : 'Loading...';

        return `
          <div style="background:rgba(12,12,30,0.95);backdrop-filter:blur(20px);padding:12px 16px;border-radius:12px;border:1px solid rgba(107,63,160,0.25);font-family:Inter,system-ui;color:#fff;font-size:13px;box-shadow:0 12px 40px rgba(0,0,0,0.6);min-width:200px;max-width:260px;pointer-events:none;">
            <div style="font-weight:600;">${flag} ${name}</div>
            <div style="color:${hasCoverage ? '#9B6FD0' : '#555'};font-size:11px;margin-top:2px;">${subtitle}</div>
            ${methodsHtml}
          </div>
        `;
      })
      // Click: show interactive popup — NO globe movement
      .onPolygonClick((d) => {
        const code = d.properties?.ISO_A2 || d.properties?.ISO_A2_EH;
        if (!code || code === '-99') return;
        const name = d.properties?.NAME || d.properties?.ADMIN || code;
        onCountryClick?.(code, name);

        getCountryMethods(code).then((methods) => {
          setPopup({ code, name, methods, region: findRegionForCountry(code) });
        });
      })
      .onPolygonHover((d) => {
        if (globeContainerRef.current) {
          globeContainerRef.current.style.cursor = d ? 'pointer' : 'grab';
        }
        if (d) {
          const code = d.properties?.ISO_A2 || d.properties?.ISO_A2_EH;
          if (code && code !== '-99') getCountryMethods(code);
        }
      })
      .polygonsTransitionDuration(500)
      .ringsData(
        selectedCountry && COUNTRY_CENTERS[selectedCountry]
          ? [{ lat: COUNTRY_CENTERS[selectedCountry].lat, lng: COUNTRY_CENTERS[selectedCountry].lng }]
          : []
      )
      .ringColor(() => (t) => `rgba(255, 255, 255, ${0.8 - t * 0.8})`)
      .ringMaxRadius(5)
      .ringPropagationSpeed(3)
      .ringRepeatPeriod(1000);

    globe(globeContainerRef.current);
    globeRef.current = globe;

    globe.controls().autoRotate = true;
    globe.controls().autoRotateSpeed = 0.4;
    globe.controls().enableZoom = true;
    globe.controls().minDistance = 180;
    globe.controls().maxDistance = 500;

    const stopRotate = () => { if (globeRef.current) globeRef.current.controls().autoRotate = false; };
    globeContainerRef.current.addEventListener('mousedown', stopRotate);
    globeContainerRef.current.addEventListener('touchstart', stopRotate);

    let idleTimer;
    const resetIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { if (globeRef.current) globeRef.current.controls().autoRotate = true; }, 15000);
    };
    globeContainerRef.current.addEventListener('mouseup', resetIdle);
    globeContainerRef.current.addEventListener('touchend', resetIdle);

    const resize = () => {
      if (globeRef.current && wrapperRef.current) {
        globeRef.current.width(wrapperRef.current.offsetWidth);
        globeRef.current.height(wrapperRef.current.offsetHeight);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    return () => {
      clearTimeout(idleTimer);
      window.removeEventListener('resize', resize);
      if (globeContainerRef.current) globeContainerRef.current.innerHTML = '';
    };
  }, [geoData, coverageData, hasGlobalCoverage, selectedCountry]);

  // Fly-to from left panel only
  useEffect(() => {
    if (!flyToTarget || !globeRef.current) return;
    if (flyToTarget.type === 'region' && REGION_CENTERS[flyToTarget.value]) {
      const c = REGION_CENTERS[flyToTarget.value];
      globeRef.current.pointOfView({ lat: c.lat, lng: c.lng, altitude: c.altitude }, 1000);
    } else if (flyToTarget.type === 'country' && COUNTRY_CENTERS[flyToTarget.value]) {
      const c = COUNTRY_CENTERS[flyToTarget.value];
      globeRef.current.pointOfView({ lat: c.lat, lng: c.lng, altitude: 1.8 }, 800);
    }
  }, [flyToTarget]);

  return (
    <div ref={wrapperRef} className="w-full h-full relative"
         style={{ background: 'radial-gradient(ellipse at center, #12122A 0%, #0A0A1A 70%)' }}>
      {/* Globe canvas container — globe.gl owns this div */}
      <div ref={globeContainerRef} className="w-full h-full" style={{ cursor: 'grab' }} />

      {/* Interactive popup — rendered OUTSIDE globe container, on top */}
      {popup && (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center"
          style={{ pointerEvents: 'auto' }}
          onClick={(e) => { if (e.target === e.currentTarget) setPopup(null); }}
        >
          <div
            className="glass rounded-xl p-5 w-80 max-h-[70vh] overflow-y-auto animate-scale-in shadow-2xl"
            style={{ pointerEvents: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-accent-white">
                  {getFlagEmoji(popup.code)} {popup.name}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  {popup.methods.length} method{popup.methods.length !== 1 ? 's' : ''} available
                </p>
              </div>
              <button
                onClick={() => setPopup(null)}
                className="text-text-muted hover:text-accent-white transition-colors p-1.5 hover:bg-white/5 rounded-lg"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {popup.methods.length === 0 ? (
              <p className="text-xs text-text-muted/60 text-center py-6">No coverage yet</p>
            ) : (
              <div className="space-y-0.5">
                {popup.methods.map((m) => {
                  const added = isInBasket(popup.name, m.method);
                  return (
                    <button
                      key={m.method}
                      onClick={() => {
                        if (!added && onAddMethod) {
                          onAddMethod({
                            region: popup.region,
                            country: popup.name,
                            countryCode: popup.code,
                            method: m.method,
                            status: m.status,
                          });
                        }
                      }}
                      className={`w-full flex items-center justify-between py-2.5 px-3 rounded-lg transition-colors ${
                        added ? 'bg-brand-purple/10' : 'hover:bg-brand-purple/5 cursor-pointer'
                      }`}
                    >
                      <span className={`text-sm ${added ? 'text-brand-purple-light' : 'text-accent-white/85'}`}>
                        {m.method}
                      </span>
                      <span className={`text-sm ${added ? 'text-brand-purple-light' : 'text-brand-purple-light/50'}`}>
                        {added ? '✓' : '+'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

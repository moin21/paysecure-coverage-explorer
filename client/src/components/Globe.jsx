import { useEffect, useRef, useState, useCallback } from 'react';
import GlobeGL from 'globe.gl';
import * as THREE from 'three';
import {
  getFlagEmoji,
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

function generateGlobeDots(count = 18000) {
  const dots = [];
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  for (let i = 0; i < count; i++) {
    const theta = Math.acos(1 - (2 * (i + 0.5)) / count);
    const phi = (2 * Math.PI * i) / goldenRatio;
    const lat = (theta * 180) / Math.PI - 90;
    const lng = ((phi * 180) / Math.PI) % 360 - 180;
    dots.push({ lat, lng });
  }
  return dots;
}

function pointInRing(lat, lng, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function pointInFeature(lat, lng, f) {
  const g = f.geometry;
  if (!g) return false;
  if (g.type === 'Polygon') return pointInRing(lat, lng, g.coordinates[0]);
  if (g.type === 'MultiPolygon') return g.coordinates.some((p) => pointInRing(lat, lng, p[0]));
  return false;
}
function mapDotsToCountries(dots, features) {
  const result = new Map();
  for (let i = 0; i < dots.length; i++) {
    const { lat, lng } = dots[i];
    for (const f of features) {
      const c = f.properties?.ISO_A2 || f.properties?.ISO_A2_EH;
      if (!c || c === '-99') continue;
      if (pointInFeature(lat, lng, f)) { result.set(i, c); break; }
    }
  }
  return result;
}

// Build points array from dot data + coverage (static — no hover rebuilds)
function buildPointsData(dots, countryMap, covMap, hasGlobal) {
  return dots.map((dot, i) => {
    const code = countryMap.get(i);
    const coverage = code ? covMap.get(code) : null;
    const isLand = !!code;

    let color, size, altitude;

    if (!isLand) {
      color = '#161630'; size = 0.15; altitude = 0;
    } else if (coverage) {
      const t = coverage.providerCount;
      if (t >= 6) { color = '#BF95F0'; size = 0.5; }
      else if (t >= 3) { color = '#9B6FD0'; size = 0.45; }
      else if (t >= 1) { color = '#7B5DBB'; size = 0.4; }
      else { color = hasGlobal ? '#4a3575' : '#2a2a50'; size = 0.3; }
      altitude = 0.004;
    } else if (hasGlobal && isLand) {
      color = '#4a3575'; size = 0.3; altitude = 0.002;
    } else {
      color = '#2a2a50'; size = 0.25; altitude = 0;
    }

    return { lat: dot.lat, lng: dot.lng, color, size, altitude };
  });
}

export default function Globe({
  coverageData, hasGlobalCoverage, onCountryClick, selectedCountry,
  flyToTarget, onAddMethod, basketItems, groupedData,
}) {
  const wrapperRef = useRef(null);
  const globeContainerRef = useRef(null);
  const globeRef = useRef(null);
  const hoveredCodeRef = useRef(null);
  const [geoData, setGeoData] = useState(null);
  const [popup, setPopup] = useState(null);
  const [dotPoints, setDotPoints] = useState(null);

  const findRegion = useCallback((code) => {
    if (!groupedData) return 'Global';
    for (const g of groupedData) if (g.countries.includes(code)) return g.region;
    return 'Global';
  }, [groupedData]);

  const isInBasket = useCallback((country, method) =>
    basketItems?.some((i) => i.country === country && i.method === method), [basketItems]);

  useEffect(() => {
    fetch(GEOJSON_URL).then(r => r.json()).then(setGeoData).catch(console.error);
  }, []);

  useEffect(() => {
    if (!geoData) return;
    const dots = generateGlobeDots(18000);
    const countryMap = mapDotsToCountries(dots, geoData.features);
    setDotPoints({ dots, countryMap });
  }, [geoData]);

  // ── Initialize globe ONCE ──
  useEffect(() => {
    if (!globeContainerRef.current || !geoData || !dotPoints || !coverageData) return;

    const covMap = new Map();
    for (const c of coverageData) covMap.set(c.countryCode, c);
    for (const [code] of covMap) { if (code !== '*') getCountryMethods(code); }

    // Build points once — never rebuild on hover
    const points = buildPointsData(dotPoints.dots, dotPoints.countryMap, covMap, hasGlobalCoverage);

    const globe = GlobeGL()
      .backgroundColor('rgba(0,0,0,0)')
      .showGlobe(true)
      .showAtmosphere(true)
      .atmosphereColor('#6B3FA0')
      .atmosphereAltitude(0.25)
      .pointsData(points)
      .pointLat('lat').pointLng('lng').pointColor('color')
      .pointAltitude('altitude').pointRadius('size')
      .pointsMerge(true)
      // Polygon layer — transparent by default, glows on hover
      .polygonsData(geoData.features)
      .polygonAltitude(0.006)
      .polygonCapColor((d) => {
        const code = d.properties?.ISO_A2 || d.properties?.ISO_A2_EH;
        if (code === hoveredCodeRef.current) return 'rgba(107, 63, 160, 0.3)';
        return 'rgba(0,0,0,0)';
      })
      .polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor(() => 'rgba(0,0,0,0)')
      .polygonsTransitionDuration(200)
      .polygonLabel((d) => {
        // Hover tooltip: SIMPLE only — name + count + hint to click.
        // (The full method list + interactive + buttons appear in the click popup below.)
        const code = d.properties?.ISO_A2 || d.properties?.ISO_A2_EH;
        if (!code || code === '-99') return '';
        const name = d.properties?.NAME || d.properties?.ADMIN || code;
        const cov = covMap.get(code);
        const mc = cov?.methodCount || 0;
        const flag = getFlagEmoji(code);
        const has = mc > 0 || hasGlobalCoverage;
        const cached = detailCache.get(code);
        const count = cached ? cached.length : mc;
        const sub = !has
          ? 'No coverage yet'
          : count
            ? `${count} method${count !== 1 ? 's' : ''} available · click to add`
            : 'Click to view';
        return `<div style="background:rgba(12,12,30,0.95);backdrop-filter:blur(16px);padding:8px 12px;border-radius:10px;border:1px solid rgba(82,35,188,0.25);font-family:'DM Sans',system-ui;color:#fff;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,0.5);pointer-events:none;">
          <div style="font-weight:600;line-height:1.2;">${flag} ${name}</div>
          <div style="color:${has ? '#DACAFF' : '#666'};font-size:10.5px;margin-top:3px;">${sub}</div></div>`;
      })
      .onPolygonHover((d) => {
        if (globeContainerRef.current) globeContainerRef.current.style.cursor = d ? 'pointer' : 'grab';
        const code = d ? (d.properties?.ISO_A2 || d.properties?.ISO_A2_EH) : null;
        if (code && code !== '-99') getCountryMethods(code);
        // Update hover glow — just change the ref, trigger polygon color re-eval
        const newCode = (code && code !== '-99') ? code : null;
        if (newCode !== hoveredCodeRef.current) {
          hoveredCodeRef.current = newCode;
          globe.polygonCapColor(globe.polygonCapColor());
        }
      })
      .onPolygonClick((d, ev) => {
        const code = d.properties?.ISO_A2 || d.properties?.ISO_A2_EH;
        if (!code || code === '-99') return;
        const name = d.properties?.NAME || d.properties?.ADMIN || code;
        onCountryClick?.(code, name);

        // Fly globe to clicked country
        const center = COUNTRY_CENTERS[code];
        if (center && globeRef.current) {
          globeRef.current.pointOfView({ lat: center.lat, lng: center.lng, altitude: 2.0 }, 600);
        }

        // Get click position relative to wrapper
        let clickX = 0, clickY = 0;
        if (ev && wrapperRef.current) {
          const rect = wrapperRef.current.getBoundingClientRect();
          clickX = (ev.clientX || ev.pageX) - rect.left;
          clickY = (ev.clientY || ev.pageY) - rect.top;
        }

        getCountryMethods(code).then(methods => {
          setPopup({ code, name, methods, region: findRegion(code), x: clickX, y: clickY });
        });
      })
      .ringsData(selectedCountry && COUNTRY_CENTERS[selectedCountry]
        ? [{ lat: COUNTRY_CENTERS[selectedCountry].lat, lng: COUNTRY_CENTERS[selectedCountry].lng }] : [])
      .ringColor(() => t => `rgba(255,255,255,${0.8 - t * 0.8})`)
      .ringMaxRadius(5).ringPropagationSpeed(3).ringRepeatPeriod(1000);

    globe(globeContainerRef.current);
    globeRef.current = globe;

    // Dark solid sphere behind the dots
    const mat = globe.globeMaterial();
    mat.color = new THREE.Color('#05050f');
    mat.emissive = new THREE.Color('#05050f');
    mat.emissiveIntensity = 0.1;
    mat.shininess = 0;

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
  }, [geoData, dotPoints, coverageData, hasGlobalCoverage]);

  // Update rings when selectedCountry changes — no globe rebuild
  useEffect(() => {
    if (!globeRef.current) return;
    globeRef.current.ringsData(
      selectedCountry && COUNTRY_CENTERS[selectedCountry]
        ? [{ lat: COUNTRY_CENTERS[selectedCountry].lat, lng: COUNTRY_CENTERS[selectedCountry].lng }]
        : []
    );
  }, [selectedCountry]);

  // Fly-to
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

  const dismissPopup = useCallback(() => {
    setPopup(null);
  }, []);

  // Dismiss popup on any pointer activity outside the popup (globe click, drag, left panel, etc.)
  const popupElRef = useRef(null);
  useEffect(() => {
    if (!popup) return;
    const handler = (e) => {
      if (popupElRef.current && popupElRef.current.contains(e.target)) return;
      setPopup(null);
    };
    // Use `pointerdown` so drags also dismiss (fires before mousemove).
    // Delay 1 tick so the click that opened the popup doesn't immediately close it.
    const t = setTimeout(() => {
      document.addEventListener('pointerdown', handler, true);
    }, 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener('pointerdown', handler, true);
    };
  }, [popup]);

  return (
    <div ref={wrapperRef} className="w-full h-full relative"
         style={{ background: 'radial-gradient(ellipse at center, #0f0f24 0%, #0A0A1A 70%)' }}>
      <div ref={globeContainerRef} className="w-full h-full" style={{ cursor: 'grab' }} />

      {popup && (
          <div ref={popupElRef}
               className="absolute z-20 glass rounded-xl p-4 w-64 max-h-[60vh] overflow-y-auto animate-scale-in shadow-2xl"
               style={{
                 pointerEvents: 'auto',
                 left: `${Math.min(popup.x || 0, (wrapperRef.current?.offsetWidth || 500) - 270)}px`,
                 top: `${Math.min(Math.max(popup.y - 20, 8), (wrapperRef.current?.offsetHeight || 500) - 300)}px`,
               }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-accent-white">
                  {getFlagEmoji(popup.code)} {popup.name}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  {popup.methods.length} method{popup.methods.length !== 1 ? 's' : ''} available
                </p>
              </div>
              <button onClick={dismissPopup}
                className="text-text-muted hover:text-accent-white transition-colors p-1.5 hover:bg-white/5 rounded-lg">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {popup.methods.length === 0 ? (
              <p className="text-xs text-text-muted/60 text-center py-6">No coverage yet</p>
            ) : (
              <div className="space-y-0.5">
                {popup.methods.map(m => {
                  const added = isInBasket(popup.name, m.method);
                  return (
                    <button key={m.method}
                      onClick={() => { if (!added && onAddMethod) onAddMethod({ region: popup.region, country: popup.name, countryCode: popup.code, method: m.method, status: m.status }); }}
                      className={`w-full flex items-center justify-between py-2.5 px-3 rounded-lg transition-colors ${added ? 'bg-brand-purple/10' : 'hover:bg-brand-purple/5 cursor-pointer'}`}>
                      <span className={`text-sm ${added ? 'text-brand-purple-light' : 'text-accent-white/85'}`}>{m.method}</span>
                      <span className={`text-sm ${added ? 'text-brand-purple-light' : 'text-brand-purple-light/50'}`}>{added ? '✓' : '+'}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
      )}
    </div>
  );
}

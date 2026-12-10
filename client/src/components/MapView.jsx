import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
const pin = L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
export default function MapView({ loc, onPick, h = 180 }) {
  const el = useRef(), map = useRef(), mk = useRef();
  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, attributionControl: false }).setView(loc ? [loc.lat, loc.lng] : [14.676, 121.0437], loc ? 15 : 12);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19 }).addTo(m);
    if (onPick) m.on('click', e => onPick({ lat: e.latlng.lat, lng: e.latlng.lng, name: 'Dropped pin' }));
    map.current = m; return () => { m.remove(); mk.current = null; };
  }, []);
  useEffect(() => {
    if (!loc) return;
    if (mk.current) mk.current.setLatLng([loc.lat, loc.lng]); else mk.current = L.marker([loc.lat, loc.lng], { icon: pin }).addTo(map.current);
    map.current.setView([loc.lat, loc.lng], 15);
  }, [loc]);
  return <div className="relative overflow-hidden rounded-[50%/12%] border border-cyan shadow-[inset_0_0_20px_#00f0ff55]" style={{ height: h }}>
    <div ref={el} className="h-full" /><span className="absolute left-3 top-1.5 z-[500] text-xs tracking-[.2em] text-cyan">RADAR</span></div>;
}

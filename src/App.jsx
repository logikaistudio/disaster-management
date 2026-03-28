import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './index.css';

// =========================================================
// DATA
// =========================================================
const waterGates = [
  { id: 1, name: 'Katulampa', lat: -6.634, lng: 106.834, level: 'Siaga 2', val: '120cm', type: 'amber' },
  { id: 2, name: 'Pos Depok', lat: -6.396, lng: 106.828, level: 'Siaga 3', val: '180cm', type: 'amber' },
  { id: 3, name: 'PA Manggarai', lat: -6.207, lng: 106.848, level: 'Siaga 1', val: '950cm', type: 'red' },
  { id: 4, name: 'PA Karet', lat: -6.201, lng: 106.815, level: 'Siaga 4', val: '420cm', type: 'blue' },
  { id: 5, name: 'Pompa Pluit', lat: -6.115, lng: 106.804, level: 'Siaga 4', val: '150cm', type: 'blue' },
];

const forecastData = [
  { day: 'H-2', date: '26 Mar', temp: 31, rain: 5,  wind: 12 },
  { day: 'H-1', date: '27 Mar', temp: 32, rain: 15, wind: 14 },
  { day: 'Hari Ini', date: '28 Mar', temp: 29, rain: 45, wind: 22, active: true },
  { day: 'H+1', date: '29 Mar', temp: 28, rain: 60, wind: 25 },
  { day: 'H+2', date: '30 Mar', temp: 29, rain: 30, wind: 20 },
  { day: 'H+3', date: '31 Mar', temp: 30, rain: 10, wind: 15 },
  { day: 'H+4', date: '1 Apr',  temp: 31, rain: 5,  wind: 12 },
  { day: 'H+5', date: '2 Apr',  temp: 32, rain: 0,  wind: 10 },
  { day: 'H+6', date: '3 Apr',  temp: 32, rain: 0,  wind: 10 },
  { day: 'H+7', date: '4 Apr',  temp: 31, rain: 20, wind: 18 },
];

const distributionData = [
  { item: 'Perahu Karet',     icon: '🚤', total: 40, deployed: 28, unit: 'unit', location: 'Bidara Cina', kondisi: 'Baik', date: '28 Mar 2026', pic: 'Regu Alpha' },
  { item: 'Pompa Air Mobile', icon: '💧', total: 60, deployed: 42, unit: 'unit', location: 'Pluit', kondisi: 'Baik', date: '28 Mar 2026', pic: 'Regu Bravo' },
  { item: 'Tenda Darurat',    icon: '⛺', total: 120, deployed: 85, unit: 'unit', location: 'Manggarai', kondisi: 'Perlu Servis', date: '27 Mar 2026', pic: 'Dinsos DKI' },
  { item: 'Karung Pasir',     icon: '🛁', total: 5000, deployed: 3200, unit: 'sak', location: 'Tanah Abang', kondisi: 'Siap Pakai', date: '27 Mar 2026', pic: 'SDA Pemprov' },
  { item: 'Logistik Pangan',  icon: '🍱', total: 2000, deployed: 1240, unit: 'pack', location: 'Kampung Melayu', kondisi: 'Aman', date: '28 Mar 2026', pic: 'BPBD Logistik' },
  { item: 'Kit Medis',        icon: '🏥', total: 80, deployed: 55, unit: 'kit', location: 'Posko Utama', kondisi: 'Lengkap', date: '28 Mar 2026', pic: 'Dinkes' },
];

// =========================================================
// Custom Leaflet Marker Icon
// =========================================================
const createCustomIcon = (type, label) => L.divIcon({
  className: 'custom-icon-wrapper',
  html: `<div class="map-marker ${type}"><div class="map-marker-label">${label}</div></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

// =========================================================
// Force Leaflet to recalculate size after mount (fixes grey tiles)
// =========================================================
function InvalidateSize() {
  const map = useMap();
  useEffect(() => {
    setTimeout(() => map.invalidateSize(), 100);
  }, [map]);
  return null;
}

// =========================================================
// Unified Drawing Tool — handles both 'marker' and 'polygon'
// =========================================================
function DrawingTool({ drawMode, onMarkerCreated, onPolygonCreated }) {
  const map = useMap();
  const pointsRef = useRef([]);
  const tempMarkersRef = useRef([]);
  const tempPolyRef = useRef(null);

  // Store callbacks in refs so the effect doesn't re-run on every render
  const onMarkerRef = useRef(onMarkerCreated);
  const onPolygonRef = useRef(onPolygonCreated);
  useEffect(() => { onMarkerRef.current = onMarkerCreated; }, [onMarkerCreated]);
  useEffect(() => { onPolygonRef.current = onPolygonCreated; }, [onPolygonCreated]);

  // Store drawMode in a ref so handlers always read the latest value
  const drawModeRef = useRef(drawMode);
  useEffect(() => { drawModeRef.current = drawMode; }, [drawMode]);

  // Cursor style
  useEffect(() => {
    map.getContainer().style.cursor = drawMode ? 'crosshair' : '';
    return () => { map.getContainer().style.cursor = ''; };
  }, [drawMode, map]);

  // Cleanup helper
  const cleanupVisuals = () => {
    tempMarkersRef.current.forEach(m => { try { map.removeLayer(m); } catch(_){} });
    tempMarkersRef.current = [];
    if (tempPolyRef.current) { try { map.removeLayer(tempPolyRef.current); } catch(_){} tempPolyRef.current = null; }
    pointsRef.current = [];
  };

  // Main drawing effect — only re-runs when drawMode or map changes
  useEffect(() => {
    if (!drawMode) { cleanupVisuals(); return; }

    // Reset points when entering a new draw mode
    cleanupVisuals();

    const handleClick = (e) => {
      const mode = drawModeRef.current;
      if (!mode) return;

      const latlng = e.latlng;

      if (mode === 'marker') {
        onMarkerRef.current(latlng);
        return;
      }

      // Polygon mode — accumulate vertices
      pointsRef.current.push(latlng);
      const vertex = L.circleMarker(latlng, {
        radius: 5, color: '#f43f5e', fillColor: '#f43f5e', fillOpacity: 1, weight: 2
      }).addTo(map);
      tempMarkersRef.current.push(vertex);

      if (tempPolyRef.current) map.removeLayer(tempPolyRef.current);
      if (pointsRef.current.length >= 2) {
        tempPolyRef.current = L.polygon(pointsRef.current, {
          color: '#f43f5e', fillOpacity: 0.15, dashArray: '6'
        }).addTo(map);
      }
    };

    const handleDblClick = (e) => {
      L.DomEvent.stopPropagation(e);
      if (drawModeRef.current !== 'polygon') return;
      if (pointsRef.current.length >= 3) {
        const area = computeArea(pointsRef.current);
        onPolygonRef.current([...pointsRef.current], area);
      }
      cleanupVisuals();
    };

    map.on('click', handleClick);
    map.on('dblclick', handleDblClick);

    return () => {
      map.off('click', handleClick);
      map.off('dblclick', handleDblClick);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawMode, map]);

  return null;
}

// =========================================================
// Editable Polygon — each vertex is a draggable marker
// =========================================================
function EditablePolygon({ index, polygon, onUpdate }) {
  const map = useMap();
  const polyRef = useRef(null);
  const vertexMarkersRef = useRef([]);
  const latlngsRef = useRef(polygon.latlngs.map(ll => ({ lat: ll.lat, lng: ll.lng })));

  const rebuildPoly = () => {
    if (polyRef.current) { try { map.removeLayer(polyRef.current); } catch(_){} }
    polyRef.current = L.polygon(
      latlngsRef.current.map(ll => [ll.lat, ll.lng]),
      { color: '#f43f5e', fillOpacity: 0.2, weight: 2 }
    ).addTo(map);
    polyRef.current.bindPopup(`${polygon.jenis} — ${polygon.area}`);
  };

  const rebuildVertices = () => {
    vertexMarkersRef.current.forEach(m => { try { map.removeLayer(m); } catch(_){} });
    vertexMarkersRef.current = [];

    latlngsRef.current.forEach((ll, vi) => {
      const dragMarker = L.marker([ll.lat, ll.lng], {
        draggable: true,
        icon: L.divIcon({
          className: 'vertex-handle',
          html: '<div class="vertex-dot"></div>',
          iconSize: [14, 14],
          iconAnchor: [7, 7]
        })
      }).addTo(map);

      dragMarker.on('drag', (e) => {
        const newPos = e.target.getLatLng();
        latlngsRef.current[vi] = { lat: newPos.lat, lng: newPos.lng };
        rebuildPoly();
      });

      dragMarker.on('dragend', () => {
        const newArea = computeArea(latlngsRef.current);
        const areaText = newArea < 1000 ? `${newArea.toFixed(0)} m²` : `${(newArea / 10000).toFixed(2)} ha (${newArea.toFixed(0)} m²)`;
        onUpdate(index, [...latlngsRef.current], areaText);
      });

      vertexMarkersRef.current.push(dragMarker);
    });
  };

  useEffect(() => {
    rebuildPoly();
    rebuildVertices();
    return () => {
      if (polyRef.current) { try { map.removeLayer(polyRef.current); } catch(_){} }
      vertexMarkersRef.current.forEach(m => { try { map.removeLayer(m); } catch(_){} });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

// Geo area computation using Shoelace formula projected coordinates
function computeArea(latlngs) {
  const R = 6371000;
  const toRad = d => d * Math.PI / 180;
  let area = 0;
  const n = latlngs.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const xi = toRad(latlngs[i].lng) * Math.cos(toRad(latlngs[i].lat));
    const yi = toRad(latlngs[i].lat);
    const xj = toRad(latlngs[j].lng) * Math.cos(toRad(latlngs[j].lat));
    const yj = toRad(latlngs[j].lat);
    area += xi * yj - xj * yi;
  }
  return Math.abs(area / 2) * R * R;
}

// =========================================================
// Incident Form Modal 
// =========================================================
function IncidentModal({ shape, area, latlng, onSave, onClose }) {
  const [form, setForm] = useState({ jenis: 'Banjir', tinggi: '', terdampak: '', keterangan: '' });
  
  let areaText = '';
  if (shape === 'polygon' && area) {
    areaText = area < 1000 ? `${area.toFixed(0)} m²` : `${(area / 10000).toFixed(2)} ha (${area.toFixed(0)} m²)`;
  } else if (shape === 'marker' && latlng) {
    areaText = `Titik Koordinat: ${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`;
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>📍 Tambah Data Kejadian Manual</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="modal-area-badge">
            {shape === 'polygon' ? '📐 Luas area terpilih: ' : '📌 Posisi Terpilih: '}
            <strong>{areaText}</strong>
          </div>
          <div className="modal-field">
            <label>Jenis Bencana</label>
            <select value={form.jenis} onChange={e => setForm({...form, jenis: e.target.value})}>
              <option>Banjir</option>
              <option>Tanah Longsor</option>
              <option>Angin Kencang</option>
              <option>Pohon Tumbang</option>
              <option>Kebakaran</option>
            </select>
          </div>
          <div className="modal-field">
            <label>Ketinggian Air (cm)</label>
            <input type="number" placeholder="Contoh: 50" value={form.tinggi} onChange={e => setForm({...form, tinggi: e.target.value})} />
          </div>
          <div className="modal-field">
            <label>Jumlah Warga Terdampak</label>
            <input type="number" placeholder="Contoh: 120" value={form.terdampak} onChange={e => setForm({...form, terdampak: e.target.value})} />
          </div>
          <div className="modal-field">
            <label>Keterangan Tambahan</label>
            <textarea rows="3" placeholder="Deskripsi kondisi lapangan..." value={form.keterangan} onChange={e => setForm({...form, keterangan: e.target.value})} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Batal</button>
          <button className="btn-save" onClick={() => onSave({ ...form, areaText })}>Simpan Kejadian</button>
        </div>
      </div>
    </div>
  );
}

// =========================================================
// MAIN APP
// =========================================================
export default function App() {
  const [time, setTime] = useState(new Date());
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [drawMode, setDrawMode] = useState(null); // 'polygon' | 'marker' | null
  const [pendingShape, setPendingShape] = useState(null); // { type, latlngs, latlng, area }
  const [savedPolygons, setSavedPolygons] = useState([]);
  const [savedMarkers, setSavedMarkers] = useState([]);
  const [incidents, setIncidents] = useState([
    { jenis: 'Banjir', tinggi: '80', terdampak: '320', keterangan: 'Genangan parah di Bidara Cina', areaText: '12.400 m²', time: '09:42' },
    { jenis: 'Banjir', tinggi: '45', terdampak: '120', keterangan: 'Jalan Matraman putus', areaText: '5.200 m²', time: '08:15' },
  ]);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const timeString = time.toLocaleTimeString('id-ID', { hour12: false });
  const dateString = time.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });

  const handlePolygonCreated = (latlngs, area) => {
    setPendingShape({ type: 'polygon', latlngs, area });
    setDrawMode(null);
  };

  const handleMarkerCreated = (latlng) => {
    setPendingShape({ type: 'marker', latlng });
    setDrawMode(null);
  }

  const handleSaveIncident = (data) => {
    if (pendingShape.type === 'polygon') {
      setSavedPolygons(prev => [...prev, { latlngs: pendingShape.latlngs, area: data.areaText, jenis: data.jenis }]);
    } else {
      setSavedMarkers(prev => [...prev, { latlng: pendingShape.latlng, jenis: data.jenis }]);
    }
    setIncidents(prev => [{ ...data, time: timeString }, ...prev]);
    setPendingShape(null);
  };

  const maxRain = Math.max(...forecastData.map(d => d.rain), 1);
  const maxWind = Math.max(...forecastData.map(d => d.wind), 1);

  return (
    <div className="app-root">
      {/* Sidebar */}
      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <img src="/kodaeral3_logo.png" alt="Kodaeral III" className="brand-logo" />
          <span>PUSDALOPS<br/>KODAERAL III</span>
        </div>
        <ul className="nav-menu">
          {[
            { icon: '▣', label: 'Dashboard Utama', active: true },
            { icon: '◉', label: 'Peta Tematik' },
            { icon: '📈', label: 'Statistik Bencana' },
            { icon: '📡', label: 'Status Sensor' },
            { icon: '📄', label: 'Log Laporan' },
          ].map((n, i) => (
            <li key={i} className={`nav-item ${n.active ? 'active' : ''}`}>
              <span className="nav-icon">{n.icon}</span>
              <span className="nav-text">{n.label}</span>
            </li>
          ))}
        </ul>
        <div className="user-profile">
          <div className="avatar"></div>
          <div className="user-info">
            <h4>Kodaeral 3 Jakarta</h4>
            <p>Command Center</p>
          </div>
        </div>
      </aside>

      {/* Backdrop overlay for sidebar on mobile */}
      {isSidebarOpen && <div className="sidebar-backdrop" onClick={() => setIsSidebarOpen(false)} />}

      {/* Main content */}
      <div className="main-content">

        {/* ========= ROW 1: Header bar ========= */}
        <header className="top-bar">
          <div className="top-bar-left">
            <button className="toggle-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div className="brand-title">
              <div className="brand-badge">PUSDALOPS KODAERAL 3</div>
              <h1>Disaster Management Dashboard</h1>
            </div>
          </div>
          <div className="top-bar-right">
            <img src="/kodaeral3_logo.png" alt="Logo Kodaeral III" className="header-logo" />
            <div className="live-clock">
              <div className="clock-time">{timeString}</div>
              <div className="clock-date">{dateString}</div>
            </div>
          </div>
        </header>

        {/* ========= ROW 2: Forecast Cuaca ========= */}
        <section className="forecast-section">
          <div className="section-label">⛅ Forecast Cuaca <span className="label-sub">Sumber BMKG · 10 Hari (H-2 s/d H+7)</span>
            <div className="forecast-legend">
              <span><i style={{background:'var(--accent-blue)'}}></i> Hujan mm</span>
              <span><i style={{background:'var(--accent-amber)'}}></i> Suhu °C</span>
              <span><i style={{background:'var(--accent-green)'}}></i> Angin km/h</span>
            </div>
          </div>
          <div className="forecast-scroll">
            {forecastData.map((d, i) => (
              <div key={i} className={`fc-card ${d.active ? 'fc-active' : ''}`}>
                <div className="fc-head">
                  <span className="fc-day-label">{d.day}</span>
                  <span className="fc-date-label">{d.date}</span>
                </div>
                <div className="fc-values">
                  <div className="fc-val rain">🌧 {d.rain}<small>mm</small></div>
                  <div className="fc-val temp">🌡 {d.temp}<small>°C</small></div>
                  <div className="fc-val wind">💨 {d.wind}<small>km/h</small></div>
                </div>
                <div className="fc-mini-chart">
                  <div className="fc-mini-bar" style={{height: `${(d.rain/maxRain)*100}%`, background:'var(--accent-blue)'}} title={`Hujan: ${d.rain}mm`}></div>
                  <div className="fc-mini-bar" style={{height: `${((d.temp-20)/20)*100}%`, background:'var(--accent-amber)'}} title={`Suhu: ${d.temp}°C`}></div>
                  <div className="fc-mini-bar" style={{height: `${(d.wind/maxWind)*100}%`, background:'var(--accent-green)'}} title={`Angin: ${d.wind}km/h`}></div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ========= ROW 3: 3-Column Main Body ========= */}
        <div className="body-grid">

          {/* COL 1: Debit Air + Sensor IoT */}
          <aside className="col-left">
            <div className="panel-title">💧 Debit Air & Sensor</div>

            {/* Summary KPIs */}
            <div className="kpi-grid">
              <div className="kpi-card red">
                <div className="kpi-label">Siaga 1</div>
                <div className="kpi-value">1</div>
                <div className="kpi-sub">Lokasi kritis</div>
              </div>
              <div className="kpi-card amber">
                <div className="kpi-label">Siaga 2-3</div>
                <div className="kpi-value">2</div>
                <div className="kpi-sub">Perlukan pantau</div>
              </div>
              <div className="kpi-card blue">
                <div className="kpi-label">Sensor Online</div>
                <div className="kpi-value">142</div>
                <div className="kpi-sub">98% aktif</div>
              </div>
              <div className="kpi-card green">
                <div className="kpi-label">Posko Aktif</div>
                <div className="kpi-value">12</div>
                <div className="kpi-sub">1.240 pengungsi</div>
              </div>
            </div>

            {/* Water Gates List */}
            <div className="panel-title" style={{marginTop:'1rem'}}>🌊 Status Pintu Air</div>
            <div className="water-list">
              {waterGates.map(g => (
                <div key={g.id} className={`water-item level-${g.type}`}>
                  <div className="water-dot"></div>
                  <div className="water-info">
                    <div className="water-name">{g.name}</div>
                    <div className="water-val">{g.val}</div>
                  </div>
                  <div className={`water-badge ${g.type}`}>{g.level}</div>
                </div>
              ))}
            </div>

            {/* Draw Tools */}
            <div style={{display:'flex', gap:'0.5rem', marginTop: 'auto', flexDirection: 'column'}}>
              <button
                className={`draw-btn ${drawMode === 'marker' ? 'drawing' : ''}`}
                onClick={() => setDrawMode(drawMode === 'marker' ? null : 'marker')}
                style={{ marginTop: 0 }}
              >
                {drawMode === 'marker' ? '⏹ Batal Titik' : '📍 Tambah Titik Bencana'}
              </button>
              <button
                className={`draw-btn ${drawMode === 'polygon' ? 'drawing' : ''}`}
                onClick={() => setDrawMode(drawMode === 'polygon' ? null : 'polygon')}
                style={{ marginTop: 0 }}
              >
                {drawMode === 'polygon' ? '⏹ Selesaikan Poligon (Dbl-klik)' : '✏️ Gambar Poligon Area'}
              </button>
            </div>
            {drawMode === 'marker' && <p className="draw-hint">Klik sekali di peta untuk menambah titik bencana.</p>}
            {drawMode === 'polygon' && <p className="draw-hint">Klik untuk menambah titik. Klik ganda untuk menutup poligon.</p>}
          </aside>

          {/* COL 2: Main Map */}
          <div className="col-center">
            <div className="map-title-bar">
              <span>🗺 Peta Kejadian Real-Time</span>
              <div className="map-legend">
                <span className="ml red">● Siaga 1</span>
                <span className="ml amber">● Siaga 2-3</span>
                <span className="ml blue">● Normal</span>
              </div>
            </div>
            <div className="map-box">
              <MapContainer
                center={[-6.2088, 106.8456]}
                zoom={11}
                zoomControl
              >
                <InvalidateSize />
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                  attribution="© OpenStreetMap © CARTO"
                />
                {waterGates.map(gate => (
                  <Marker key={gate.id} position={[gate.lat, gate.lng]} icon={createCustomIcon(gate.type, `${gate.name} — ${gate.val}`)}>
                    <Popup>
                      <strong>{gate.name}</strong><br/>Status: {gate.level}<br/>TMA: {gate.val}
                    </Popup>
                  </Marker>
                ))}

                {/* Saved Polygons (editable with draggable vertices) */}
                {savedPolygons.map((sp, i) => (
                  <EditablePolygon
                    key={`epoly-${i}`}
                    index={i}
                    polygon={sp}
                    onUpdate={(idx, newLatlngs, newArea) => {
                      setSavedPolygons(prev => {
                        const updated = [...prev];
                        updated[idx] = { ...updated[idx], latlngs: newLatlngs, area: newArea };
                        return updated;
                      });
                    }}
                  />
                ))}

                {/* Saved Manual Markers */}
                {savedMarkers.map((sm, i) => (
                  <Marker 
                    key={`mark-${i}`} 
                    position={[sm.latlng.lat, sm.latlng.lng]} 
                    icon={createCustomIcon('red', sm.jenis)}
                  >
                    <Popup>
                      <strong>{sm.jenis}</strong><br/>Koordinat manual
                    </Popup>
                  </Marker>
                ))}

                <DrawingTool
                  drawMode={drawMode}
                  onMarkerCreated={handleMarkerCreated}
                  onPolygonCreated={handlePolygonCreated}
                />
              </MapContainer>
            </div>
          </div>

          {/* COL 3: Activity Feed */}
          <aside className="col-right">
            <div className="panel-title">📋 Deskripsi Kejadian</div>
            <div className="incident-list">
              {incidents.map((inc, i) => (
                <div key={i} className="incident-card">
                  <div className="incident-header">
                    <span className={`incident-badge ${inc.jenis === 'Banjir' ? 'red' : 'amber'}`}>{inc.jenis}</span>
                    <span className="incident-time">{inc.time}</span>
                  </div>
                  {inc.areaText && <div className="incident-area">📐 {inc.areaText}</div>}
                  {inc.tinggi && <div className="incident-detail">💧 Tinggi Air: <strong>{inc.tinggi} cm</strong></div>}
                  {inc.terdampak && <div className="incident-detail">👥 Terdampak: <strong>{inc.terdampak} jiwa</strong></div>}
                  <div className="incident-desc">{inc.keterangan}</div>
                </div>
              ))}
            </div>

          </aside>
        </div> {/* End body-grid */}

        {/* ========= ROW 4: Distribusi Material ========= */}
        <section className="bottom-row-full">
          <div className="br-header">
            <h3>📦 Distribusi Logistik & Material</h3>
            <p>Pemantauan alokasi aset darurat dan penanggung jawab lapangan</p>
          </div>
          <div className="table-responsive">
            <table className="distrib-table">
              <thead>
                <tr>
                  <th>Material / Item</th>
                  <th>Ketersediaan (Total)</th>
                  <th>Terdistribusi</th>
                  <th>Lokasi Distribusi</th>
                  <th>Kondisi</th>
                  <th>Tgl Distribusi</th>
                  <th>PIC Distribusi</th>
                </tr>
              </thead>
              <tbody>
                {distributionData.map((d, i) => {
                  const pct = Math.round((d.deployed / d.total) * 100);
                  return (
                    <tr key={i}>
                      <td><span className="td-icon">{d.icon}</span> <strong>{d.item}</strong></td>
                      <td>{d.total} <small>{d.unit}</small></td>
                      <td>
                        <div className="td-progress">
                          <span>{d.deployed} <small>{d.unit}</small></span>
                          <div className="td-bar-track">
                             <div className="td-bar-fill" style={{width: `${pct}%`, background: pct > 80 ? 'var(--red)' : pct > 50 ? 'var(--amber)' : 'var(--green)'}}></div>
                          </div>
                        </div>
                      </td>
                      <td>{d.location}</td>
                      <td><span className="td-badge">{d.kondisi}</span></td>
                      <td>{d.date}</td>
                      <td>{d.pic}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Shape created modal */}
      {pendingShape && (
        <IncidentModal
          shape={pendingShape.type}
          area={pendingShape.area}
          latlng={pendingShape.latlng}
          onSave={handleSaveIncident}
          onClose={() => setPendingShape(null)}
        />
      )}
    </div>
  );
}

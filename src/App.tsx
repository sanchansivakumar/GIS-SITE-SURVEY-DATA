import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import L from 'leaflet';

type Survey = {
  id: string; siteName: string; project: string; category: string;
  address: string; observation: string; landUse: string; condition: string;
  latitude: number | null; longitude: number | null; accuracy: number | null;
  capturedAt: string; photos: string[];
};
const DB_NAME = 'planner-field-survey-db';
const STORE = 'surveys';
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}
async function readAll(): Promise<Survey[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => { const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll(); req.onsuccess = () => resolve(req.result as Survey[]); req.onerror = () => reject(req.error); });
}
async function saveOne(item: Survey) {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => { const req = db.transaction(STORE, 'readwrite').objectStore(STORE).put(item); req.onsuccess = () => resolve(); req.onerror = () => reject(req.error); });
}
async function deleteOne(id: string) {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => { const req = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id); req.onsuccess = () => resolve(); req.onerror = () => reject(req.error); });
}
const emptyForm = (): Survey => ({ id: '', siteName: '', project: '', category: 'Building', address: '', observation: '', landUse: 'Residential', condition: 'Good', latitude: null, longitude: null, accuracy: null, capturedAt: new Date().toISOString(), photos: [] });
const categories = ['Building','Road','Drainage','Open Space','Water Body','Streetlight','Electricity','Water Supply','Market','Other'];
function App() {
  const [items, setItems] = useState<Survey[]>([]);
  const [form, setForm] = useState<Survey>(emptyForm());
  const [editing, setEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [active, setActive] = useState('Overview');
  const [gpsBusy, setGpsBusy] = useState(false);
  const [notice, setNotice] = useState('Your survey records are saved on this device and work offline.');
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => { readAll().then(setItems).catch(() => setNotice('Local database could not be opened. Please use a modern browser.')); }, []);
  const filtered = useMemo(() => items.filter(x => (filter === 'All' || x.category === filter) && (x.siteName + ' ' + x.project + ' ' + x.address).toLowerCase().includes(query.toLowerCase())), [items, filter, query]);
  const chosen = items.find(x => x.id === selected) ?? null;
  useEffect(() => {
    if (active !== 'Map') return;
    const el = document.getElementById('survey-map'); if (!el) return;
    const map = L.map(el).setView([20.5937,78.9629], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
    const points = items.filter(x => x.latitude !== null && x.longitude !== null);
    points.forEach(x => L.marker([x.latitude as number,x.longitude as number]).addTo(map).bindPopup('<b>'+escapeHtml(x.siteName)+'</b><br>'+escapeHtml(x.category)));
    if (points.length) map.fitBounds(L.latLngBounds(points.map(x => L.latLng(x.latitude as number, x.longitude as number))), { padding: [35,35], maxZoom: 15 });
    return () => map.remove();
  }, [active, items]);
  function escapeHtml(value: string) { return value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] || c)); }
  function update<K extends keyof Survey>(key: K, value: Survey[K]) { setForm(prev => ({ ...prev, [key]: value })); }
  function getGps() {
    if (!navigator.geolocation) { setNotice('GPS is not supported by this browser.'); return; }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(pos => { setForm(prev => ({ ...prev, latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy })); setGpsBusy(false); setNotice('GPS coordinates captured successfully.'); }, err => { setGpsBusy(false); setNotice(err.message + ' — allow location access and use HTTPS.'); }, { enableHighAccuracy: true, timeout: 20000 });
  }
  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const images = await Promise.all(Array.from(files).map(file => new Promise<string>((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(file); })));
    update('photos', [...form.photos, ...images]);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.siteName.trim()) { setNotice('Please enter a site name.'); return; }
    const item = { ...form, id: form.id || crypto.randomUUID(), capturedAt: form.id ? form.capturedAt : new Date().toISOString() };
    await saveOne(item);
    const all = await readAll(); setItems(all); setForm(emptyForm()); setEditing(false); setShowForm(false); setActive('Inventory'); setNotice('Survey record saved on this device.');
  }
  function edit(item: Survey) { setForm(item); setEditing(true); setShowForm(true); setActive('Inventory'); }
  async function remove(item: Survey) { if (!confirm('Delete this survey record from this device?')) return; await deleteOne(item.id); setItems(await readAll()); setSelected(null); setNotice('Survey record deleted.'); }
  function exportCsv() {
    const cols = ['siteName','project','category','address','landUse','condition','observation','latitude','longitude','accuracy','capturedAt'];
    const rows = [cols.join(','), ...filtered.map(x => cols.map(k => '"'+String(x[k as keyof Survey] ?? '').replace(/"/g,'""')+'"').join(','))];
    const blob = new Blob([rows.join('\n')], { type:'text/csv;charset=utf-8' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='planner-field-survey.csv'; a.click(); URL.revokeObjectURL(url);
  }
  const stats = [{label:'Total survey records',value:items.length,icon:'▦'},{label:'GPS locations',value:items.filter(x=>x.latitude!==null).length,icon:'⌖'},{label:'Photographs',value:items.reduce((n,x)=>n+x.photos.length,0),icon:'▧'},{label:'Survey categories',value:new Set(items.map(x=>x.category)).size,icon:'◈'}];
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark">⌖</div><div><strong>FIELDNOTE</strong><small>PLANNER SURVEY</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      {['Overview','Map','Inventory','Photo Gallery'].map((n,i)=><button key={n} className={'nav-item '+(active===n?'active':'')} onClick={()=>{setActive(n);setShowForm(false)}}><span>{['▦','⌖','▤','▧'][i]}</span>{n}</button>)}
      <div className="sidebar-bottom"><div className="offline-dot"></div><div><b>Offline-ready</b><small>Records saved on this device</small></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><div><span className="crumb">Workspace / </span><b>{showForm ? (editing?'Edit survey':'New survey') : active}</b></div><div className="top-actions"><span className="status"><i></i> Local storage active</span><button className="primary small" onClick={()=>{setForm(emptyForm());setEditing(false);setShowForm(true)}}>＋ New survey</button></div></header>
      <div className="content">
        {notice && <div className="notice"><span>ⓘ</span>{notice}<button onClick={()=>setNotice('')}>×</button></div>}
        {showForm ? <section className="panel form-panel"><div className="section-heading"><div><p className="eyebrow">FIELD DATA COLLECTION</p><h1>{editing?'Edit survey record':'Create a site survey'}</h1><p className="muted">Record observations, photographs and exact site coordinates.</p></div><button className="ghost" onClick={()=>setShowForm(false)}>✕ Close</button></div>
          <form onSubmit={submit}><div className="form-grid">
            <label>Site / location name *<input required value={form.siteName} onChange={e=>update('siteName',e.target.value)} placeholder="e.g. Nehru Nagar Main Road"/></label>
            <label>Project name<input value={form.project} onChange={e=>update('project',e.target.value)} placeholder="e.g. Ward 29 Existing Conditions"/></label>
            <label>Feature category<select value={form.category} onChange={e=>update('category',e.target.value)}>{categories.map(x=><option key={x}>{x}</option>)}</select></label>
            <label>Land use<select value={form.landUse} onChange={e=>update('landUse',e.target.value)}>{['Residential','Commercial','Mixed Use','Industrial','Public/Semi-public','Recreational','Transportation','Vacant','Agricultural','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
            <label>Condition<select value={form.condition} onChange={e=>update('condition',e.target.value)}>{['Good','Average','Poor','Very Poor','Under Construction','Not Assessed'].map(x=><option key={x}>{x}</option>)}</select></label>
            <label>Address / nearby landmark<input value={form.address} onChange={e=>update('address',e.target.value)} placeholder="Street, ward, city"/></label>
            <label className="full">Site observations<textarea rows={4} value={form.observation} onChange={e=>update('observation',e.target.value)} placeholder="Describe existing conditions, issues, measurements, planning observations..."/></label>
          </div>
          <div className="gps-card"><div><span className="gps-icon">⌖</span><div><b>Geographical coordinates</b><small>Capture your current location using device GPS</small></div></div><button type="button" className="outline" disabled={gpsBusy} onClick={getGps}>{gpsBusy?'Locating…':'◎ Capture GPS'}</button>
            <div className="coordinate-grid"><div><small>LATITUDE</small><b>{form.latitude?.toFixed(7) ?? 'Not captured'}</b></div><div><small>LONGITUDE</small><b>{form.longitude?.toFixed(7) ?? 'Not captured'}</b></div><div><small>ACCURACY</small><b>{form.accuracy ? '± '+Math.round(form.accuracy)+' m' : '—'}</b></div></div></div>
          <div className="photo-upload"><div><b>Site photographs</b><small>Take a photo or select images from your device.</small></div><label className="upload-button">＋ Add photographs<input type="file" accept="image/*" capture="environment" multiple onChange={e=>addPhotos(e.target.files)}/></label></div>
          {form.photos.length>0&&<div className="photo-strip">{form.photos.map((p,i)=><div className="photo-thumb" key={i}><img src={p} alt={'Site '+(i+1)}/><button type="button" onClick={()=>update('photos',form.photos.filter((_,j)=>j!==i))}>×</button></div>)}</div>}
          <div className="form-footer"><span className="muted">* Required field · Saved locally on this device</span><div><button type="button" className="ghost" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary" type="submit">Save survey record →</button></div></div></form></section>
        : active==='Overview' ? <><div className="welcome"><div><p className="eyebrow">FIELD SURVEY MANAGEMENT</p><h1>Good fieldwork starts here.</h1><p className="muted">Collect, organise and map your site observations in one place.</p></div><button className="primary" onClick={()=>{setForm(emptyForm());setShowForm(true)}}>＋ Create new survey</button></div>
          <div className="stats-grid">{stats.map(s=><div className="stat-card" key={s.label}><div className="stat-icon">{s.icon}</div><small>{s.label}</small><strong>{s.value}</strong><span className="stat-foot">Across this device</span></div>)}</div>
          <div className="overview-grid"><section className="panel"><div className="panel-title"><div><h2>Recent site surveys</h2><p className="muted">Your latest field observations</p></div><button className="text-button" onClick={()=>setActive('Inventory')}>View all →</button></div>{items.length===0?<div className="empty"><div>⌖</div><b>No surveys collected yet</b><p>Start by creating your first site survey.</p><button className="primary" onClick={()=>{setForm(emptyForm());setShowForm(true)}}>Create first survey</button></div>:items.slice(-5).reverse().map(x=><div className="recent-row" key={x.id}><div className="recent-icon">⌖</div><div className="recent-info"><b>{x.siteName}</b><small>{x.category} · {x.project||'No project assigned'}</small></div><span className="pill">{x.condition}</span><button className="icon-button" onClick={()=>edit(x)}>✎</button></div>)}</section>
          <section className="panel quick-panel"><h2>Quick actions</h2><p className="muted">Common fieldwork tasks</p><button onClick={()=>{setForm(emptyForm());setShowForm(true)}}><span>＋</span><div><b>Add site observation</b><small>New site, GPS and photos</small></div>→</button><button onClick={()=>setActive('Map')}><span>⌖</span><div><b>Explore survey map</b><small>View geotagged records</small></div>→</button><button onClick={exportCsv}><span>⇩</span><div><b>Export survey data</b><small>Download CSV spreadsheet</small></div>→</button></section></div></>
        : active==='Map' ? <section className="panel map-panel"><div className="panel-title"><div><h1>Survey location map</h1><p className="muted">Geotagged site observations</p></div><span className="pill">{items.filter(x=>x.latitude!==null).length} mapped points</span></div><div id="survey-map"></div><p className="map-note">Map tiles require an internet connection. Previously saved survey records remain available offline.</p></section>
        : active==='Photo Gallery' ? <><div className="section-heading"><div><p className="eyebrow">VISUAL INVENTORY</p><h1>Photo gallery</h1><p className="muted">Photographs attached to your site survey records.</p></div></div><div className="gallery-grid">{items.flatMap(x=>x.photos.map((p,i)=><div className="gallery-card" key={x.id+i}><img src={p} alt={x.siteName}/><div><b>{x.siteName}</b><small>{x.category} · Photo {i+1}</small></div></div>))}</div>{items.every(x=>!x.photos.length)&&<div className="empty panel"><div>▧</div><b>No photographs yet</b><p>Add photographs when creating a survey record.</p></div>}</>
        : <><div className="section-heading"><div><p className="eyebrow">SITE DATA REGISTER</p><h1>Survey inventory</h1><p className="muted">Search, review, edit and export your field records.</p></div><button className="primary" onClick={()=>{setForm(emptyForm());setShowForm(true)}}>＋ New survey</button></div><section className="panel inventory-panel"><div className="table-toolbar"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="⌕  Search sites, projects, addresses..."/><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{categories.map(x=><option key={x}>{x}</option>)}</select><button className="outline" onClick={exportCsv}>↓ Export CSV</button></div><div className="table-wrap"><table><thead><tr><th>SITE / PROJECT</th><th>CATEGORY</th><th>LAND USE</th><th>CONDITION</th><th>GPS</th><th>PHOTOS</th><th>ACTIONS</th></tr></thead><tbody>{filtered.map(x=><tr key={x.id}><td><b>{x.siteName}</b><small>{x.project||x.address||'—'}</small></td><td>{x.category}</td><td>{x.landUse}</td><td><span className="pill">{x.condition}</span></td><td>{x.latitude!==null?<span className="gps-label">⌖ {x.latitude.toFixed(4)}, {x.longitude?.toFixed(4)}</span>:'—'}</td><td>{x.photos.length}</td><td><button className="icon-button" onClick={()=>edit(x)} title="Edit">✎</button><button className="icon-button danger" onClick={()=>remove(x)} title="Delete">×</button><button className="icon-button" onClick={()=>setSelected(x.id)} title="Details">↗</button></td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty"><b>No matching records</b><p>Create a survey or change your search.</p></div>}</div></section>
          {chosen&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><section className="detail-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)}>×</button><p className="eyebrow">SURVEY DETAILS</p><h2>{chosen.siteName}</h2><p className="muted">{chosen.project} · {chosen.category}</p><p>{chosen.observation||'No observations recorded.'}</p><p><b>Location:</b> {chosen.latitude?.toFixed(7)??'Not captured'}, {chosen.longitude?.toFixed(7)??''}</p><div className="photo-strip">{chosen.photos.map((p,i)=><img className="detail-photo" key={i} src={p} alt="Survey"/> )}</div><button className="primary" onClick={()=>edit(chosen)}>Edit record</button></section></div>}</>}
        <footer>PLANNER FIELD SURVEY <span>·</span> Offline-first field data collection <span>·</span> OpenStreetMap</footer>
      </div>
    </main>
  </div>;
}
export default App;

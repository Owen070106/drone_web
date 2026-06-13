const routeForm = document.getElementById('routeForm');
const takeoffTime = routeForm?.querySelector('[name="takeoffTime"]');
const durationMin = routeForm?.querySelector('[name="durationMin"]');
const returnTime = routeForm?.querySelector('[name="returnTime"]');
const estimatedReturnTime = routeForm?.querySelector('[name="estimatedReturnTime"]');
const targetAddressInput = document.getElementById('targetAddress');
const mapPlaceholder = document.getElementById('mapPlaceholder');
const toggleMapTypeBtn = document.getElementById('toggleMapTypeBtn');
const clearMapBtn = document.getElementById('clearMapBtn');
const mapLayerPanel = document.querySelector('.map-layer-panel');
const locateMeBtn = document.getElementById('locateMeBtn');
const locationHint = document.getElementById('locationHint');

let map;
let geocoder;
let marker;
let targetMarker;
let droneMarker;
let routeLine;
let mapReady = false;

function pad(n) { return String(n).padStart(2, '0'); }
function fmt(date) { return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`; }
function setLocationHint(text, ok = false) {
  if (!locationHint) return;
  locationHint.textContent = text;
  locationHint.style.color = ok ? '#7fd1ff' : 'rgba(244,247,251,.72)';
}
function syncReturnTime() {
  if (!takeoffTime?.value || !durationMin?.value) return;
  const start = new Date(takeoffTime.value);
  const end = new Date(start.getTime() + Number(durationMin.value) * 60000);
  const text = fmt(end);
  if (returnTime) returnTime.value = text;
  if (estimatedReturnTime) estimatedReturnTime.value = text;
}
function clearRoute() {
  if (!map) return;
  [marker, targetMarker, droneMarker, routeLine].forEach((item) => item && map.remove(item));
  marker = null;
  targetMarker = null;
  droneMarker = null;
  routeLine = null;
}
function showPosition(position, addressText = '目标点') {
  clearRoute();
  marker = new AMap.Marker({ position, title: addressText, label: { content: addressText, direction: 'top' } });
  map.add(marker);
  map.setCenter(position);
  map.setZoom(15);
}
function geocodeAddress(address) {
  if (!geocoder || !map) return;
  setLocationHint('正在解析地址...');
  geocoder.getLocation(address, (status, result) => {
    if (status === 'complete' && result.geocodes?.length) {
      const loc = result.geocodes[0].location;
      const point = [loc.lng, loc.lat];
      showPosition(point, address);
      if (targetAddressInput) targetAddressInput.value = address;
      setLocationHint(`已定位：${address}`, true);
    } else {
      setLocationHint('地址解析失败', false);
      alert('地址解析失败，请换一个更具体的地址试试。');
    }
  });
}
function locateUser() {
  if (!navigator.geolocation) {
    setLocationHint('浏览器不支持定位');
    return;
  }
  setLocationHint('正在获取当前位置...');
  navigator.geolocation.getCurrentPosition((pos) => {
    const { latitude, longitude } = pos.coords;
    const lnglat = [longitude, latitude];
    if (targetAddressInput) targetAddressInput.value = `${longitude.toFixed(6)}, ${latitude.toFixed(6)}`;
    showPosition(lnglat, '我的位置');
    if (geocoder) {
      geocoder.getAddress(lnglat, (status, result) => {
        const addr = status === 'complete' && result.regeocode ? result.regeocode.formattedAddress : '当前位置';
        if (targetAddressInput) targetAddressInput.value = addr;
        setLocationHint(`已定位：${addr}`, true);
      });
    } else {
      setLocationHint('已定位到当前位置', true);
    }
  }, () => {
    setLocationHint('定位失败，请手动输入地址', false);
    alert('当前无法自动获取位置，请允许浏览器定位权限或手动输入地址。');
  }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
}
function initMap() {
  const container = document.getElementById('amapContainer');
  if (!container || !window.AMap) {
    if (mapPlaceholder) {
      mapPlaceholder.innerHTML = '<div class="map-badge">AMap</div><h3>高德地图未加载</h3><p>请检查高德 Key、域名白名单和脚本是否成功加载。</p>';
      mapPlaceholder.style.display = 'grid';
    }
    return;
  }
  if (mapPlaceholder) mapPlaceholder.style.display = 'none';
  map = new AMap.Map('amapContainer', {
    zoom: 13,
    center: [116.397428, 39.90923],
    viewMode: '2D',
    resizeEnable: true,
    mapStyle: 'amap://styles/normal',
  });
  AMap.plugin(['AMap.ToolBar', 'AMap.Scale', 'AMap.Geocoder'], function () {
    map.addControl(new AMap.ToolBar({ position: 'RB' }));
    map.addControl(new AMap.Scale({ position: 'LB' }));
    geocoder = new AMap.Geocoder({ city: '全国' });
  });
  // start with a single visible reference point and no route line
  showPosition([116.397428, 39.90923], '任务示例点');
  map.setZoom(13);
  setLocationHint('默认定位到北京示例点');
  map.on('click', (e) => {
    const point = [e.lnglat.lng, e.lnglat.lat];
    showPosition(point, '点击目标点');
    if (targetAddressInput) targetAddressInput.value = `${e.lnglat.lng.toFixed(6)}, ${e.lnglat.lat.toFixed(6)}`;
  });
}
function setActiveLayerChip(layer) {
  document.querySelectorAll('.layer-chip').forEach((btn) => btn.classList.toggle('active', btn.dataset.layer === layer));
}
function toggleLayer(layer) {
  if (!map) return;
  mapType = layer;
  if (layer === 'satellite') {
    map.setMapStyle('amap://styles/dark');
  } else {
    map.setMapStyle('amap://styles/normal');
  }
  mapReady = true;
  setActiveLayerChip(layer);
}

takeoffTime?.addEventListener('change', syncReturnTime);
durationMin?.addEventListener('input', syncReturnTime);
targetAddressInput?.addEventListener('change', () => {
  const v = targetAddressInput.value.trim();
  if (v) geocodeAddress(v);
});

targetAddressInput?.addEventListener('blur', () => {
  const v = targetAddressInput.value.trim();
  if (v) geocodeAddress(v);
});

toggleMapTypeBtn?.addEventListener('click', () => toggleLayer(mapType === 'normal' ? 'satellite' : 'normal'));
mapLayerPanel?.addEventListener('click', (e) => {
  const btn = e.target.closest('.layer-chip');
  if (!btn) return;
  toggleLayer(btn.dataset.layer);
});
locateMeBtn?.addEventListener('click', locateUser);
clearMapBtn?.addEventListener('click', () => {
  clearRoute();
  if (targetAddressInput) targetAddressInput.value = '';
  setLocationHint('已清空地图标记');
});
routeForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  alert('航线任务已创建（当前为页面原型，后续可接入真实地图与任务调度）。');
});
const now = new Date();
now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
if (takeoffTime) takeoffTime.value = now.toISOString().slice(0, 16);
syncReturnTime();
initMap();
setLocationHint('可点击“自动获取我的位置”');
setActiveLayerChip('normal');
mapType = 'normal';

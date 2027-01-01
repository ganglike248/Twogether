// src/services/photoCache.js
// 여행 사진을 이 기기에 저장(IndexedDB) — 비행기 안·해외에서 인터넷 없이 내역서를 보기 위한 것.
// Workbox runtimeCaching에 Storage 주소를 넣으면 안 되고(iOS 이미지 실패) 네이티브 앱엔 서비스워커가 없어서 직접 저장함.
// 로그아웃하면 전부 지움(예약 정보가 남지 않게). 저장·읽기에 실패해도 화면은 원래 주소로 보여줌.
const DB_NAME = 'twogether-photos';
const STORE = 'photos'; // { url(키), tripId, type, buffer }

let dbPromise = null;
const openDb = () => {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'url' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error) => { dbPromise = null; throw error; });
  }
  return dbPromise;
};

const run = async (mode, action) => {
  const database = await openDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE, mode);
    const request = action(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
};

export const putCachedPhoto = async (tripId, url, blob) => {
  const buffer = await blob.arrayBuffer(); // iOS는 IndexedDB에 Blob을 그대로 넣으면 가끔 깨져서 버퍼로
  await run('readwrite', (store) => store.put({ url, tripId, type: blob.type || 'image/jpeg', buffer }));
};

export const getCachedPhoto = async (url) => {
  try {
    const row = await run('readonly', (store) => store.get(url));
    return row ? new Blob([row.buffer], { type: row.type }) : null;
  } catch { return null; }
};

/** 사진 내용 — 기기에 있으면 그것, 없으면 내려받음(다른 사이트 사진은 내려받기가 막힐 수 있음 → 오류) */
export const loadPhotoBlob = async (url) => {
  const cached = await getCachedPhoto(url);
  if (cached) return cached;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`photo ${response.status}`);
  return response.blob();
};

/** 이 여행에서 저장할 사진 목록에 맞춤 — 없는 것만 내려받고, 목록에서 빠진 것은 지움. 저장된 장수를 돌려줌 */
export const syncTripPhotoCache = async (tripId, urls) => {
  const wanted = new Set(urls);
  const rows = await run('readonly', (store) => store.getAll());
  const saved = new Set();
  for (const row of rows.filter((r) => r.tripId === tripId)) {
    if (wanted.has(row.url)) saved.add(row.url);
    else await run('readwrite', (store) => store.delete(row.url));
  }
  for (const url of wanted) {
    if (saved.has(url)) continue;
    try {
      await putCachedPhoto(tripId, url, await loadPhotoBlob(url));
      saved.add(url);
    } catch { /* 다음에 열 때 다시 시도 */ }
  }
  return saved.size;
};

export const clearPhotoCache = async () => {
  try { await run('readwrite', (store) => store.clear()); } catch { /* 로그아웃을 막지 않음 */ }
};

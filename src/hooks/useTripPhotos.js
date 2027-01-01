// src/hooks/useTripPhotos.js
// 여행 사진 — 직접 추가한 사진 구독 + 일정 사진까지 합친 목록. 다녀오지 않은 여행의 내역서는 이 기기에 자동 저장.
import { useEffect, useMemo, useState } from 'react';
import { subscribeTripPhotos } from '../services/tripPhotoService';
import { subscribeWithPermissionRetry } from '../services/subscribeError';
import { syncTripPhotoCache } from '../services/photoCache';
import { isOffline } from '../services/offlineWrite';
import { collectPhotos } from '../components/Travel/Photos/tripPhotos';

export const useTripPhotos = ({ tripId, scheduleDocs, schedulesLoading, tripDays, keepOffline }) => {
  const [state, setState] = useState({ tripId: null, items: [] });
  const [savedCount, setSavedCount] = useState(null);

  useEffect(() => subscribeWithPermissionRetry((onErr) => subscribeTripPhotos(tripId, (items) => setState({ tripId, items }), (err) => {
    const result = onErr(err);
    if (result !== 'retry') setState({ tripId, items: [] });
    return result;
  })), [tripId]);

  const loaded = state.tripId === tripId && !schedulesLoading;
  const extraPhotos = state.tripId === tripId ? state.items : null;
  const photos = useMemo(() => collectPhotos({ scheduleDocs, extraPhotos, tripDays }), [scheduleDocs, extraPhotos, tripDays]);

  // 후보에서 옮겨 온 웹 사진(path 없음)은 내려받기가 막혀 있는 곳이 많아 대상에서 뺌
  const docUrls = keepOffline ? photos.filter((p) => p.type === 'doc' && p.path).map((p) => p.url).join('\n') : '';
  useEffect(() => {
    if (!loaded || isOffline()) return undefined; // 오프라인이면 목록이 덜 왔을 수 있어 지우지 않음
    let active = true;
    syncTripPhotoCache(tripId, docUrls ? docUrls.split('\n') : []).then((count) => { if (active) setSavedCount(count); })
      .catch((error) => console.warn('내역서 기기 저장 실패:', error));
    return () => { active = false; };
  }, [tripId, docUrls, loaded]);

  return { photos, docCount: docUrls ? docUrls.split('\n').length : 0, savedCount, loading: !loaded };
};

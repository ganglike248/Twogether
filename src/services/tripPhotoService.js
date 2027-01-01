// src/services/tripPhotoService.js
// 여행 사진 저장 — 일정 사진은 일정 항목의 photos 배열, 일정 없이 추가한 사진은 trips/{id}/photos 문서. 파일은 Storage(trips/…).
import { collection, doc, onSnapshot, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { commitBatch, safeDeleteDoc } from './offlineWrite';
import { reportSubscribeError } from './subscribeError';
import { deleteTripPhotoFiles, uploadTripPhotoFiles } from './storageService';
import { loadPhotoBlob, putCachedPhoto } from './photoCache';
import { saveImageFiles } from './fileSave';
import { mutateTripSchedule } from './tripService';

const newId = () => `ph_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

/** pending: [{ file, type }] → 저장할 사진 값 [{ id, url, path, type }]. 내역서는 바로 이 기기에도 저장 */
export const uploadPhotos = async (coupleId, tripId, pending) => {
  if (!pending.length) return [];
  const uploaded = await uploadTripPhotoFiles(coupleId, tripId, pending.map((p) => p.file));
  return uploaded.map(({ url, path, file }, i) => {
    if (pending[i].type === 'doc') putCachedPhoto(tripId, url, file).catch(() => {});
    return { id: newId(), url, path, type: pending[i].type };
  });
};

export const deletePhotoFiles = (photos) => deleteTripPhotoFiles((photos || []).map((p) => p.path));

export const subscribeTripPhotos = (tripId, callback, onError) => onSnapshot(collection(db, 'trips', tripId, 'photos'), (snap) => {
  callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0)));
}, (error) => reportSubscribeError('tripPhotos', error, onError));

export const addTripPhotos = async (tripId, photos, { day, memo }, uid) => {
  const batch = writeBatch(db);
  photos.forEach(({ url, path, type }, i) => {
    batch.set(doc(collection(db, 'trips', tripId, 'photos')), { url, path, type, day, memo, createdBy: uid, createdAtMs: Date.now() + i });
  });
  await commitBatch(batch);
};

export const addSchedulePhotos = (tripId, day, scheduleId, photos) => mutateTripSchedule(tripId, day, (current) => {
  if (!current.some((s) => s.id === scheduleId)) throw new Error('일정을 찾을 수 없어요. 이미 지워졌을 수 있어요.');
  return current.map((s) => (s.id === scheduleId ? { ...s, photos: [...(s.photos || []), ...photos] } : s));
});

/** 모아보기의 사진 하나 삭제(tripPhotos.js collectPhotos의 항목) */
export const deletePhoto = async (tripId, photo) => {
  if (photo.scheduleId) {
    await mutateTripSchedule(tripId, photo.day, (current) => current.map((s) => (
      s.id === photo.scheduleId ? { ...s, photos: (s.photos || []).filter((p) => p.id !== photo.id) } : s
    )));
  } else {
    await safeDeleteDoc(doc(db, 'trips', tripId, 'photos', photo.id));
  }
  await deletePhotoFiles([photo]);
};

const toDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

/** 휴대폰에 저장(공유 창) — 내려받지 못한 사진은 빼고 저장, { saved, cancelled, needsTap, failed } */
export const savePhotosToPhone = async (photos, tripTitle) => {
  const base = (tripTitle || '여행').replace(/[\\/:*?"<>|]/g, '').trim() || '여행';
  const results = await Promise.all(photos.map(async (photo, i) => {
    try {
      const blob = await loadPhotoBlob(photo.url);
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
      return { fileName: `${base}_${i + 1}.${ext}`, dataUrl: await toDataUrl(blob) };
    } catch { return null; }
  }));
  const images = results.filter(Boolean);
  const failed = photos.length - images.length;
  if (!images.length) return { saved: false, failed };
  return { ...(await saveImageFiles(images, { title: `${base} 사진` })), failed };
};

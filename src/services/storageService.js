// src/services/storageService.js
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { getAuth } from 'firebase/auth';
import { getDoc, doc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { storage, db, functionsInstance } from '../firebase';
import { ensureBrowserDisplayableImage, shrinkImageForUpload } from '../utils/imageUtils';

// file.type이 비어 있을 경우 파일명으로 content type 추론
const inferContentType = (file) => {
  if (file.type) return file.type;
  const ext = file.name?.split('.').pop()?.toLowerCase();
  const map = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif' };
  return map[ext] || 'image/jpeg';
};

// ✅ ID Token 갱신 + custom claims 검증
// (Cloud Functions에서 설정한 coupleIds claim을 포함하도록 강제 갱신)
// onCoupleCreate/onCoupleUpdate 트리거가 배포되기 전(v0.4.14 이전)에 이미 만들어진 커플은 claim이
// 아예 없을 수 있음 — 1차 검증에 실패하면 ensureCoupleClaims로 자가 복구를 한 번 시도한 뒤 재검증함.
const refreshAuthTokenWithClaims = async (coupleId) => {
  const auth = getAuth();
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error('로그인이 필요해요.');
  }

  // ID token 갱신 (force=true로 강제)
  let tokenResult = await currentUser.getIdTokenResult(true);
  let coupleIds = tokenResult.claims.coupleIds;

  if (!coupleIds || !coupleIds.includes(coupleId)) {
    try {
      await httpsCallable(functionsInstance, 'ensureCoupleClaims')();
    } catch (error) {
      console.error('[storageService] custom claims 복구 실패:', error);
      throw new Error('이 커플에 접근할 권한이 없어요. (custom claims 검증 실패)');
    }
    tokenResult = await currentUser.getIdTokenResult(true);
    coupleIds = tokenResult.claims.coupleIds;
  }

  if (!coupleIds || !coupleIds.includes(coupleId)) {
    throw new Error('이 커플에 접근할 권한이 없어요. (custom claims 검증 실패)');
  }
};

// 현재 사용자의 coupleId 검증 (클라이언트 단계)
const validateCoupleIdAccess = async (coupleId) => {
  const auth = getAuth();
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error('로그인이 필요해요.');
  }

  if (!coupleId) {
    throw new Error('커플 정보가 없어요.');
  }

  const userDocRef = doc(db, 'users', currentUser.uid);
  const userDocSnap = await getDoc(userDocRef);

  if (!userDocSnap.exists()) {
    throw new Error('사용자 정보를 찾을 수 없어요.');
  }

  const userCoupleId = userDocSnap.data().coupleId;
  if (userCoupleId !== coupleId) {
    throw new Error('권한이 없어요: 다른 커플의 리소스에 접근할 수 없어요.');
  }
};

// 홈 hero 이미지 업로드 (같은 경로로 덮어씀)
export const uploadHeroImage = async (coupleId, file) => {
  // 1. 클라이언트 접근 권한 검증
  await validateCoupleIdAccess(coupleId);

  // 2. ✅ ID Token 갱신 및 custom claims 검증
  await refreshAuthTokenWithClaims(coupleId);

  // 3. 파일 검증
  const contentType = inferContentType(file);
  if (!contentType.startsWith('image/')) {
    throw new Error(`지원하지 않는 파일 형식이에요: ${contentType}`);
  }

  // 4. 업로드 (Storage Rules에서 custom claims 재검증) — 올리기 전에 줄임(긴 변 1600px, AUDIT P-2)
  const storageRef = ref(storage, `couples/${coupleId}/hero`);
  const uploadFile = await shrinkImageForUpload(file);
  const metadata = { contentType: uploadFile === file ? contentType : uploadFile.type };
  try {
    const snapshot = await uploadBytes(storageRef, uploadFile, metadata);
    if (!snapshot?.ref) throw new Error('업로드 응답이 올바르지 않아요.');
    const url = await getDownloadURL(snapshot.ref);
    // 항상 같은 경로에 덮어쓰므로 다운로드 URL이 이전과 똑같이 나올 수 있음 — 그러면 브라우저가 캐시된
    // 예전 사진을 계속 보여주고, Firestore heroImageUrl 값도 안 바뀌어 파트너 화면도 갱신되지 않음
    // ("사진을 바꿨는데 그대로"로 실제 보고됨, 2026-10-12). 버전 쿼리를 붙여 매번 다른 URL이 되게 함
    // (Storage 다운로드 엔드포인트는 모르는 쿼리 파라미터를 무시함).
    return `${url}${url.includes('?') ? '&' : '?'}v=${Date.now()}`;
  } catch (error) {
    if (error.code === 'storage/unauthorized') {
      throw new Error('Storage Rules에서 접근을 거부했어요. (관리자 지원 필요)');
    }
    throw error;
  }
};

// 봉인 편지 첨부 이미지 업로드
export const uploadSealedMessageImage = async (coupleId, messageId, file) => {
  await validateCoupleIdAccess(coupleId);
  await refreshAuthTokenWithClaims(coupleId);

  const contentType = inferContentType(file);
  if (!contentType.startsWith('image/')) {
    throw new Error(`지원하지 않는 파일 형식이에요: ${contentType}`);
  }

  // 파일 이름에 추측할 수 없는 값을 붙임(AUDIT S-3) — 예전엔 sealedMessages/{coupleId}/{messageId}로 정해져 있어,
  // 편지 ID를 아는 받는 사람이 봉인 중에도 사진을 직접 받아볼 수 있었음. 주소는 private/content(봉인 중엔 작성자만 읽음)에만 저장됨
  const token = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}${Math.random()}`).replace(/[^a-zA-Z0-9]/g, '');
  const storageRef = ref(storage, `sealedMessages/${coupleId}/${messageId}_${token}`);
  const uploadFile = await shrinkImageForUpload(file);
  const metadata = { contentType: uploadFile === file ? contentType : uploadFile.type };
  try {
    const snapshot = await uploadBytes(storageRef, uploadFile, metadata);
    if (!snapshot?.ref) throw new Error('업로드 응답이 올바르지 않아요.');
    return getDownloadURL(snapshot.ref);
  } catch (error) {
    if (error.code === 'storage/unauthorized') {
      throw new Error('Storage Rules에서 접근을 거부했어요. (관리자 지원 필요)');
    }
    throw error;
  }
};

// 봉인 편지 첨부 이미지 삭제 (편지 자체를 삭제할 때 함께 정리)
// imageUrl: private/content에 저장된 다운로드 주소(새 경로는 이름에 임의 값이 붙어 주소로만 찾을 수 있음).
// 예전 편지(고정 경로 sealedMessages/{coupleId}/{messageId})도 지울 수 있게 두 곳 다 시도 — 없으면 무시
export const deleteSealedMessageImage = async (coupleId, messageId, imageUrl = null) => {
  await validateCoupleIdAccess(coupleId);
  await refreshAuthTokenWithClaims(coupleId);

  const targets = [ref(storage, `sealedMessages/${coupleId}/${messageId}`)];
  if (imageUrl) {
    try { targets.unshift(ref(storage, imageUrl)); } catch { /* 주소 형식이 다르면 예전 경로만 */ }
  }
  for (const storageRef of targets) {
    try {
      await deleteObject(storageRef);
    } catch (error) {
      if (error.code === 'storage/object-not-found') continue; // 사진 없이 쓴 편지·예전/새 경로 중 한쪽만 있는 경우
      throw error;
    }
  }
};

// 홈 hero 이미지 삭제
export const removeHeroImage = async (coupleId) => {
  // 1. 클라이언트 접근 권한 검증
  await validateCoupleIdAccess(coupleId);

  // 2. ✅ ID Token 갱신 및 custom claims 검증
  await refreshAuthTokenWithClaims(coupleId);

  // 3. 삭제 (Storage Rules에서 custom claims 재검증)
  const storageRef = ref(storage, `couples/${coupleId}/hero`);
  try {
    await deleteObject(storageRef);
  } catch (error) {
    if (error.code === 'storage/object-not-found') {
      // 파일이 없어도 무시 (이미 삭제됐거나 미존재)
      return;
    }
    if (error.code === 'storage/unauthorized') {
      throw new Error('Storage Rules에서 접근을 거부했어요. (관리자 지원 필요)');
    }
    throw error;
  }
};

// ===== 여행 사진(내역서·장소 사진) — trips/{coupleId}/{tripId}/{임의값} =====
// files: File[] → [{ url, path }] (순서 유지). 중간에 실패하면 이미 올린 것을 지우고 오류
export const uploadTripPhotoFiles = async (coupleId, tripId, files) => {
  await validateCoupleIdAccess(coupleId);
  await refreshAuthTokenWithClaims(coupleId);
  const done = [];
  try {
    for (const original of files) {
      if (!inferContentType(original).startsWith('image/')) throw new Error('사진 파일만 올릴 수 있어요.');
      const file = await shrinkImageForUpload(await ensureBrowserDisplayableImage(original));
      const token = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}${Math.random()}`).replace(/[^a-zA-Z0-9]/g, '');
      const path = `trips/${coupleId}/${tripId}/${token}`;
      const snapshot = await uploadBytes(ref(storage, path), file, { contentType: inferContentType(file) });
      done.push({ path, url: await getDownloadURL(snapshot.ref), file });
    }
    return done;
  } catch (error) {
    await deleteTripPhotoFiles(done.map((p) => p.path));
    throw error;
  }
};

// 파일 정리 — 실패해도 화면 동작은 막지 않음(없는 파일·오프라인)
export const deleteTripPhotoFiles = async (paths) => {
  await Promise.all(paths.filter(Boolean).map((path) => deleteObject(ref(storage, path)).catch((error) => {
    if (error.code !== 'storage/object-not-found') console.warn('여행 사진 파일 삭제 실패:', error.code || error);
  })));
};

// src/components/Travel/Photos/CachedImage.jsx
// 여행 사진 — 원래 주소로 보여주고, 실패하거나 오프라인이면 기기에 저장해 둔 사진으로 바꿈
import React, { useEffect, useState } from 'react';
import { MdBrokenImage } from 'react-icons/md';
import { getCachedPhoto } from '../../../services/photoCache';
import { isOffline } from '../../../services/offlineWrite';

const CachedImage = ({ url, alt, className, lazy = true }) => {
  const [needCache, setNeedCache] = useState(isOffline);
  const [local, setLocal] = useState({ url: null, src: null }); // src null = 기기에도 없음

  useEffect(() => {
    if (!needCache) return undefined;
    let objectUrl = null;
    let active = true;
    getCachedPhoto(url).then((blob) => {
      if (!active) return;
      objectUrl = blob ? URL.createObjectURL(blob) : null;
      setLocal({ url, src: objectUrl });
    });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [needCache, url]);

  if (needCache && local.url !== url) return <span className={`${className} tph-wait`} />;
  if (needCache && !local.src) return <span className={`${className} tph-missing`} role="img" aria-label={`${alt} (볼 수 없음)`}><MdBrokenImage aria-hidden="true" /></span>;
  return <img className={className} src={needCache ? local.src : url} alt={alt} loading={lazy ? 'lazy' : undefined} decoding="async" onError={() => { if (!needCache) setNeedCache(true); }} />;
};

export default CachedImage;

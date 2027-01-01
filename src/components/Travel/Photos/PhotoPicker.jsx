// src/components/Travel/Photos/PhotoPicker.jsx
// 사진 고르기 줄 — 저장된 사진 + 아직 올리지 않은 사진(file·previewUrl)을 작은 그림으로. 올리는 건 저장할 때.
import React, { useRef } from 'react';
import { MdClose } from 'react-icons/md';
import { toast } from 'react-toastify';
import CachedImage from './CachedImage';
import './Photos.css';

export const toPending = (files, type) => [...files].map((file, i) => ({
  id: `new_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`, file, previewUrl: URL.createObjectURL(file), type,
}));

const PhotoPicker = ({ photos, type, label, max, onAdd, onRemove }) => {
  const inputRef = useRef(null);
  const handleFiles = (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = ''; // 같은 사진을 다시 골라도 반응하게
    if (!files.length) return;
    if (files.length > max) toast.info(`사진은 ${max}장까지 더 넣을 수 있어요.`);
    if (max > 0) onAdd(toPending(files.slice(0, max), type));
  };
  return (
    <div className="tph-picker">
      {photos.map((p, i) => (
        <span key={p.id} className="tph-thumb">
          {p.previewUrl ? <img src={p.previewUrl} alt={`${label} ${i + 1}`} /> : <CachedImage url={p.url} alt={`${label} ${i + 1}`} className="tph-thumb-img" />}
          <button type="button" onClick={() => onRemove(p)} aria-label={`${label} ${i + 1} 빼기`}><MdClose aria-hidden="true" /></button>
        </span>
      ))}
      <button type="button" className="tph-add" onClick={() => inputRef.current?.click()}>+ {photos.length ? '더 추가' : '추가'}</button>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} aria-label={`${label} 고르기`} />
    </div>
  );
};

export default PhotoPicker;

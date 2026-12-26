// src/components/Recap/useRecapSave.js
// 요약 이미지 저장 — 이 장면 / 한 장 요약 / 모든 장면(장면들 + 한 장 요약).
// 저장할 장만 화면 밖(RecapExport)에 잠깐 그려(wanted) PNG로 만든 뒤 저장. 요약 이미지는 'summary' 키.
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { toast } from 'react-toastify';
import { captureRecapImages } from '../../services/recap/recapImage';
import { saveImageFiles } from '../../services/fileSave';
import { getFriendlyErrorMessage } from '../../utils/errorMessages';

/** stageRef: RecapExport에 단 ref(페이지가 만들어 둘 다에 넘김) */
const useRecapSave = (period, stageRef) => {
  const readyRef = useRef(null); // 다 만들었지만 브라우저가 한 번 더 누르길 요구할 때 보관
  const [wanted, setWanted] = useState(null); // null | 'all' | 카드 key | 'summary'
  const [busy, setBusy] = useState(null);
  const [progress, setProgress] = useState('');
  const [ready, setReady] = useState(false);

  const finish = (result, count) => {
    if (result.saved) toast.success(count > 1 ? `이미지 ${count}장을 저장했어요` : '이미지를 저장했어요');
  };

  const run = async (what) => {
    if (busy) return;
    setBusy(what);
    try {
      let images = what === 'all' ? readyRef.current : null;
      const wasReady = !!images;
      if (!images) {
        flushSync(() => { setProgress(''); setWanted(what); });
        const nodes = [...stageRef.current.children];
        const urls = await captureRecapImages(nodes, (n, total) => setProgress(`${n}/${total}`));
        const multi = nodes.length > 1;
        images = urls.map((dataUrl, i) => ({
          dataUrl, fileName: `우리두리_${period}${multi ? `_${String(i + 1).padStart(2, '0')}` : ''}_${nodes[i].dataset.name}.png`,
        }));
      }
      const result = await saveImageFiles(images, { title: `우리두리 ${period}`, retryOnTap: what === 'all' && !wasReady });
      readyRef.current = result.needsTap ? images : null;
      setReady(!!result.needsTap);
      finish(result, images.length);
    } catch (err) {
      readyRef.current = null;
      setReady(false);
      toast.error(getFriendlyErrorMessage(err, '이미지를 저장하지 못했어요.'));
    } finally {
      setWanted(null);
      setBusy(null);
    }
  };

  return { wanted, busy, progress, ready, saveScene: (key) => run(key), saveSummary: () => run('summary'), saveAll: () => run('all') };
};

export default useRecapSave;

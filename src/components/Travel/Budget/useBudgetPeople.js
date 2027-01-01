// src/components/Travel/Budget/useBudgetPeople.js
// 낸 사람 선택지와 이름 — 나 / 상대 이름 / 모은 돈
import { useAuthContext } from '../../../contexts/AuthContext';
import { SHARED } from './budgetLogic';

export const useBudgetPeople = () => {
  const { user, coupleDoc, partnerDoc } = useAuthContext();
  const myUid = user?.uid;
  const partnerUid = (coupleDoc?.members || []).find((uid) => uid !== myUid) || null;
  const partnerName = partnerDoc?.displayName || '상대';
  const payers = [
    { key: myUid, label: '나' },
    ...(partnerUid ? [{ key: partnerUid, label: partnerName }] : []),
    { key: SHARED, label: '모은 돈' },
  ];
  const nameOf = (payer) => payers.find((p) => p.key === payer)?.label || partnerName;
  return { myUid, partnerUid, partnerName, payers, nameOf };
};

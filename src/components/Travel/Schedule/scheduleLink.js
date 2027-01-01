// src/components/Travel/Schedule/scheduleLink.js
// 일정 링크(schedule.url) 계산 — 화면·모달·기록 파일이 같이 씀.
import { extractUrl } from '../../../utils/appLinkUtils';

// 링크 칸이 없던 때의 일정은 링크를 설명 맨 끝 줄에 붙여 저장했음 → 그 줄을 링크로 보고 설명에서 떼어냄.
// (DB는 그대로 두고 읽을 때만 나눔, 사용자가 일정을 수정해 저장하면 새 칸으로 옮겨짐)
export const splitScheduleLink = (schedule) => {
  const description = schedule?.description || '';
  const url = (schedule?.url || '').trim();
  if (url) return { url, description };
  const lines = description.trimEnd().split(/\r?\n/);
  const last = lines[lines.length - 1].trim();
  if (!/^https?:\/\/\S+$/i.test(last)) return { url: '', description };
  return { url: last, description: lines.slice(0, -1).join('\n').trimEnd() };
};

// 입력값 → 저장할 링크. 공유 문구면 주소만 고르고, "naver.me/abc"처럼 앞이 빠졌으면 https://를 붙임.
// 빈 칸은 '', 링크로 볼 수 없으면 null
export const normalizeScheduleLink = (text) => {
  const raw = (text || '').trim();
  if (!raw) return '';
  const found = extractUrl(raw);
  if (found) return found;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}([/?#]\S*)?$/i.test(raw) ? `https://${raw}` : null;
};

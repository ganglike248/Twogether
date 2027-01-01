// src/components/Travel/Booking/copyBookingCode.js — 예약번호 복사(일정 카드·예약 창·내역서 크게 보기)
import { toast } from 'react-toastify';

export const copyBookingCode = async (code) => {
  try {
    await navigator.clipboard.writeText(code);
    toast.success('예약번호를 복사했어요.');
  } catch {
    toast.error('복사하지 못했어요. 길게 눌러 직접 복사해 주세요.');
  }
};

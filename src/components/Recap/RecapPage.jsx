// src/components/Recap/RecapPage.jsx
// /recap/:period — 'YYYY-MM'이면 월간 요약, 'YYYY'면 연말 랩업. 데이터를 읽어 계산한 뒤 스토리 뷰어로 보여줌.
import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuthContext } from '../../contexts/AuthContext';
import { fetchRecapData } from '../../services/recap/recapData';
import { buildMonthlyRecap } from '../../services/recap/monthlyRecap';
import { buildYearRecap } from '../../services/recap/yearRecap';
import { getFriendlyErrorMessage } from '../../utils/errorMessages';
import useRecapSave from './useRecapSave';
import RecapExport from './RecapExport';
import RecapStory from './RecapStory';
import { RatioCard } from './wrap/WrapShared';
import { MonthCalendarCard, MonthCompareCard, MonthMomentsCard, MonthNextCard } from './MonthlyCards';
import { YearCoverCard, YearCalendarCard, YearStreakCard, YearBestWeekCard, YearWeekdayCard, YearWordsCard, YearSoloCard } from './YearTimeCards';
import { YearScenesCard, YearTripsCard, YearBestTripCard, YearMapCard, YearBucketsCard, YearAnniversaryCard, YearCompareCard, YearTypeCard, YearShareCard } from './YearStoryCards';
import './Recap.css';

const parsePeriod = (period) => {
  const m = /^(\d{4})(?:-(\d{2}))?$/.exec(period || '');
  if (!m) return null;
  const month = m[2] ? Number(m[2]) : null;
  if (month !== null && (month < 1 || month > 12)) return null;
  return { year: Number(m[1]), month };
};

const RecapPage = () => {
  const { period } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, userDoc, partnerDoc, coupleDoc, coupleId } = useAuthContext();
  const [state, setState] = useState({ loading: true, error: '', recap: null });
  const stageRef = useRef(null);
  const save = useRecapSave(period, stageRef);

  const parsed = parsePeriod(period);
  const year = parsed?.year ?? null;
  const month = parsed?.month ?? null;
  const isYear = !!parsed && month === null;
  const what = isYear ? `${year}년` : `${month}월`;

  useEffect(() => {
    if (!coupleId || !year) return;
    let alive = true;
    fetchRecapData(coupleId)
      .then(data => {
        if (!alive) return;
        const nameOf = (uid) => (uid === user?.uid ? userDoc?.displayName : partnerDoc?.displayName) || '';
        const recap = month === null
          ? buildYearRecap(data, { year, coupleDoc, nameOf })
          : buildMonthlyRecap(data, { year, month, coupleDoc, nameOf });
        setState({ loading: false, error: '', recap });
      })
      .catch(err => alive && setState({ loading: false, error: getFriendlyErrorMessage(err, '요약을 불러오지 못했어요.'), recap: null }));
    return () => { alive = false; };
  }, [coupleId, year, month, coupleDoc, user?.uid, userDoc?.displayName, partnerDoc?.displayName]);

  const close = () => {
    if (location.key === 'default') navigate('/', { replace: true });
    else navigate(-1);
  };

  if (!parsed) return <div className="rc-screen rc-center"><p className="rc-d">잘못된 주소예요.</p><button type="button" className="rc-btn" onClick={close}>닫기</button></div>;
  if (state.loading) return <div className="rc-screen rc-center"><p className="rc-d">{what}의 우리를 모으는 중…</p></div>;
  if (state.error || !state.recap) {
    return (
      <div className="rc-screen rc-center">
        <p className="rc-d">{state.error || (isYear
          ? `${year}년에는 일정이 5개가 안 돼서 랩업을 만들지 않았어요.`
          : `${month}월에는 일정이 없어서 요약을 만들지 않았어요.`)}</p>
        <button type="button" className="rc-btn" onClick={close}>닫기</button>
      </div>
    );
  }

  const { recap: r } = state;
  const goAddEvent = () => navigate(`/calendar/event/new/${r.next.year}-${String(r.next.month).padStart(2, '0')}-01`, { state: { modal: true } });
  // [이름, 바탕색, 카드, 장면 저장 제외] — 데이터가 없으면 그 장은 건너뜀
  const cards = (isYear ? [
    ['cover', 'pink', <YearCoverCard cover={r.cover} />],
    r.ratio?.parts.length > 1 && ['ratio', 'white', <RatioCard ratio={r.ratio} period="올해" />],
    r.calendar && ['calendar', 'white', <YearCalendarCard calendar={r.calendar} />],
    r.streak && ['streak', 'rose', <YearStreakCard streak={r.streak} />],
    r.bestWeek && ['week', 'butter', <YearBestWeekCard week={r.bestWeek} />],
    r.weekday && ['weekday', 'white', <YearWeekdayCard weekday={r.weekday} />],
    r.words && ['words', 'sky', <YearWordsCard words={r.words} />],
    r.soloMonths && ['solo', 'white', <YearSoloCard solo={r.soloMonths} />],
    r.scenes && ['scenes', 'peach', <YearScenesCard scenes={r.scenes} />],
    r.trips && ['trips', 'lavender', <YearTripsCard trips={r.trips} />],
    r.bestTrip && ['bestTrip', 'sea', <YearBestTripCard trip={r.bestTrip} />],
    r.map && ['map', 'white', <YearMapCard map={r.map} />],
    r.buckets && ['buckets', 'mint', <YearBucketsCard buckets={r.buckets} />],
    r.anniversaries && ['anniversaries', 'butter', <YearAnniversaryCard anniversaries={r.anniversaries} />],
    r.compare && ['compare', 'primary', <YearCompareCard compare={r.compare} />],
    ['type', 'peach', <YearTypeCard type={r.type} />],
    ['share', 'rose', <YearShareCard summary={r.summary} onClose={close} save={save} />, true],
  ] : [
    ['calendar', 'pink', <MonthCalendarCard calendar={r.calendar} solo={r.ratio?.parts || []} />],
    r.ratio?.parts.length > 1 && ['ratio', 'white', <RatioCard ratio={r.ratio} period={`${r.month}월`} />],
    r.compare && ['compare', 'primary', <MonthCompareCard compare={r.compare} />],
    r.moments && ['moments', 'lavender', <MonthMomentsCard moments={r.moments} month={r.month} />],
    ['next', 'butter', <MonthNextCard next={r.next} onAddEvent={goAddEvent} save={save} />],
  ]).filter(Boolean).map(([key, tone, node, noShot]) => ({ key, tone, node, noShot: !!noShot }));

  return (
    <>
      <RecapStory key={period} label={isYear ? `${year} 우리두리 랩업` : `${year}년 ${month}월의 우리`} cards={cards} onClose={close} save={save} />
      <RecapExport ref={stageRef} wanted={save.wanted} cards={cards} summary={r.summary} />
    </>
  );
};

export default RecapPage;

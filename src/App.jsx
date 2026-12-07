// src/App.jsx
import React, { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider, Outlet } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './components/common/Toast.css';

import { AuthProvider } from './contexts/AuthContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import OfflineBanner from './components/common/OfflineBanner';
import { SeasonalOverlay } from './components/Seasonal/Seasonal';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import Layout from './components/common/Layout';
import ScrollToTop from './components/common/ScrollToTop';
import PWAUpdatePrompt from './components/common/PWAUpdatePrompt';
import InAppUpdatePrompt from './components/common/InAppUpdatePrompt';
import AndroidBackButtonHandler from './components/common/AndroidBackButtonHandler';
import NotFoundPage from './components/common/NotFoundPage';

// 페이지 컴포넌트 lazy loading — 방문 시점에만 해당 청크 로드
const LoginPage = lazy(() => import('./components/Auth/LoginPage'));
const CoupleSetupPage = lazy(() => import('./components/Auth/CoupleSetupPage'));
const Home = lazy(() => import('./components/Home/Home'));
const Calendar = lazy(() => import('./components/Calendar/Calendar'));
const MemoryList = lazy(() => import('./components/Memory/MemoryList'));
const BucketListPage = lazy(() => import('./components/BucketList/BucketListPage'));
const TravelPlanPage = lazy(() => import('./components/Travel/TravelPlanPage'));
const ProfilePage = lazy(() => import('./components/Profile/ProfilePage'));
const CoupleInfoPage = lazy(() => import('./components/CoupleInfo/CoupleInfoPage'));
const SettingsPage = lazy(() => import('./components/Settings/SettingsPage'));
const SealedMessagesPage = lazy(() => import('./components/SealedMessages/SealedMessagesPage'));
const NotificationSettingsPage = lazy(() => import('./components/Settings/NotificationSettingsPage'));
const DataBackupPage = lazy(() => import('./components/Settings/DataBackupPage'));
const DeleteAccountPage = lazy(() => import('./components/Account/DeleteAccountPage'));
const AccountPage = lazy(() => import('./components/Account/AccountPage'));
const PrivacyPage = lazy(() => import('./components/Privacy/PrivacyPage'));
const TermsPage = lazy(() => import('./components/Privacy/TermsPage'));
const TripReviewPage = lazy(() => import('./components/Travel/Review/TripReviewPage'));
const MapPage = lazy(() => import('./components/Map/MapPage'));
const RecapPage = lazy(() => import('./components/Recap/RecapPage'));
const RecapListPage = lazy(() => import('./components/Recap/RecapListPage'));
const DecisionsPage = lazy(() => import('./components/Decisions/DecisionsPage'));
const DecisionTopicPage = lazy(() => import('./components/Decisions/DecisionTopicPage'));
const AccountDeletionPage = lazy(() => import('./components/Privacy/AccountDeletionPage'));

import './App.css';

// 페이지 전환 중 표시할 로딩 UI (index.html preloader와 동일한 스타일)
const PageLoader = () => (
  <div style={{
    position: 'fixed',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #fdf5f7 0%, #fff0f5 100%)',
  }}>
    <div style={{
      width: 40,
      height: 40,
      border: '3px solid var(--color-primary)',
      borderTopColor: 'var(--color-primary)',
      borderRadius: '50%',
      animation: 'preloader-spin 0.8s linear infinite',
    }} />
  </div>
);

const RootLayout = () => (
  <ErrorBoundary>
    <AuthProvider>
      <ScrollToTop />
      <ToastContainer position="bottom-center" hideProgressBar closeButton={false} icon={false} />
      <PWAUpdatePrompt />
      <InAppUpdatePrompt />
      <OfflineBanner />
      <SeasonalOverlay />
      <AndroidBackButtonHandler />
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </AuthProvider>
  </ErrorBoundary>
);

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: '/login', element: <LoginPage />, key: 'login' },
      { path: '/couple-setup', element: <CoupleSetupPage />, key: 'couple-setup' },
      // 커플이 없어도(커플 연결 화면에서도) 들어와야 해서 ProtectedRoute 밖 — 페이지가 로그인만 직접 확인
      { path: '/delete-account', element: <DeleteAccountPage />, key: 'delete-account' },
      { path: '/privacy', element: <PrivacyPage />, key: 'privacy' },
      { path: '/terms', element: <TermsPage />, key: 'terms' },
      { path: '/account-deletion', element: <AccountDeletionPage />, key: 'account-deletion' },
      {
        path: '/',
        element: <ProtectedRoute key="home"><Layout><Home /></Layout></ProtectedRoute>,
        key: 'home',
      },
      {
        // '/*'로 하위 경로(모달 라우트: day/:date, event/new/:date, event/:eventId, log)까지
        // 전부 같은 Calendar 컴포넌트가 받아서 자체적으로 matchPath로 해석함 — 모달을
        // history.pushState 손수 구현 대신 React Router가 관리하는 진짜 라우트로 만들기 위함.
        path: '/calendar/*',
        element: <ProtectedRoute key="calendar"><Layout><Calendar /></Layout></ProtectedRoute>,
        key: 'calendar',
      },
      {
        path: '/memories',
        element: <ProtectedRoute key="memories"><Layout><MemoryList /></Layout></ProtectedRoute>,
        key: 'memories',
      },
      {
        path: '/bucket',
        element: <ProtectedRoute key="bucket"><Layout><BucketListPage /></Layout></ProtectedRoute>,
        key: 'bucket',
      },
      {
        path: '/travel',
        element: <ProtectedRoute key="travel"><Layout><TravelPlanPage /></Layout></ProtectedRoute>,
        key: 'travel',
      },
      {
        path: '/travel/:tripId',
        element: <ProtectedRoute key="travel-detail"><Layout><TravelPlanPage /></Layout></ProtectedRoute>,
        key: 'travel-detail',
      },
      {
        path: '/profile',
        element: <ProtectedRoute key="profile"><Layout><ProfilePage /></Layout></ProtectedRoute>,
        key: 'profile',
      },
      {
        path: '/couple-info',
        element: <ProtectedRoute key="couple-info"><Layout><CoupleInfoPage /></Layout></ProtectedRoute>,
        key: 'couple-info',
      },
      {
        path: '/settings',
        element: <ProtectedRoute key="settings"><Layout><SettingsPage /></Layout></ProtectedRoute>,
        key: 'settings',
      },
      {
        path: '/letters',
        element: <ProtectedRoute key="letters"><Layout><SealedMessagesPage /></Layout></ProtectedRoute>,
        key: 'letters',
      },
      {
        path: '/notification-settings',
        element: <ProtectedRoute key="notification-settings"><Layout><NotificationSettingsPage /></Layout></ProtectedRoute>,
        key: 'notification-settings',
      },
      {
        // 설정 → 계정: 로그인 정보·비밀번호·연결된 계정·로그아웃·회원 탈퇴 (v1.0.26~)
        path: '/account',
        element: <ProtectedRoute key="account"><Layout><AccountPage /></Layout></ProtectedRoute>,
        key: 'account',
      },
      {
        path: '/data-backup',
        element: <ProtectedRoute key="data-backup"><Layout><DataBackupPage /></Layout></ProtectedRoute>,
        key: 'data-backup',
      },
      {
        // 여행 끝 기록(기분·자유 기록 → TOP 3 → 지도 확인) — Layout 밖 전체 화면
        path: '/travel/:tripId/review',
        element: <ProtectedRoute key="trip-review"><TripReviewPage /></ProtectedRoute>,
        key: 'trip-review',
      },
      {
        // 우리 지도(시·도) / 시·군·구 드릴다운
        path: '/map',
        element: <ProtectedRoute key="map"><Layout><MapPage /></Layout></ProtectedRoute>,
        key: 'map',
      },
      {
        path: '/map/:sido',
        element: <ProtectedRoute key="map-sido"><Layout><MapPage /></Layout></ProtectedRoute>,
        key: 'map-sido',
      },
      {
        // 월간 요약 목록 / 요약 스토리('YYYY-MM') — 스토리는 Layout 밖 전체 화면
        path: '/recap',
        element: <ProtectedRoute key="recap"><Layout><RecapListPage /></Layout></ProtectedRoute>,
        key: 'recap',
      },
      {
        path: '/recap/:period',
        element: <ProtectedRoute key="recap-period"><RecapPage /></ProtectedRoute>,
        key: 'recap-period',
      },
      {
        // 같이 정해요(일상 결정) — 주제 목록 / 주제 상세(이번 결정 + 지난 결정)
        path: '/decisions',
        element: <ProtectedRoute key="decisions"><Layout><DecisionsPage /></Layout></ProtectedRoute>,
        key: 'decisions',
      },
      {
        path: '/decisions/:topicId',
        element: <ProtectedRoute key="decision-topic"><Layout><DecisionTopicPage /></Layout></ProtectedRoute>,
        key: 'decision-topic',
      },
      { path: '*', element: <NotFoundPage />, key: 'not-found' },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;

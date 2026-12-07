// src/components/Seasonal/themeRegistry.jsx
// 테마 id → 화면 조각. 새 테마는 themes/<id>/ 폴더에 만들고 여기에 등록(기간은 themeSchedule.js).
//   Overlay : 모든 화면 위에 한 번 깔리는 효과(App 루트). 없어도 됨
//   slots   : 정해진 자리에 끼우는 장식. 없는 자리는 원래 화면 그대로
//     homeTop   홈 맨 위(히어로 위)
//     heroTop   홈 사진 위쪽(있으면 테이프 대신)
//     mascot    홈 마스코트 위(.hero-mascot와 같은 자리에 겹침)
//     statCard  홈 첫 번째 정보 카드 안(카드는 position:relative)
import Snowfall from './themes/xmas/Snowfall';
import { XmasLights, SnowCap, Holly, MascotHats } from './themes/xmas/XmasDecor';

export const THEMES = {
  xmas: {
    Overlay: Snowfall,
    slots: {
      homeTop: () => <XmasLights />,
      heroTop: () => <><SnowCap /><Holly /></>,
      mascot: () => <MascotHats />,
      statCard: () => <SnowCap className="small" />,
    },
  },
};

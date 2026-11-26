/** 시작 화면을 세션당 1회만 보여 주는 sessionStorage 키. layout 인라인 스크립트가 쓴다. */
export const SPLASH_KEY = "mungchi:splash-seen";

/** 홈('/') 첫 진입 + 세션 1회일 때만 html.splash-on → 첫 페인트부터 검정 시작 화면. 저장소 접근 실패 시엔 안 보인다. */
export const SPLASH_SCRIPT = `try{if(location.pathname==="/"){var s=sessionStorage,k=${JSON.stringify(SPLASH_KEY)};if(!s.getItem(k)){s.setItem(k,"1");document.documentElement.classList.add("splash-on")}}}catch(e){}`;

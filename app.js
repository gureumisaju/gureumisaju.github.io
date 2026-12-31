/* 구르미사주 앱 설치 안내. index.html의 다른 기능은 건드리지 않음 */
(() => {
  if (window.GureumiApp) return;                           // 구글플레이 앱 안에서는 설치 안내와 서비스 워커가 필요 없음
  // 버전이 바뀌면 주소가 달라져 새 서비스 워커가 설치되고, 옛 저장소는 지워짐. 버전은 index.html의 APP_VERSION 한 곳에서만 관리
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js?v=" + (typeof APP_VERSION === "string" ? APP_VERSION : "0"), { updateViaCache: "none" }).catch(() => {});

  // 구글플레이 정책: 앱 안에서 처리방침과 회원 탈퇴로 갈 수 있어야 함
  const foot = document.querySelector("footer");
  if (foot) {
    const p = document.createElement("p");
    p.style.cssText = "display:flex;gap:20px;margin:0";
    p.innerHTML = '<a href="/privacy.html" style="text-decoration:underline;text-underline-offset:4px;padding:11px 0">개인정보 처리방침</a><a href="/delete-account.html" style="text-decoration:underline;text-underline-offset:4px;padding:11px 0">회원 탈퇴</a>';
    foot.append(p);
  }

  const ua = navigator.userAgent;
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (installed) return;                                   // 이미 앱으로 열었으면 안내하지 않음
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|Line\//i.test(ua);

  const css = document.createElement("style");
  css.textContent = `
  .appcard{width:100%;max-width:480px;margin:20px auto 0;padding:0 18px;box-sizing:border-box}
  .appcard>div{display:flex;align-items:center;gap:14px;background:#fff;border-radius:24px;padding:16px;box-shadow:0 1px 0 #EFE8DC,0 10px 30px -18px rgba(30,36,54,.25)}
  .appcard img{width:60px;height:60px;border-radius:15px;flex:none}
  .appcard p{margin:0;flex:1;min-width:0;font-size:14px;line-height:1.5;color:#5F6577;word-break:keep-all}
  .appcard b{display:block;font-size:17px;color:#1E2436}
  .appcard button,.appdlg button{border:0;border-radius:14px;min-height:46px;padding:0 18px;background:#1E2436;color:#fff;font-family:inherit;font-weight:700;font-size:15.5px;line-height:1.2;cursor:pointer;flex:none}
  .appdlg{border:0;border-radius:26px;padding:24px;width:min(calc(100% - 36px),400px);margin:auto;color:#1E2436;background:#fff;word-break:keep-all;box-sizing:border-box}
  .appdlg::backdrop{background:rgba(30,36,54,.55)}
  .appdlg h2{margin:0;font-size:21px;font-weight:800;line-height:1.35}
  .appdlg ol{margin:16px 0 20px;padding-left:22px;list-style:decimal;display:grid;gap:10px;font-size:16px;line-height:1.55}
  .appdlg button{width:100%;margin-top:8px}.appdlg button.sub{background:#E3EEF8;color:#1E2436}`;
  document.head.append(css);

  const card = document.createElement("section");
  card.className = "appcard";
  card.setAttribute("aria-label", "앱 설치");
  card.innerHTML = `<div><img src="/app-icon-192.png" alt=""><p><b>구르미사주 앱</b>홈 화면에서 바로 열어 보세요.</p><button type="button" id="appInstall">설치</button></div>`;
  const footer = document.querySelector("footer");
  footer ? footer.before(card) : document.body.append(card);

  const dlg = document.createElement("dialog");
  dlg.className = "appdlg";
  dlg.setAttribute("aria-labelledby", "appDlgT");
  document.body.append(dlg);

  function guide() {
    const steps = inApp
      ? ["지금은 카톡이나 인스타 안에서 열려 있어서 설치할 수 없어요.", `아래 버튼으로 주소를 복사해 ${ios ? "Safari" : "Chrome"}에 붙여넣어 주세요.`, "열린 화면에서 '설치'를 다시 눌러 주세요."]
      : ios ? ["화면의 공유 버튼(네모에서 화살표가 위로 나온 모양)을 누르세요. 안 보이면 점 세 개(⋯) 메뉴 안에 있어요.", "'홈 화면에 추가'를 누르세요.", "'추가'를 누르면 끝이에요."]
      : ["브라우저의 점 세 개(⋮) 메뉴를 누르세요.", "'홈 화면에 추가' 또는 '앱 설치'를 누르세요.", "'설치'를 누르면 끝이에요."];
    dlg.innerHTML = `<h2 id="appDlgT">앱 설치 방법</h2><ol>${steps.map(s => `<li>${s}</li>`).join("")}</ol>${inApp ? '<button type="button" data-copy>주소 복사</button>' : ""}<button type="button" class="${inApp ? "sub" : ""}" data-close-app>확인</button>`;
    dlg.showModal();
  }
  dlg.addEventListener("click", async e => {
    if (e.target === dlg || e.target.closest("[data-close-app]")) return dlg.close();
    const c = e.target.closest("[data-copy]");
    if (!c) return;
    const url = typeof pubURL === "function" ? pubURL() : location.origin + "/";
    try { await navigator.clipboard.writeText(url); c.textContent = "복사했어요"; }
    catch (err) { c.textContent = url; }
  });

  let ask = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; });
  addEventListener("appinstalled", () => card.remove());
  card.querySelector("#appInstall").addEventListener("click", async () => {
    if (!ask) return guide();
    const p = ask; ask = null;
    p.prompt();
    await p.userChoice.catch(() => {});
  });
})();

// TIP Design System 1.1.0: standard header, locally maintained.
export function productHeader(hostname=globalThis.location?.hostname){
  const tipDailyHref=hostname==='gavinolearygh.github.io'?'https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/':'https://www.theirishpar.com/DailyChallenge/';
  return `<header class="tip-app-header" id="appHeader">
    <div class="tip-app-header__row">
      <a class="tip-app-header__identity" href="./" id="tipHomeLink" aria-label="TIPWars home">
        <span class="tip-app-header__mark" aria-hidden="true"><svg viewBox="0 0 24 26" aria-hidden="true" focusable="false"><path d="M3 2.5 Q7.5 5.2 12 2.5 Q16.5 5.2 21 2.5 V13 C21 17.8 18.3 20.2 12 24 C5.7 20.2 3 17.8 3 13 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></span>
        <span class="tip-app-header__copy"><span class="tip-app-header__name">TIP<strong>Wars</strong></span><span class="tip-app-header__descriptor">Golf Strategy Simulation</span></span>
      </a>
      <button class="tip-app-header__menu" id="tip-products-toggle" type="button" aria-label="Explore TIP products" aria-expanded="false" aria-controls="tip-product-navigation">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
      </button>
    </div>
    <nav class="tip-product-nav" id="tip-product-navigation" aria-label="TIP products" hidden>
      <div class="tip-product-nav__head"><h2>Explore The Irish Par</h2><button class="tip-product-nav__close" type="button" id="tip-products-close" aria-label="Close product navigation">×</button></div>
      <a class="tip-product-nav__link" href="https://www.theirishpar.com/" data-tip-external><span>The Irish Par<small>Golf. Beyond the Course.</small></span><span aria-hidden="true">↗</span></a>
      <h3>TIP Games</h3>
      <a class="tip-product-nav__link" href="${tipDailyHref}" data-tip-external><span>TIPDaily<small>Daily Challenge</small></span><span aria-hidden="true">↗</span></a>
      <span class="tip-product-nav__link tip-product-nav__current" aria-current="page"><span>TIPWars<small>Golf Strategy Simulation</small></span><span class="tip-product-nav__status">Current</span></span>
      <h3>TIPOS</h3>
      <a class="tip-product-nav__link" href="https://gavinolearygh.github.io/TIPOS_V3.0/" data-tip-external><span>TIPCoach<small>Tell · Ask · Explore</small></span><span aria-hidden="true">↗</span></a>
      <a class="tip-product-nav__link" href="https://gavinolearygh.github.io/TIP7_v0.1/" data-tip-external><span>TIP7<small>Stretch &amp; Strength</small></span><span aria-hidden="true">↗</span></a>
      <a class="tip-product-nav__link" href="https://gavinolearygh.github.io/TIP9_v0.1/" data-tip-external><span>TIP9<small>Swing &amp; Skill</small></span><span aria-hidden="true">↗</span></a>
    </nav>
  </header>`}
// The caller supplies its draft guard and Home action. No storage or game logic here.
export function bindProductNavigation(root, {home, mayLeave}) {
  const toggle=root.getElementById('tip-products-toggle'),panel=root.getElementById('tip-product-navigation'),close=root.getElementById('tip-products-close');
  if(!toggle||!panel||!close)return;
  const setOpen=(open,returnFocus=true)=>{panel.hidden=!open;toggle.setAttribute?.('aria-expanded',String(open));if(open)close.focus?.();else if(returnFocus)toggle.focus?.()};
  setOpen(false,false);
  toggle.onclick=()=>setOpen(panel.hidden);
  close.onclick=()=>setOpen(false);
  root.getElementById('appHeader').onkeydown=e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();setOpen(false)}};
  root.getElementById('tipHomeLink').onclick=e=>{e.preventDefault();if(mayLeave())home()};
  for(const link of panel.querySelectorAll('[data-tip-external]'))link.onclick=e=>{if(!mayLeave())e.preventDefault();else setOpen(false,false)};
}

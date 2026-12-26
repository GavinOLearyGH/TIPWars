import {mountProductHeader} from '../range-arena/vendor/tipcore-0.8.0/components/product-menu/product-menu.mjs';
import {registry} from '../range-arena/vendor/tipcore-0.8.0/registry/products.generated.mjs';
import {registryForHost} from '../range-arena/vendor/tipcore-0.8.0/registry/preview-routing.mjs';
import {CLUBHOUSE} from '../vendor/tipcore-clubhouse-0.2.0/menu.mjs';
import {mountShowcase} from './showcase.mjs';

const root=document.getElementById('hub-header');
const {header,close}=mountProductHeader(root,{currentId:'tipwars-arena',homeHref:'./',registryData:registryForHost(registry)});
const panel=header.querySelector('.tip-product-nav'),toggle=header.querySelector('.tip-app-header__menu');
header.id='appHeader';toggle.id='tip-products-toggle';panel.id='tip-product-navigation';toggle.setAttribute('aria-controls',panel.id);
header.querySelector('.tip-product-nav__close').id='tip-products-close';
header.querySelector('.tip-app-header__identity').id='tipHomeLink';
panel.dataset.tipcore='0.8.0';
header.dataset.productId='tipwars-arena';
// Existing Pages-only Clubhouse return policy, without importing its old registry.
if(location.hostname==='gavinolearygh.github.io'&&location.protocol==='https:'){
 const link=document.createElement('a');link.className='tip-product-nav__link';link.dataset.tipExternal='';link.dataset.tipClubhouse='';link.href=CLUBHOUSE.href;link.target='_top';
 const labels=document.createElement('span'),detail=document.createElement('small'),status=document.createElement('span');
 detail.textContent=CLUBHOUSE.descriptor;labels.append(document.createTextNode(CLUBHOUSE.name),detail);
 status.className='tip-product-nav__status';status.textContent='Home';link.append(labels,status);panel.insertBefore(link,panel.children[1]??null);
}
for(const link of panel.querySelectorAll('[data-tip-external]'))link.addEventListener('click',close);
mountShowcase(document.querySelector('.arena-preview'));

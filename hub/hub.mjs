import {productHeader,bindProductNavigation} from '../src/product-shell.js';
const root=document.getElementById('hub-header');
// Keep registered TIPWars identity and the existing pinned menu intact.
// This is a product-local destination, not a registry or Activity Status adoption.
root.innerHTML=productHeader().replace('<span class="tip-app-header__descriptor">Golf Strategy Simulation</span>','<span class="tip-app-header__descriptor">The Range Arena</span>');
bindProductNavigation(document,{home:()=>location.assign('./'),mayLeave:()=>true});

import {mountShowcase} from './showcase.mjs';
mountShowcase(document.querySelector('.arena-preview'));

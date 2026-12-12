const preference='cell-dive.language';
export function initialLanguage(){
 const requested=location.hash.slice(1);
 if(['hu','en'].includes(requested))return requested;
 try{
   const saved=localStorage.getItem(preference);
   if(['hu','en'].includes(saved))return saved;
 }catch{} // Local file storage can be disabled.
 return navigator.language?.startsWith('hu')?'hu':'en';
}

// Change only strings and attributes. The canvas, dialogs and event bindings stay in place.
const fields=[];
for(const [attribute,property] of [['data-hu','textContent'],['data-hu-title','title'],['data-hu-label','ariaLabel']]){
 for(const el of document.querySelectorAll('['+attribute+']')){
   fields.push({el,property,en:property==='ariaLabel'?el.getAttribute('aria-label'):el[property],hu:el.getAttribute(attribute)});
 }
}
export function localize(lang,remember=false){
 document.documentElement.lang=lang;
 for(const entry of fields){
   if(entry.property==='ariaLabel')entry.el.setAttribute('aria-label',entry[lang]);
   else entry.el[entry.property]=entry[lang];
 }
 for(const button of document.querySelectorAll('[data-locale]')){
   button.setAttribute('aria-pressed',String(button.dataset.locale===lang));
 }
 if(remember){
   try{localStorage.setItem(preference,lang)}catch{}
   if(location.hash==='#hu'||location.hash==='#en'){
     try{history.replaceState(null,'','#'+lang)}catch{}
   }
 }
}

const paths={
 down:'<path d="m5 9 7 7 7-7"/>',
 up:'<path d="m5 15 7-7 7 7"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 minus:'<path d="M5 12h14"/>',
 turnLeft:'<path d="M3 4v6h6M3.5 10a8.5 8.5 0 1 1 2 8"/>',
 turnRight:'<path d="M21 4v6h-6M20.5 10a8.5 8.5 0 1 0-2 8"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 book:'<path d="M12 6C9 4 6 3.5 2 4.5v14C6 17.5 9 18 12 20c3-2 6-2.5 10-1.5v-14C18 3.5 15 4 12 6v14M5 8l4 1M5 12l4 1M19 8l-4 1M19 12l-4 1"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 10l5 5M21 10l-5 5"/>',
 settings:'<path d="m9.8 3 .5-1h3.4l.7 2.5 2 .9 2.3-1.2 2.2 2.6-1.2 2.1.9 2 2 .7-.1 3-2.5.6-1 2 1 2-2.4 2-2.3-1.1-1.9.7-.6 2.1H9.6l-.5-2.6-2.1-.9-2 1-2.2-2.6L4 15.6l-.7-1.9-2.2-.7.2-3.3 2.4-.5.9-2-1-2.1 2.6-2.2 2 1.2 1.6-.6Z" transform="translate(1.2 .6) scale(.9)"/><circle cx="12" cy="12" r="3.8"/>',
 grid:'<path d="m2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 target:'<circle cx="12" cy="12" r="7.5"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/><circle cx="12" cy="12" r="1.4"/>',
 pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zM14 4h5v16h-5z"/>',
 play:'<path fill="currentColor" stroke="none" d="M6 3v18l14-9Z"/>',
 fast:'<path fill="currentColor" stroke="none" d="M1 4v16l11-8ZM12 4v16l11-8Z"/>',
 fastest:'<path fill="currentColor" stroke="none" d="M0 5v14l8-7ZM8 5v14l8-7ZM16 5v14l8-7Z"/>',
 map:'<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15"/>',
 dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/>',
 plan:'<path d="m3 7 9-4 9 4-9 4Z M3 12l9 4 9-4 M3 17l9 4 9-4"/>',
 layers:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 hide:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'
}
export const icon=(name)=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'
export const closeButton=target=>`<button class="close" aria-label="Close" data-action="${target}">${icon('close')}</button>`
export const button=(action,text,primary=false)=>`<button data-action="${action}" class="action${primary?' primary':''}">${text}</button>`
// The new goods borrow existing paintings until they have icons of their own.
const aliases={olives:'branch',wool:'cloak',vintage:'decorAmphorae',oliveOil:'oil',tools:'remove',horses:'breeder'}
export const img=(name)=>'<img draggable="false" alt="" src="'+ART[aliases[name]||name]+'">'
export const eventBanner=(art,caption)=>`<div class="event-view">${img(art)}</div><div class="event-when">${esc(caption)}</div>`

export const esc=text=>String(text).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'})[c])

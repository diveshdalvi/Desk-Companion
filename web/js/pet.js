var joy=false,resetJoy;
function happy(){joy=true;render();clearTimeout(resetJoy);resetJoy=setTimeout(function(){joy=false;if(page==='Home')render()},2500)}
function petMood(){
 var urgent=items.some(function(t){return !t[3]&&days(t)<=0});
 var mood=joy?'happy':(machines&&Object.keys(machines).some(function(k){return k!=='iphone'&&machines[k].stats&&!machines[k].online}))?'worried':urgent?'alert':prefs.hour>=23||prefs.hour<6?'sleepy':playing?'grooving':'idle';
 return mood
}
function pet(){
 var mood=petMood();lastMood=mood;
 var line={happy:'You’re doing great!',worried:'A device is offline.',alert:'A task is due.',sleepy:'Time to wind down.',grooving:'I like this one.',idle:'Here with you.'}[mood];
 return btn('Greet Pip','happy()','<svg viewBox="0 0 110 128" class="pip '+mood+'"><ellipse cx="55" cy="117" rx="34" ry="5" fill="#101115"/><g class="body"><path fill="#d4ec5a" d="M54 32Q49 14 68 13Q68 28 54 32"/><path fill="#b9b4f5" d="M12 80Q15 28 55 28T98 80Q99 113 55 113T12 80"/><g class="eyes"><ellipse cx="41" cy="70" rx="5" ry="8"/><ellipse cx="69" cy="70" rx="5" ry="8"/></g><path stroke="currentColor" stroke-width="3.5" stroke-linecap="round" fill="none" d="'+(mood==='worried'?'M34 58l10 -5M66 53l10 5M48 90Q55 83 62 90':mood==='happy'?'M44 85Q55 101 66 85':'M48 86Q55 92 62 86')+'"/></g></svg><span><b>'+esc(prefs.pet)+'</b><small>'+line+'</small></span>','plain')
}
function blink(){var e=document.querySelector('.eyes');if(e){e.classList.add('blink');setTimeout(function(){e.classList.remove('blink')},150)}setTimeout(blink,2500+Math.random()*5000)}
setTimeout(blink,3500)

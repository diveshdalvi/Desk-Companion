'use strict';
var page='Home',main=document.querySelector('main'),nav=document.querySelector('nav');
var routes={Home:'home',Devices:'desktop_windows',Media:'music_note',Tasks:'checklist',Settings:'tune'};
var widgets={Weather:weather,Year:year,Devices:devices,Media:media,Tasks:tasks,Notes:notes,Pip:pet,Network:networkCard};
var lastMood="",focusNote=false,paired=!!localStorage.deskToken,loaded=false,online=false,revision=0,saveTimer,saving=false,dirty=false,saveStatus='',conflict=false;
function esc(x){return String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function btn(label,action,content,cls){return '<button type="button" aria-label="'+esc(label)+'" onclick="'+action+'" class="'+(cls||'')+'">'+(content||esc(label))+'</button>'}
function row(a,b){return '<div class="row">'+a+b+'</div>'}
function tag(s){return '<strong>'+s+'</strong>'}
function bar(n){return '<span class="bar"><i style="width:'+n+'%"></i></span>'}
function go(p){page=p;render();main.scrollTop=0}
function card(k){
 var html;
 try{
 if((k==='Tasks'||k==='Notes')&&!loaded)html=tag(k)+'<p>'+(paired?(saveStatus||'Loading…'):'Pair in Settings')+'</p>';
 else html=widgets[k]();
 }catch(e){console.error(e);html=tag(k)+'<p>Unavailable</p>'+btn('Retry','render()')}
 return '<section class="'+k+'">'+html+'</section>'
}
function col(keys){return '<div class="col">'+keys.map(card).join('')+'</div>'}
function render(){
 nav.innerHTML=Object.keys(routes).map(function(k){return btn(k,"go('"+k+"')",icons[routes[k]],page===k?'active':'')}).join('');
 main.className=page==='Home'?'home':'detail';
 main.innerHTML=page==='Home'?col(['Weather','Year'])+col(['Devices','Media','Pip'])+col(['Tasks','Notes']):
 '<h1>'+page+'</h1>'+(page==='Settings'?settings():page==='Devices'?card('Devices')+card('Network'):page==='Tasks'?'<div class="split organizer">'+card('Tasks')+card('Notes')+'</div>':card(page));
 if(focusNote){focusNote=false;var el=document.querySelector('textarea');if(el)el.focus()}
}
function refresh(k){
 var el=main.querySelector('.'+k);

 if(el&&page!=='Settings')el.outerHTML=card(k)
}
function api(path,method,body){
 return new Promise(function(resolve,reject){
 var x=new XMLHttpRequest();
 x.open(method||'GET','/api/v1/'+path);x.timeout=20000;
 x.setRequestHeader('Authorization','Bearer '+localStorage.deskToken);
 x.setRequestHeader('Content-Type','application/json');
 x.onload=function(){if(x.status>=200&&x.status<300){try{resolve(JSON.parse(x.responseText))}catch(e){reject(e)}}else reject(x.status)};
 x.onerror=x.ontimeout=function(){reject(0)};x.send(body?JSON.stringify(body):null)
 })
}
function report(s){
 saveStatus=s;var el=document.getElementById('saveStatus');if(el)el.textContent=s;
 document.getElementById('warning').textContent=conflict?'Changed elsewhere · Copy your edits before reloading':s==='Offline · unsaved'?'Offline · edits pending':''
}
function changed(){
 dirty=true;clearTimeout(saveTimer);report('Saving…');saveTimer=setTimeout(save,350)
}
function save(){
 if(!loaded||saving||!dirty||conflict)return;
 saving=true;dirty=false;
 api('organizer','PUT',{revision:revision,items:items,notes:notesList,pin:pin}).then(function(r){
 revision=r;saving=false;report('Saved');save()
 },function(code){saving=false;dirty=true;conflict=code===409;report(conflict?'Save conflict':'Offline · unsaved');if(!conflict)setTimeout(save,5000)})
}
window.onbeforeunload=function(e){if(dirty||saving){e.returnValue='Unsaved';return 'Unsaved'}};
function loadData(){
 api('organizer').then(function(d){
 loaded=true;items=d.items;notesList=d.notes;pin=noteIndex=d.pin;revision=d.revision;report('Saved');render();poll();getWeather();pollMedia();pollNetwork()
 },function(code){
 if(code===401){paired=false;localStorage.removeItem('deskToken');go('Settings');document.getElementById('pairError').textContent='Check the tablet token.'}
 else{report('Hub offline');render();setTimeout(loadData,5000)}
 })
}
function poll(){
 api('state').then(function(d){machines=d;online=true;hubError=false},function(){online=false;hubError=true}).then(function(){
 refresh('Devices');if(page==='Home'&&lastMood!==petMood())refresh('Pip');setTimeout(poll,5000)
 })
}
function tick(){
 var d=new Date();prefs.hour=d.getHours();updateDim();
 if(page==='Home'){refresh('Weather');refresh('Year');refresh('Tasks')}
 setTimeout(tick,60010-d.getSeconds()*1000-d.getMilliseconds())
}
window.onresize=function(){var el=document.getElementById('size');if(el)el.textContent=size()};
setInterval(function(){if(!prefs.reduce)document.body.style.transform='translateY('+(Math.random()>.5?1:-1)+'px)'},300000);
if(!paired)page='Settings';
render();tick();if(paired)loadData();

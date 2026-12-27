var prefs=JSON.parse(localStorage.deskPrefs||'null')||{name:'Divesh',pet:'Pip',city:null,am:false,reduce:false,life:'',start:23,end:6,dim:false};
prefs.hour=new Date().getHours();
function options(k,values,value,action){
 return '<select name="'+k+'" onchange="'+action+'">'+values.map(function(v){return '<option '+(v===value?'selected':'')+'>'+v+'</option>'}).join('')+'</select>'
}
function size(){return innerWidth+' × '+innerHeight}
function updateDim(){
 var p=prefs,h=p.hour;
 document.body.className=(p.reduce?'still ':'')+(p.dim&&(p.start>p.end?h>=p.start||h<p.end:h>=p.start&&h<p.end)?'dim':'');
 if(p.reduce)document.body.style.transform=''
}
function update(k,v){prefs[k]=v;localStorage.deskPrefs=JSON.stringify(prefs);updateDim()}
function settings(){
 var hours=Array.from({length:24},function(_,i){return i});
 function field(label,k,type){
 return '<label>'+label+'<input type="'+type+'" '+(type==='date'?'max="'+dateKey(new Date())+'"':'maxlength="14"')+' value="'+esc(prefs[k])+'" '+(type==='checkbox'&&prefs[k]?'checked':'')+' onchange="update(\''+k+'\',this.'+(type==='checkbox'?'checked':'value')+')"></label>'
 }
 function hour(label,k){return label+options(k,hours,prefs[k],"update('"+k+"',+this.value)")}
 return '<div class="split"><section>'+tag('Personal')+field('Name','name','text')+field('Pet name','pet','text')+field('12-hour clock','am','checkbox')+field('Life day start','life','date')+field('Reduce motion','reduce','checkbox')+field('Night dimming','dim','checkbox')+hour('From','start')+hour('Until','end')+'</section><section>'+
 (paired?tag('Paired tablet')+btn('Unpair',"localStorage.removeItem('deskToken');location.reload()"):'<form onsubmit="localStorage.deskToken=this.key.value.trim();location.reload();return false">'+tag('Pair with your PC')+'<p>Enter TABLET_TOKEN from the PC’s .env file.</p><input required type="password" name="key" autocomplete="off"><button class="primary">Pair tablet</button><p id="pairError"></p></form>')+
 (paired?'<form onsubmit="findCity(this.city.value);return false">'+tag('Weather city')+'<input name="city" required value="'+esc(prefs.city?prefs.city.name:'Shahapur')+'"><button>Find city</button></form><div id="matches"></div>':'')+
 tag('Spotify')+'<p>On the hub PC, open http://127.0.0.1:8000/api/v1/spotify/connect</p>'+
 '<p>Weather by Open-Meteo · Air quality by CAMS via Open-Meteo</p>'+tag('Browser')+'<p id="size">'+size()+'</p><small>'+esc(navigator.userAgent)+'</small></section></div>'
}

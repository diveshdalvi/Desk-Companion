var forecasts=null,matches=[],weatherStatus='Loading…',weatherTimer;
function pad(n){return ('0'+n).slice(-2)}
function dateKey(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function findCity(q){
 var box=document.getElementById('matches');box.textContent='Searching…';
 api('cities?q='+encodeURIComponent(q)).then(function(results){
 matches=results;box.innerHTML=results.map(function(m,i){return btn([m.name,m.admin2,m.admin1,m.country].filter(Boolean).join(', '),'pickCity('+i+')')}).join('')||'No matches. Try another city.'
 },function(){box.textContent='City search offline. Try again.'})
}
function pickCity(i){update('city',matches[i]);forecasts=null;weatherStatus='Loading…';go('Home');getWeather()}
function getWeather(){
 var c=prefs.city;if(!c)return;
 clearTimeout(weatherTimer);
 api('weather?lat='+c.latitude+'&lon='+c.longitude).then(function(d){if(c===prefs.city)forecasts=d},function(){if(c===prefs.city){forecasts=null;weatherStatus='Weather offline'}}).then(function(){
 if(c!==prefs.city)return;
 refresh('Weather');weatherTimer=setTimeout(getWeather,forecasts?900000:60000)
 })
}
function condition(code,day){
 if(code===null)return 'Unavailable';
 if(code===0)return day?'Clear':'Clear night';
 if(code<=3)return ['','Mostly clear','Partly cloudy','Cloudy'][code];
 return code<=48?'Fog':code<=57?'Drizzle':code<=67?'Rain':code<=77?'Snow':code<=82?'Showers':code<=86?'Snow showers':'Thunderstorm'
}
function deg(n){return typeof n==='number'?Math.round(n)+'°':'—'}
function weather(){
 var now=new Date(),h=now.getHours(),city=prefs.city?esc(prefs.city.name):'',summary=!prefs.city?'Choose a city in Settings':weatherStatus,detail=summary;
 if(forecasts){
 var f=forecasts.forecast,c=f.current,d=f.daily,a=forecasts.aqi,aq='<b class="'+(a>100?'red':'')+'">AQI '+(a==null?'unavailable':Math.round(a))+'</b>';
 summary=row('<b class="temp">'+deg(c.temperature_2m)+'</b>','<span class="right">'+condition(c.weather_code,c.is_day)+' · '+deg(d.temperature_2m_min[0])+' / '+deg(d.temperature_2m_max[0])+'<br>'+city+' '+aq+'</span>');
 var start=f.hourly.time.indexOf(c.time.slice(0,13)+':00');
 detail=tag(city)+summary+'<p>Sunrise '+d.sunrise[0].slice(11)+' · Sunset '+d.sunset[0].slice(11)+'</p>'+tag('Next 12 hours')+'<div class="hours">'+f.hourly.time.slice(start+1,start+13).map(function(t,i){return '<div>'+t.slice(11)+'<br>'+deg(f.hourly.temperature_2m[start+1+i])+'</div>'}).join('')+'</div>'+tag('Five days')+d.time.map(function(t,i){return row(t,condition(d.weather_code[i],1)+' · '+deg(d.temperature_2m_min[i])+' / '+deg(d.temperature_2m_max[i]))}).join('')
 }
 if(page!=='Home')return detail+btn('Change city',"go('Settings')");
 return '<button class="plain clock" onclick="go(\'Weather\')">'+tag(['Night owl','Good morning','Good afternoon','Good evening'][Math.floor(h/6)])+'<h2>'+esc(prefs.name)+'</h2><div class="time">'+pad(prefs.am?h%12||12:h)+':'+pad(now.getMinutes())+(prefs.am?'<small>'+(h<12?' AM':' PM')+'</small>':'')+'</div><small>'+now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})+'</small><div>'+summary+'</div></button>'
}

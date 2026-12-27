function year(){
 var now=new Date(),y=now.getFullYear(),start=Date.UTC(y,0,1),n=(Date.parse(dateKey(now))-start)/86400000+1,count=(Date.UTC(y+1,0,1)-start)/86400000,d=(now.getHours()*60+now.getMinutes())/1440,yr=(n-1+d)*100/count;
 var dots='';
 for(var i=1;i<=count;i++)dots+='<i class="'+(i<n?'past':i===n?'today':'')+'"></i>';
 return row(tag(y),'<b class="lime">'+(count-n)+' days left</b>')+'<div class="dots">'+dots+'</div>'+
 row(tag('Day')+bar(d*100),'<b>'+Math.round(d*100)+'%</b>')+row(tag('Yr')+bar(yr),'<b class="lime">'+Math.floor(yr)+'%</b>')+
 (prefs.life?tag('Life day '+(1+(Date.parse(dateKey(now))-Date.parse(prefs.life))/86400000)):'')
}

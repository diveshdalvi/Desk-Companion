var hubError=false,machines=null,selected='hub',names={hub:'Hub PC',windows:'Windows agent',linux:'Linux agent',iphone:'iPhone'};
function status(k){
 var m=machines[k];
 if(!m.stats)return 'Not set up';
 if(k==='iphone')return m.stats.battery+'% · '+ago(m.age);
 return m.online?'Online · '+Math.round(m.stats.cpu)+'% CPU':'Offline · '+ago(m.age)
}
function ago(s){return s<60?s+'s ago':s<3600?Math.floor(s/60)+'m ago':Math.floor(s/3600)+'h ago'}
function graph(data,i){
 if(data.length<2)return '<p>Collecting history…</p>';
 return '<svg class="graph" viewBox="0 0 300 40"><polyline fill="none" stroke="currentColor" stroke-width="2" points="'+data.map(function(p){return Math.round(300+p[0]-data[data.length-1][0])+','+(40-Number(p[i])*.4)}).join(' ')+'"/></svg>'
}
function devices(){
 if(!online)return tag('My devices')+'<p>'+(!paired?'Pair in Settings':machines?'Hub offline':loaded?'Connecting…':'Hub unavailable')+'</p>';
 var keys=Object.keys(names),count=0;
 var list=keys.map(function(k){
 var m=machines[k];if(m.online)count++;
 var label='<span>'+(page==='Home'?'<i class="light"></i>':icons[k==='iphone'?'mobile':'desktop_windows'])+names[k]+'</span><small>'+esc(status(k))+'</small>';
 var cls=m.online?'':'off ';
 return page==='Home'?'<span class="row '+cls+'">'+label+'</span>':btn(names[k],"selected='"+k+"';render()",label,'plain row '+cls+(selected===k?'chosen':''))
 }).join('');
 if(page==='Home')return row(tag('My devices'),'<b class="lime">'+count+' online</b>')+btn('Open devices',"go('Devices')",list,'plain list')+btn('Network',"go('Devices');main.querySelector('.Network').scrollIntoView()",row('Network',networkSummary()),'plain net-link');
 var m=machines[selected],s=m.stats;
 var detail='<h2>'+names[selected]+'</h2>'+(s?tag('Last seen '+ago(m.age)):'<p>Not set up</p>');
 if(s&&selected==='iphone')detail+='<p>Battery '+Number(s.battery)+'%</p>';
 else if(s){
 var gb=function(x){return (x/1073741824).toFixed(1)+' GB'};
 detail+='<p>'+esc(s.host)+' · '+esc(s.os)+'</p>'+tag('Last five minutes')+'CPU '+Number(s.cpu)+'%'+graph(m.history,1)+'RAM '+gb(s.ram.used)+' / '+gb(s.ram.total)+graph(m.history,2)+
 '<p>Cores · '+esc(s.cores.join('% · '))+'%<br>Temperature · '+(s.temps.length?Number(s.temps[0].c)+'°C':'Not available')+'<br>Disk · '+gb(s.disk.used)+' / '+gb(s.disk.total)+'<br>Network · ↓ '+Math.round(s.net.down/1024)+' KB/s ↑ '+Math.round(s.net.up/1024)+' KB/s<br>Uptime · '+Math.floor(s.uptime/3600)+'h '+Math.floor(s.uptime%3600/60)+'m<br>GPU · '+(s.gpu?Number(s.gpu.percent)+'%':'Not available')+'</p>'+tag('Top processes by memory')+s.processes.map(function(r){return row(esc(r[0]),Math.round(r[1]/1048576)+' MB')}).join('')
 }
 return '<div class="split"><div>'+list+'</div><div>'+detail+'</div></div>'
}

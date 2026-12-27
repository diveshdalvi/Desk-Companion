var networkInfo=null;
function pollNetwork(){
 api('network').then(function(d){networkInfo=d},function(){networkInfo={error:'Offline'}}).then(function(){
 refresh('Network');if(page==='Home')refresh('Devices');
 setTimeout(pollNetwork,31000)
 })
}
function networkSummary(){
 var d=networkInfo;
 return '<small>'+(!d?'Loading…':d.error?esc(d.error):d.connected?Number(d.count)+' connected':'WAN offline')+'</small>'
}
function networkCard(){
 var d=networkInfo,header=tag('Network · iBall iB-WRB333N');
 if(!d||d.error)return header+'<p>'+(!paired?'Pair in Settings':d?esc(d.error):'Loading…')+'</p>';
 var html=header+row('<h2>'+(d.connected?'WAN connected':'WAN disconnected')+'</h2>',d.ssid?'<span>Wi-Fi · '+esc(d.ssid)+'</span>':'');
 if(d.seconds!=null)html+='<p>WAN connected for '+Math.floor(d.seconds/3600)+'h '+Math.floor(d.seconds/60%60)+'m</p>';
 html+=row('↓ '+Number(d.down)+' KB/s','↑ '+Number(d.up)+' KB/s')+tag(Number(d.count)+' connected devices');
 if(d.clients){
 html+=d.clients.map(function(c){return row('<span>'+esc(c.name||c.ip)+(c.name?'<small>'+esc(c.ip)+'</small>':'')+'</span>',c.sent==null?'':'<span>↓ '+Number(c.received)+' MB<small>↑ '+Number(c.sent)+' MB</small></span>')}).join('');
 if(d.clients.some(function(c){return c.sent!=null}))html+='<p><small>Router counters · Reset time unknown</small></p>'
 }
 return html
}

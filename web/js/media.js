var playing=false,playback=null,mediaTimer,mediaSeq=0,sliding=false;
function pollMedia(action){
 clearTimeout(mediaTimer);
 var seq=++mediaSeq;
 api('media'+(action?'/'+action:''),action?'POST':'GET').then(function(d){
 if(seq!==mediaSeq)return;
 if(action&&d.status==='OK'){mediaTimer=setTimeout(pollMedia,600);return}
 playback=d;playing=!!d.playing;
 if(!sliding)refresh('Media');if(page==='Home'&&lastMood!==petMood())refresh('Pip');
 mediaTimer=setTimeout(pollMedia,d.retry?d.retry*1000:playing?4500:12000)
 },function(){if(seq!==mediaSeq)return;playing=false;playback={status:'Offline'};refresh('Media');mediaTimer=setTimeout(pollMedia,12000)})
}
function stamp(ms){return ms==null?'—':Math.floor(ms/60000)+':'+pad(Math.floor(ms/1000)%60)}
function media(){
 var t=playback,full=page==='Media';
 if(!t||t.status!=='Ready')return tag('Spotify')+'<p>'+(!paired?'Pair in Settings':!t?'Loading…':esc(t.status))+'</p>'+(full?'<small>Start playback in Spotify after connecting on the hub PC.</small>':'');
 var image=/^https:\/\/i\.scdn\.co\//.test(t.image)?'<img alt="" class="art" src="'+esc(t.image)+'">':'';
 var link=/^https:\/\/open\.spotify\.com\//.test(t.link)?'<a href="'+esc(t.link)+'" target="_blank" rel="noopener">Open in Spotify</a>':'';
 return btn('Open media',"go('Media')",tag(playing?'Now playing · Spotify':'Paused · Spotify')+'<span class="track">'+image+'<span><b>'+esc(t.title||'')+'</b><small>'+esc(t.artist)+'</small></span></span>','plain')+
 row((t.duration&&t.progress!=null?bar(t.progress/t.duration*100):'')+btn('Previous',"pollMedia('previous')",icons.skip_previous),btn(playing?'Pause':'Play',"pollMedia('"+(playing?'pause':'play')+"')",icons[playing?'pause':'play_arrow'],'primary')+btn('Next',"pollMedia('next')",icons.skip_next))+
 (full?row(stamp(t.progress),stamp(t.duration))+'<p>'+tag('Playback device')+' &nbsp; '+esc(t.device||'Unavailable')+'</p>'+(t.volume==null?'<p>Volume unavailable</p>':row(icons.volume_up,'<input aria-label="Volume" type="range" value="'+Number(t.volume)+'" oninput="sliding=true;this.nextSibling.textContent=this.value+\'%\'" onchange="sliding=false;pollMedia(\'volume?volume=\'+this.value)"><b>'+Number(t.volume)+'%</b>'))+link:'')
}

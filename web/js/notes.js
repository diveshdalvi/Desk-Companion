var notesList=[],pin=0,noteIndex=0;
function openNote(i){
 noteIndex=i;focusNote=true;go('Tasks');
 var list=main.querySelector('.note-list');
 if(list)list.scrollTop=i*56
}
function newNote(){notesList.push('');changed();openNote(notesList.length-1)}
function typeNote(text){notesList[noteIndex]=text;changed()}
function notes(){
 if(page==='Home')return btn('Edit quick note','openNote(pin)',row(tag('Quick note'),tag('Edit'))+'<p>'+esc(notesList[pin]||'Tap to write a note.')+'</p>','plain');
 return row(tag('Notes'),btn('New note','newNote()',icons.add))+
 '<textarea placeholder="Write a note…" aria-label="Note" oninput="typeNote(this.value)">'+esc(notesList[noteIndex]||'')+'</textarea>'+
 row(btn(noteIndex===pin?'Pinned to Home':'Pin to Home','pin=noteIndex;changed();render()'),'<small id="saveStatus">'+saveStatus+'</small>')+
 '<div class="note-list">'+notesList.map(function(n,i){return btn('Note '+(i+1),'openNote('+i+')','Note '+(i+1),i===noteIndex?'active':'')}).join('')+'</div>'
}

var items=[],editing=-1;
function days(t){return t[1]?(Date.parse(t[1])-Date.parse(dateKey(new Date())))/86400000:Infinity}
function toggle(i){items[i][3]=!items[i][3];changed();if(items[i][3])happy();else render()}
function edit(i){editing=i;go('Tasks')}
function saveTask(f){
 items[editing]=[f.titleText.value.trim(),f.due.value,f.priority.value,!!(items[editing]&&items[editing][3]),f.at.value];
 editing=-1;changed();render()
}
function tasks(){
 var home=page==='Home',html=row(tag('Tasks & deadlines'),btn('Add task','edit(items.length)',icons.add,'primary'));
 if(!home&&editing>=0){
 var t=items[editing]||['','','Normal'];
 return '<form onsubmit="saveTask(this);return false">'+tag('Task')+'<input name="titleText" required pattern=".*\\S.*" maxlength="80" placeholder="Task title" value="'+esc(t[0])+'">Due date<input type="date" name="due" value="'+esc(t[1])+'">Time<input type="time" name="at" value="'+esc(t[4]||'')+'">Priority'+options('priority',['High','Normal','Low'],t[2],'')+'<button class="primary">Save</button></form>'+btn('Cancel','editing=-1;render()')
 }
 if(!home)html+='<div class="task-list">';
 var groups=['Overdue','Today','This week','Later','Done'],count=0;
 groups.forEach(function(g,j){
 var rows='';
 items.forEach(function(t,i){
 var d=days(t);
 if((t[3]?4:d<0?0:d===0?1:d<=6-(new Date().getDay()+6)%7?2:3)!==j||home&&count>=5)return;
 count++;
 var due=t[3]?'Done':!isFinite(d)?'':!d?'Today':(d<0?'Overdue ':'')+Math.abs(d)+' day'+(Math.abs(d)===1?'':'s');
 rows+='<div class="task row">'+btn('Toggle '+esc(t[0]),'toggle('+i+')','<span>'+esc(t[0])+(home?'':'<small>'+esc(t[2])+' '+esc(t[4]||'')+'</small>')+'</span><b class="'+(t[3]?'lime':d<=0?'red':d<=2?'lav':'')+'">'+due+'</b>','plain row '+(t[3]?'done':''))+(home?'':btn('Edit task','edit('+i+')',icons.edit))+'</div>'
 });
 if(rows)html+=(home?'':tag(g))+rows
 });
 return html+(count?'':'<p>Tap + to add your first task.</p>')+(home&&items.length>5?btn('All tasks',"go('Tasks')"):'')+(home?'':'</div>')
}

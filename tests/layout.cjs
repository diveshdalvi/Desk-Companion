const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage();
 await p.addInitScript(t=>localStorage.deskToken=t,process.env.TABLET_TOKEN);
 await p.goto(process.env.URL);await p.waitForSelector('.home .list');
 await p.evaluate(()=>{items=Array(4).fill(items[0]);notesList=['A','B']});
 await p.evaluate(()=>document.fonts.ready);
 for(const [width,height] of [[1024,600],[1024,512],[1024,520],[1024,480],[1024,456],[600,1024]]){
 await p.setViewportSize({width,height});
 for(const name of ['Home','Tasks','Devices','Media','Weather','Settings']){
 await p.evaluate(n=>go(n),name);
 const issues=await p.evaluate(()=>{
 const rect=e=>e.getBoundingClientRect();
 const errors=[];
 for(const el of document.querySelectorAll('button,section,main,.task,.organizer textarea,.organizer .Notes>.row')){
 const r=rect(el);
 if(el.scrollWidth>el.clientWidth+2||el.matches('button')&&r.height<48)errors.push([el.className,el.scrollWidth,el.clientWidth,r.height]);
 if(el.matches('section')&&getComputedStyle(el).overflowY==='hidden'&&el.scrollHeight>el.clientHeight+2)errors.push('clipped '+el.className);
 }
 for(const el of document.querySelectorAll('.organizer .task,.note-list button,.organizer .Notes>*')){
 if(el.nextElementSibling&&rect(el).bottom>rect(el.nextElementSibling).top+.1)errors.push('overlap '+el.className);
 if(el.matches('.task')&&rect(el).height<56)errors.push('short row');
 if(el.matches('.note-list button')&&rect(el).height!==48)errors.push('note height')
 }
 return errors
 });
 assert.deepEqual(issues,[],name+" "+width+"x"+height);
 
 }
 }
 await p.evaluate(()=>{items=Array(30).fill(items[0]);notesList=Array(30).fill('Text');go('Tasks')});
 for(const k of ['.task-list','.note-list'])assert(await p.locator(k).evaluate(e=>e.scrollHeight>e.clientHeight));
 }finally{await b.close()}
})()


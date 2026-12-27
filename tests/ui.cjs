const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:1024,height:512}});
 p.setDefaultTimeout(5000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const click=name=>p.getByRole('button',{name,exact:true}).first().click();
 await p.goto(process.env.URL);
 await p.fill('[name=key]',process.env.TABLET_TOKEN);
 await click('Pair tablet');
 await p.waitForSelector('.home .list');
 await click('Add task');await p.fill('[name=titleText]','New task');await click('Save');
 await p.fill('textarea','Test note');
 await p.waitForFunction(()=>!saving&&!dirty);
 await p.reload();await p.waitForSelector('.home .list');
 assert.equal(await p.locator('.Notes p').innerText(),'Test note');
 await click('Tasks');await click('Toggle New task');
 await p.waitForFunction(()=>!saving&&!dirty);
 assert.deepEqual(errors,[]);
 console.log('Pairing, task and note checks passed')
 }finally{await b.close()}
})()

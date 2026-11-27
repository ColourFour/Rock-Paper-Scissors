const {chromium} = require('playwright');
const http = require('node:http'), path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict');
const root=path.resolve(__dirname, '..');
const server=http.createServer((req,res)=>{
  const rel=new URL(req.url,'http://localhost').pathname;
  const file=path.join(root,rel.endsWith('/')?rel+'index.html':rel);
  if(!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',({'.json':'application/json','.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true});
 try{
 const context=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await context.newPage();
 const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 const results=[];
 for(const [family,id,math,diagram] of [['p1','caie-9709-2010-s-11-q01',4,false],['p3','caie-9709-2010-s-31-q01',1,false],['p4','caie-9709-2010-s-41-q01',1,false],['p5','caie-9709-2013-s-61-q01',2,false],['p1','caie-9709-2008-s-01-q05',0,true]]){
 requests.length=0; const begin=Date.now();await page.goto(base+'/'+family+'/?q='+id);
 await page.locator('#question-text:visible').waitFor({timeout:5500});
 assert.equal(await page.locator('#question-text math').count(),math);
 assert.equal(await page.locator('#reviewed-figure').isVisible(),diagram);
 assert(!requests.some(url=>url.includes('question_bank.json')||url.includes('/mark_scheme/')));
 assert(page.url().includes(id));assert(!await page.locator('#check-solution').isDisabled());
 await page.locator('#original-scan summary').click();
 await page.waitForFunction(()=>document.querySelector('#question-image').naturalWidth>0);
 await page.locator('#check-solution').click();
 await page.waitForFunction(()=>document.querySelector('#solution-image').naturalWidth>0);
 await page.locator('.more summary').click();
 if (family === 'p4') {
   await page.selectOption('#topic-select','energy_work_power');
   assert.equal(await page.locator('#topic-select').inputValue(),'energy_work_power');
   assert((await page.locator('#current-topic').innerText()).includes('Energy, work and power'));
 }
 const skill=await page.locator('#current-topic').innerText();
 results.push({id,math,diagram,ms:Date.now()-begin,skill});
 await page.locator('#next-question').click();assert(!page.url().includes(id));assert(!await page.locator('#solution').isVisible());
 }
 await page.goto(base+'/p1/?q=caie-9709-2008-s-01-q05#part-ii');
 await page.locator('#part-ii').waitFor();assert.equal(new URL(page.url()).hash,'#part-ii');
 const files=JSON.parse(fs.readFileSync(path.join(root,'data/practice-v1/manifest.json')));
 const fam=JSON.parse(fs.readFileSync(path.join(root,'data/practice-v1',files.families.p1.file)));
 const sharedId = 'caie-9709-2010-s-11-q06';
 const openShared = async (target, topic) => {
   await target.goto(base + '/p1/?' + new URLSearchParams({q: sharedId, topic}));
   await target.locator('#question-card:visible').waitFor();
   assert.equal(await target.locator('#topic-select').inputValue(), topic);
   await target.locator('.more summary').click();
   assert(await target.locator('#multitopic').isVisible());
   assert.equal(await target.evaluate(() => state.current.uid), sharedId);
 };
 await openShared(page, 'integration');
 const completion = page.locator('#mark-complete');
 assert.equal(await completion.getAttribute('aria-pressed'), 'false');
 const second = await page.context().newPage();
 await openShared(second, 'differentiation');
 await completion.click();
 await second.waitForFunction(() => document.querySelector('#mark-complete').getAttribute('aria-pressed') === 'true');
 await page.selectOption('#topic-select', 'differentiation');
 assert.equal(await page.evaluate(() => state.current.uid), sharedId);
 assert.equal(await completion.getAttribute('aria-pressed'), 'true');
 const de = await page.evaluate(() => subtopicsFor(state.current));
 assert(de.includes('Stationary points, classification and rates of change'));
 assert(!de.includes('Reverse differentiation and constants'));
 await page.selectOption('#subtopic-select', de[0]);
 assert.equal(await page.evaluate(() => state.current.uid), sharedId);
 await page.reload();
 await page.locator('#question-card:visible').waitFor();
 assert.equal(await completion.getAttribute('aria-pressed'), 'true');
 await second.locator('#mark-complete').click();
 await page.waitForFunction(() => document.querySelector('#mark-complete').getAttribute('aria-pressed') === 'false');
 await page.locator('#check-solution').click();
 assert.equal(await completion.getAttribute('aria-pressed'), 'false');
 await openShared(page, 'integration');
 assert.deepEqual(await page.evaluate(() => subtopicsFor(state.current)), ['Reverse differentiation and constants']);
 await page.selectOption('#topic-select', 'all');
 assert.equal(await page.evaluate(id => state.pool.filter(q => q.uid === id).length, sharedId), 1);
 assert.equal(await page.evaluate(() => new Set(state.pool.map(q => q.uid)).size === state.pool.length), true);
 await second.close();
 const held=fam.rows.find(row=>!row.schemeImage);
 await page.goto(base+'/p1/?q='+held.id);await page.locator('#question-card:visible').waitFor();
 assert(await page.locator('#check-solution').isDisabled());
 assert(!await page.locator('#solution-image').getAttribute('src'));
 assert(!(await page.evaluate(()=>exportQuestionHtml(state.current,0))).includes('/null'));
 const timings=await page.evaluate(()=>{
   const durations=[];
   for(const topic of [...elements.topicSelect.options].slice(1)){
     const t=performance.now();elements.topicSelect.value=topic.value;refreshDependentFilters();questionsForSelection();
     durations.push(performance.now()-t);
   }
   return durations;
 });
 console.log('P1 topic filter and dependent menu update, local ms',timings);
 await page.goto(base+'/p3/?topic=algebra&subtopic=Modulus%20inequalities&difficulty=1');
 await page.locator('#question-card:visible').waitFor();assert.equal(await page.locator('#subtopic-select').inputValue(),'Modulus inequalities');
 await page.getByRole('button',{name:'Random question'}).click();
 await page.setViewportSize({width:390,height:844});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.goto(base+'/p1/?difficulty=hard');await page.locator('#question-card:visible').waitFor();
 assert.equal(await page.locator('#difficulty-select').inputValue(),'all');
 await page.goto(base+'/p3/?q=caie-9709-2024-w-32-q01');
 await page.locator('#question-text math msup mfrac').waitFor();
 assert((await page.locator('#current-difficulty').textContent()).includes('Course estimate'));
 await page.goto(base+'/p5/?q=caie-9709-2020-w-51-q01');
 await page.locator('#question-text:visible').waitFor();
 assert((await page.locator('#question-text').textContent()).includes('∩'));
 await page.goto(base+'/p1/?q=unknown');await page.getByText('This question is unavailable',{exact:false}).waitFor();
 assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify(results));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());

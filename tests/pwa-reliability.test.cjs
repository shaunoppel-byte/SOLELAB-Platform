const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('sw.js','utf8');
function setup({offline=false}={}){
 const handlers={},added=[],deleted=[],lookups=[],fetched=[];
 const scope='https://example.invalid/solelab/';
 const cache={async addAll(urls){added.push(...urls);},async match(req){lookups.push(req.url);return new Response('approved artwork');}};
 const ctx={URL,Response,Set,self:{registration:{scope},addEventListener:(name,fn)=>handlers[name]=fn},caches:{open:async()=>cache,keys:async()=>['solelab-platinum-v2','solelab-platinum-v3','other-business-cache'],delete:async key=>deleted.push(key)},fetch:async(req,opts)=>{fetched.push({url:req.url,opts});if(offline)throw Error('offline');return new Response('current network');}};
 vm.runInNewContext(source,ctx);
 const event=async name=>{let work;handlers[name]({waitUntil(p){work=p;}});await work;};
 const request=async(path,mode='cors',method='GET')=>{let response;handlers.fetch({request:{url:new URL(path,scope).href,mode,method},respondWith(p){response=p;}});return response?await response:undefined;};
 return {scope,event,request,added,deleted,lookups,fetched};
}
test('manifest and precache references resolve to actual repository files',async()=>{const m=setup();await m.event('install');assert.equal(m.added.length,4);for(const url of m.added){const filename=url.slice(m.scope.length);assert.equal(fs.statSync(filename).isFile(),true);assert(!filename.includes('/'));}const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));for(const icon of manifest.icons)assert.equal(fs.statSync(icon.src).isFile(),true);assert.equal(fs.statSync(manifest.start_url).isFile(),true);});
test('activation removes only obsolete SOLELAB caches',async()=>{const m=setup();await m.event('activate');assert.deepEqual(m.deleted,['solelab-platinum-v2']);});
test('offline navigation returns generic no-store 503 rather than stale inventory',async()=>{const m=setup({offline:true});const r=await m.request('index.html','navigate');assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');assert.match(await r.text(),/No stock, orders or payment availability can be confirmed offline/);assert.equal(m.lookups.length,0);await assert.rejects(m.request('api/products'),/offline/);assert.equal(m.lookups.length,0);});
test('online navigation and APIs use fresh network; only approved artwork reads cache',async()=>{const m=setup();for(const [path,mode] of [['index.html','navigate'],['api/products','cors'],['manifest.webmanifest','cors'],['terms.html','navigate']])assert.equal(await (await m.request(path,mode)).text(),'current network');assert.equal(m.fetched.length,4);assert(m.fetched.every(x=>x.opts.cache==='no-store'));assert.equal(m.lookups.length,0);assert.equal(await (await m.request('featured-boot.jpg')).text(),'approved artwork');assert.equal(m.lookups.length,1);assert.equal(await m.request('api/products','cors','POST'),undefined);assert.equal(await m.request('https://another.invalid/image.jpg'),undefined);assert.equal(await m.request('/other-app/icon.svg'),undefined);});

test('GP-21 guide wording preserves scripted preview limitations',()=>{const html=fs.readFileSync('index.html','utf8');assert.match(html,/It offers prewritten answers, not a live conversation/);assert.match(html,/This preview uses prewritten answers, not a live conversation/);assert.doesNotMatch(html,/not a live AI (?:agent|service)/);});

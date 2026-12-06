require('fs').mkdirSync('tests/artifacts',{recursive:true});
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
async function open(file='index.html',width=390,root='.'){
const p=await browser.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.route('https://**/*',r=>r.abort());await p.addInitScript({path:'tests/mock-firebase.js'});
await p.goto('file:///'+path.resolve(root,file).replaceAll('\\','/'));await p.waitForTimeout(150);return {p,errors};}
for(const width of [320,375,390,768,1024,1440]){
 const {p,errors}=await open('index.html',width);await p.waitForSelector('.card[data-id]');
 assert.equal(await p.locator('.cards-grid .card').count(),24);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.locator('.cards-grid .card').first().click();await p.waitForTimeout(300);
 assert(await p.locator('.card-expanded-clone').isVisible());
 assert(await p.evaluate(()=>{const r=document.querySelector('.card-expanded-clone').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}));
 await p.screenshot({path:`tests/artifacts/expandido-${width}.png`});
 await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.locator('#fabAdd').click();assert(await p.locator('#addModal').isVisible());await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.evaluate(()=>scrollTo(0,0));
 await p.screenshot({path:`tests/artifacts/mural-${width}.png`,fullPage:true});
 assert.deepEqual(errors,[]);results.push(`Layout, cartão e formulário: ${width}px`);await p.close();
}
let {p,errors}=await open();
await p.waitForSelector('.card[data-id]');await p.evaluate(()=>window.kept=document.querySelector('[data-id="m000"]'));
await p.locator('.feed-more').click();await p.waitForFunction(()=>document.querySelectorAll('.cards-grid .card').length===48);
await p.evaluate(()=>{testDB.tables.mensagens.unshift({id:'latest',data:{...testDB.tables.mensagens[0].data,createdAt:testDB.stamp(Date.now()),title:'Nova'}});testDB.broadcast();});
assert.equal(await p.locator('.cards-grid .card').count(),49);
assert(await p.evaluate(()=>kept===document.querySelector('[data-id="m000"]')));
await p.locator('.feed-more').click();await p.waitForFunction(()=>document.querySelectorAll('.cards-grid .card').length===66);
assert.equal(await p.locator('.cards-grid .card').evaluateAll(ns=>new Set(ns.map(n=>n.dataset.id)).size),66);
await p.locator('.filter-btn[data-value="saudade"]').click();await p.waitForFunction(()=>document.querySelectorAll('.cards-grid .card').length===16);
assert(await p.locator('.cards-grid .card').evaluateAll(ns=>ns.every(n=>n.dataset.mood==='saudade')));
await p.waitForFunction(()=>document.querySelector('#statEntradas').textContent==='66');
results.push('Paginação 24/48/66, inserção entre páginas, identidade de nós, filtro antigo, total global');
await p.evaluate(()=>testDB.login());await p.locator('#chatOpen').click();await p.waitForSelector('.chat-message');
await p.evaluate(()=>{window.chatNode=document.querySelector('.chat-message');document.querySelector('#chatMessages').scrollTop=30;});
const scroll=await p.locator('#chatMessages').evaluate(n=>n.scrollTop);
await p.evaluate(()=>{testDB.cache(true);testDB.broadcast();});
assert(await p.evaluate(()=>chatNode===document.querySelector('.chat-message')));assert.equal(await p.locator('#chatMessages').evaluate(n=>n.scrollTop),scroll);
await p.evaluate(()=>testDB.failWrite(true));await p.locator('#chatText').fill('Texto preservado');await p.locator('#chatSend').click();await p.waitForTimeout(50);assert.equal(await p.locator('#chatText').inputValue(),'Texto preservado');
await p.locator('#chatClose').click();await p.locator('#chatOpen').click();await p.waitForTimeout(50);assert.equal(await p.locator('.chat-message').count(),0);
await p.evaluate(()=>{testDB.cache(false);testDB.broadcast();});await p.waitForSelector('.chat-message');
await p.locator('#chatSignOut').click();assert.equal(await p.locator('.chat-message').count(),0);
assert.deepEqual(errors,[]);results.push('Chat: nós estáveis, rolagem, falha preserva texto, cache bloqueado antes do servidor, logout limpa dados');await p.close();
({p,errors}=await open('musicas.html'));await p.waitForSelector('.music-history-item');assert.equal(await p.locator('.music-history-item').count(),10);await p.locator('#musicHistoryMore').click();await p.waitForFunction(()=>document.querySelectorAll('.music-history-item').length===20);assert((await p.locator('#musicHistoryCount').textContent()).includes('25'));assert.deepEqual(errors,[]);results.push('Músicas: páginas reais de 10, total 25');await p.close();
fs.writeFileSync('tests/artifacts/test-results.json',JSON.stringify(results,null,2));await browser.close();console.log(results.join('\n'));
})().catch(e=>{console.error(e);process.exit(1)});

(() => {
 const stamp=ms=>({toDate:()=>new Date(ms),toMillis:()=>ms,toJSON:()=>ms});
 const tables={mensagens:[],respostas:[],configuracoes:[],chatPrivado:[]};
 for(let i=0;i<65;i++)tables.mensagens.push({id:'m'+String(i).padStart(3,'0'),data:{createdAt:stamp(Date.UTC(2026,11,6)-i*86400000*7),dateISO:new Date(Date.UTC(2026,11,6)-i*86400000*7).toISOString(),character:['hk','ku','mm'][i%3],mood:['apaixonado','saudade','feliz','animado'][i%4],pinned:i%9===0,title:'Mensagem '+i,message:'Meu amor 💖 '+(i===0?'https://exemplo.com/'+ 'muitolongo'.repeat(80):'Um carinho para você. '.repeat(8)),images:[]}});
 for(let i=0;i<25;i++)tables.configuracoes.push({id:'h'+i,data:{type:'music-history',dateISO:new Date(Date.UTC(2026,11,6)-i*86400000).toISOString(),name:'Música '+i,youtubeUrl:'https://youtu.be/abcdefghijk'}});
 for(let i=0;i<40;i++)tables.chatPrivado.push({id:'c'+i,data:{createdAt:stamp(Date.UTC(2026,11,6)-i*60000),authorId:i%2?'other':'me',text:'Mensagem privada '+i+' '.repeat(1)+'texto '.repeat(20),authorName:'Amor'}});
 const listeners=[];let authCallback,failWrite=false,failRead=false,cache=false,writeCount=0;
 const doc=r=>{const data={...r.data};return {id:r.id,data:()=>data,metadata:{hasPendingWrites:!!r.pending},exists:true};};
 const cmpValue=(a,b)=>{a=a&&a.toMillis?a.toMillis():a instanceof Date?a.getTime():a;b=b&&b.toMillis?b.toMillis():b instanceof Date?b.getTime():b;return a<b?-1:a>b?1:0;};
 class Q {
  constructor(name,filters=[],order=null,cap=null,start=null,end=null){Object.assign(this,{name,filters,order,cap,start,end});}
  copy(p){return Object.assign(new Q(this.name),this,p);}
  where(f,op,v){return this.copy({filters:[...this.filters,[f,op,v]]});}
  orderBy(f,dir='asc'){return this.copy({order:[f,dir]});}
  limit(cap){return this.copy({cap});}
  startAfter(start){return this.copy({start});}
  endAt(end){return this.copy({end});}
  compare(a,b){const k=this.order?cmpValue(a.data[this.order[0]],b.data[this.order[0]])||a.id.localeCompare(b.id):a.id.localeCompare(b.id);return this.order&&this.order[1]==='desc'?-k:k;}
  rows(){let r=tables[this.name].filter(r=>this.filters.every(([f,op,v])=>{const c=cmpValue(r.data[f],v);return op==='=='?c===0:op==='>='?c>=0:op==='<'?c<0:false;}));if(this.order)r=r.filter(r=>r.data[this.order[0]]!==undefined).sort((a,b)=>this.compare(a,b));if(this.start)r=r.filter(r=>this.compare(r,{id:this.start.id,data:this.start.data()})>0);if(this.end)r=r.filter(r=>this.compare(r,{id:this.end.id,data:this.end.data()})<=0);return this.cap?r.slice(0,this.cap):r;}
  snap(previous=[]){const rows=this.rows(),docs=rows.map(doc);const changes=[];for(const old of previous)if(!rows.some(r=>r.id===old.id))changes.push({type:'removed',doc:doc(old)});for(const row of rows){const old=previous.find(r=>r.id===row.id);if(!old||JSON.stringify(old.data)!==JSON.stringify(row.data)||old.pending!==row.pending)changes.push({type:old?'modified':'added',doc:doc(row)});}return {docs,size:docs.length,empty:!docs.length,forEach:cb=>docs.forEach(cb),docChanges:()=>changes,metadata:{fromCache:cache}};}
  get(){return new Promise((resolve,reject)=>setTimeout(()=>failRead?reject(Error('offline')):resolve(this.snap()),15));}
  onSnapshot(...args){const cb=typeof args[0]==='function'?args[0]:args[1];const listener={q:this,cb,previous:[],active:true};listeners.push(listener);setTimeout(()=>emit(listener),0);return ()=>{listener.active=false;};}
  doc(id){const q=this;return {onSnapshot(cb){const r=tables[q.name].find(r=>r.id===id);setTimeout(()=>cb(r?doc(r):{exists:false}),0);return ()=>{};},update(data){if(failWrite)return Promise.reject(Error('write failed'));const r=tables[q.name].find(r=>r.id===id);Object.assign(r.data,data);broadcast();return Promise.resolve();}};}
  add(data){writeCount++;if(failWrite)return Promise.reject(Error('write failed'));tables[this.name].push({id:'new'+writeCount,data:{...data,createdAt:stamp(Date.now())}});broadcast();return Promise.resolve();}
 }
 function emit(l){if(!l.active)return;l.cb(l.q.snap(l.previous));l.previous=l.q.rows().map(r=>({...r,data:{...r.data}}));}
 function broadcast(){listeners.forEach(emit);}
 const auth={currentUser:null,onAuthStateChanged(cb){authCallback=cb;setTimeout(()=>cb(null),0);},signOut(){auth.currentUser=null;authCallback(null);return Promise.resolve();},signInWithPopup(){return Promise.resolve();}};
 const db={collection:n=>new Q(n)};
 const app={options:{projectId:'test',apiKey:'test'}};
 const firebase={apps:[app],initializeApp:()=>app,app:()=>app,firestore:()=>db,auth:()=>auth};
 firebase.firestore.FieldValue={serverTimestamp:()=>stamp(Date.now()),delete:()=>null};
 firebase.auth.GoogleAuthProvider=class{setCustomParameters(){}};
 window.firebase=firebase;
 window.fetch=async(url,opts)=>{const q=JSON.parse(opts.body).structuredAggregationQuery.structuredQuery;const filters=(q.where?.compositeFilter.filters||[]).map(({fieldFilter:f})=>[f.field.fieldPath,{EQUAL:'==',GREATER_THAN_OR_EQUAL:'>=',LESS_THAN:'<'}[f.op],f.value.timestampValue?new Date(f.value.timestampValue):f.value.booleanValue??f.value.stringValue]);return {ok:true,json:async()=>[{result:{aggregateFields:{total:{integerValue:String(new Q(q.from[0].collectionId,filters).rows().length)}}}}]};};
 window.testDB={tables,stamp,broadcast,login(){auth.currentUser={uid:'me',email:'teste@example.com',getIdToken:async()=>'test'};authCallback(auth.currentUser);},cache(v){cache=v;},failWrite(v){failWrite=v;},failRead(v){failRead=v;},writes:()=>writeCount,listeners:()=>listeners.filter(l=>l.active).length};
})();

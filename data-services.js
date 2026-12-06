(function () {
  'use strict';
  // REST aggregation uses the same Firebase ID token and Firestore rules as compat.
  // It transfers counts, never message bodies or inline images.
  async function count(collection, filters) {
    var app = firebase.app(), headers = {'Content-Type': 'application/json'};
    var user = typeof firebase.auth === 'function' ? firebase.auth().currentUser : null;
    if (user) headers.Authorization = 'Bearer ' + await user.getIdToken();
    var query = {from: [{collectionId: collection}]};
    if (filters && filters.length) query.where = {compositeFilter: {op: 'AND', filters: filters.map(function(f) {
      var value = f[2] instanceof Date ? {timestampValue:f[2].toISOString()} : typeof f[2] === 'boolean' ? {booleanValue:f[2]} : {stringValue:f[2]};
      return {fieldFilter:{field:{fieldPath:f[0]},op:f[1],value:value}};
    })}};
    var response = await fetch('https://firestore.googleapis.com/v1/projects/' + app.options.projectId + '/databases/(default)/documents:runAggregationQuery?key=' + app.options.apiKey, {
      method:'POST',headers:headers,body:JSON.stringify({structuredAggregationQuery:{structuredQuery:query,aggregations:[{alias:'total',count:{}}]}})
    });
    if (!response.ok) throw new Error('Contagem indisponível ('+response.status+')');
    var result = await response.json();
    return Number(result[0].result.aggregateFields.total.integerValue || 0);
  }
  // Fixed cursor intervals avoid the moving-limit eviction problem. Each page
  // listens to (previous boundary, last document], with an unbounded newest edge.
  function Feed(options) {
    this.options=options; this.stops=[]; this.rows=new Map(); this.epoch=0; this.pages=[];
    this.ready=false; this.busy=false; this.done=false; this.key=null;
  }
  Feed.prototype.stop=function(){this.epoch++;this.stops.forEach(function(stop){stop();});this.stops=[];this.busy=false;};
  Feed.prototype.setFilters=function(filters){
    var key=JSON.stringify(filters);
    if(key===this.key)return;
    this.stop();this.key=key;this.filters=Object.assign({},filters);this.rows.clear();this.pages=[];this.cursor=null;this.ready=false;this.done=false;this.failed=false;
    this.options.reset();this.more();
  };
  Feed.prototype.more=async function(){
    if(this.failed){this.failed=false;this.key=null;this.setFilters(this.filters);return;}
    if(this.busy||this.done)return;
    var self=this, epoch=this.epoch;this.busy=true;this.options.status('Carregando com carinho…',true);
    try {
      var base=this.options.query(this.filters), range=this.cursor?base.startAfter(this.cursor):base;
      var page=await range.limit(this.options.size||24).get({source:'server'});
      if(epoch!==this.epoch)return;
      var last=page.docs[page.docs.length-1];
      this.done=page.size<(this.options.size||24);
      // Tail stays open only once we have reached the end; this also handles an empty collection.
      var live=this.done?range:range.endAt(last);
      await new Promise(function(resolve,reject){
        var first=true, pageRows=new Map();
        self.pages.push(pageRows);
        var stop=live.onSnapshot(function(snapshot){
          if(epoch!==self.epoch)return;
          var dirty=new Set();
          snapshot.docChanges().forEach(function(change){
            dirty.add(change.doc.id);
            if(change.type==='removed')pageRows.delete(change.doc.id);
            else pageRows.set(change.doc.id,change.doc);
          });
          var changes=[];
          dirty.forEach(function(id){
            var next=pageRows.get(id),old=self.rows.get(id);
            if(!next)self.pages.forEach(function(rows){if(rows.has(id))next=rows.get(id);});
            if(!next){if(old)changes.push({type:'removed',doc:old});self.rows.delete(id);}
            else {if(!old||JSON.stringify(old.data())!==JSON.stringify(next.data()))changes.push({type:old?'modified':'added',doc:next});self.rows.set(id,next);}
          });
          self.ready=true;
          if(first||changes.length)self.options.render(Array.from(self.rows.values()),changes);
          if(first){first=false;resolve();}
        },function(error){
          if(epoch!==self.epoch)return;
          self.failed=true;self.done=false;self.options.button.hidden=false;
          if(first){first=false;reject(error);}else self.options.status('Não foi possível atualizar. Tente novamente.',false,true);
        });
        self.stops.push(stop);
      });
      if(last)this.cursor=last;
      if(epoch===this.epoch)this.options.status(this.rows.size?'':'Ainda não há mensagens por aqui 💌',false);
    }catch(error){if(epoch===this.epoch){this.done=false;this.options.status('Não foi possível carregar. Toque para tentar novamente.',false,true);console.error(error);}}
    finally{if(epoch===this.epoch){this.busy=false;this.options.button.disabled=false;this.options.button.hidden=this.done;}}
  };
  window.MuralData={count:count,Feed:Feed};
})();

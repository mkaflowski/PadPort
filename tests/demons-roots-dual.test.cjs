// Demons Roots (MV) dual-screen profile: read-only adapter (backlog + parties) and lower-screen panel.
//   node --test tests/demons-roots-dual.test.cjs
//   DEMONS_ROOTS_GAME="E:\Programy\DepotDownloaderMod\Demons Roots" node --test tests/demons-roots-dual.test.cjs
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assets=path.join(__dirname,'../app/src/main/assets');
const adapter=fs.readFileSync(path.join(assets,'demons-roots-dual.js'),'utf8');

// Saba_BackLog's Game_BackLog (max 100 lines) and the parts of Saba_Tachie the adapter relies on.
const BACKLOG=`var Saba={BackLog:{$gameBackLog:{logList:[],addLog(name,message){this.logList.push({name,message});if(this.logList.length>=100)this.logList.shift();}}}};`;
function game(profile='demons-roots'){
    let control={active:true,epoch:3,commands:[]},state=null,snapshots=0;
    const actor=(id,name,face,extra={})=>({actorId:()=>id,name:()=>name,level:5,hp:30,mhp:40,mp:4,mmp:10,isDead:()=>false,
        faceName:()=>face,faceIndex:()=>0,states:()=>[],equips:()=>[{name:'Knife',iconIndex:0},null],...extra});
    const actors={1:actor(1,'Kalinka','karin'),2:actor(2,'Ange','anju'),3:actor(3,'Sarasa','sara'),99:actor(99,'Treasure Hunter','')};
    const party=ids=>({ids,battleMembers(){return this.ids.slice(0,2).map(i=>actors[i]);},allMembers(){return this.ids.map(i=>actors[i]);},gold:()=>120});
    class Scene_Map{} class Scene_Battle{} class Scene_Title{}
    const message={text:'',face:'',hasText(){return !!this.text;},allText(){return this.text;},faceName(){return this.face;},faceIndex:()=>0};
    const sandbox={console,Scene_Map,Scene_Battle,Scene_Title,__PADPORT_CONFIG__:{dualScreenProfile:profile},
        setInterval(){},clearInterval(){},addEventListener(){},location:{href:'https://g1.padport.local/index.html'},
        document:{styleSheets:[],createElement(){throw new Error('no canvas in test')}},
        // MV converts \\N[n] and turns the remaining backslashes into ESC, like Window_Base.
        Window_Base:{prototype:{convertEscapeCharacters(t){return t.replace(/\\N\[(\d+)\]/gi,(_,n)=>actors[n]?actors[n].name():'').replace(/\\/g,'\x1b');}}},
        $dataSystem:{gameTitle:'Demons Roots'},$gameMap:{displayName:()=>'Bohelos'},$gameMessage:message,
        $gameTemp:{tachieName:null,tachieActorId:0},$gameActors:{actor:id=>actors[id]},
        $gameParty:party([1,2,3]),$gameSystem:{},TextManager:{hpA:'HP',mpA:'MP',levelA:'Lv',currencyUnit:'G'},
        SceneManager:{_scene:new Scene_Map()},
        PadPortHost:{dualPoll:()=>JSON.stringify(control),dualSnapshot:s=>{state=JSON.parse(s);snapshots++;},log(){}}};
    sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(BACKLOG+adapter,sandbox);
    // What Window_TachieMessage.startMessage does in this game (backLogMode 2).
    const say=(name,actorId,text)=>{sandbox.$gameTemp.tachieName=name;sandbox.$gameTemp.tachieActorId=actorId;message.text=text;
        sandbox.Saba.BackLog.$gameBackLog.addLog(name,text);};
    return {sandbox,actors,party,message,say,tick:()=>sandbox.DemonsRootsDual.tick(),get state(){return state},get snapshots(){return snapshots},
        setControl:c=>{control=c}};
}
test('no adapter for other games',()=>{
    assert.equal(game('fear-and-hunger').sandbox.DemonsRootsDual,undefined);
    assert.equal(game('').sandbox.DemonsRootsDual,undefined);
});
test('dialogue lines come from the backlog with resolved names, flowing text and the speaker',async()=>{
    const t=game();await t.tick();
    t.say('\\N[1]',1,'How are you bored already? You were laughing so much \njust a second ago...');
    t.say('Storyteller Old Lady',99,'Grrrr... There is no reason to fear demons.');
    t.say(null,1,'\\{Once upon a time,');
    t.message.text='';await t.tick();
    const log=t.state.log;
    assert.equal(log.length,3);
    assert.equal(log[0].name,'Kalinka');
    assert.equal(log[0].text,'How are you bored already? You were laughing so much just a second ago...','hand-wrapped line flows on');
    assert.equal(log[1].name,'Storyteller Old Lady');
    assert.equal(log[2].name,'');assert.equal(log[2].text,'Once upon a time,','control codes removed');
    assert.ok(log[0].id<log[1].id&&log[1].id<log[2].id,'stable increasing ids');
    assert.equal(t.state.speaking,0,'no message open');
});
test('an NPC name written as the first line ("Girl:") becomes the speaker',async()=>{
    const t=game();await t.tick();
    t.say(null,1,'Girl:\nKyahahahaha! Poop! Poop!');
    t.say(null,1,'Note: this stays narration.');
    t.say(null,1,'A long sentence that only happens to end with a colon:\nand goes on');
    await t.tick();
    const [girl,note,long]=t.state.log;
    assert.equal(girl.name,'Girl');assert.equal(girl.text,'Kyahahahaha! Poop! Poop!');assert.equal(girl.portrait,'','no actor face for the NPC');
    assert.equal(note.name,'','a colon inside the line is not a name');
    assert.equal(long.name,'','too long to be a name');
});
test('a portrait only for the actor who speaks, never for narration or other NPCs',async()=>{
    const t=game();t.sandbox.$gameParty=t.party([99]);await t.tick();   // party without faces: only lines load faces
    const seen=[];t.sandbox.ImageManager={loadFace:n=>{seen.push(n);return {isReady:()=>false};},loadSystem:()=>({isReady:()=>false})};
    t.say('\\N[2]',2,'Kyaaah!');await t.tick();assert.deepEqual(seen,['anju'],'Ange speaking loads her face');
    seen.length=0;t.say('Storyteller Old Lady',2,'Ahem.');t.say(null,2,'The wind blew.');await t.tick();
    assert.deepEqual(seen,['anju'],'the stale tachie actor id gives no face to the NPC or the narration');
    seen.length=0;t.message.face='Evil';t.say('Demon',0,'Grr');await t.tick();
    assert.ok(seen.includes('Evil'),'a message face is used when the message has one');
});
test('the open message is marked as speaking',async()=>{
    const t=game();await t.tick();t.say('\\N[1]',1,'Hi');await t.tick();
    assert.equal(t.state.speaking,t.state.log[0].id);
});
test('title hides the previous playthrough; new lines show again',async()=>{
    const t=game();await t.tick();t.say('\\N[1]',1,'Old line');await t.tick();assert.equal(t.state.log.length,1);
    t.sandbox.SceneManager._scene=new t.sandbox.Scene_Title();await t.tick();
    assert.equal(t.state.mode,'waiting');assert.equal(t.state.log.length,0);assert.equal(t.state.party.length,0);
    t.sandbox.SceneManager._scene=new t.sandbox.Scene_Map();t.message.text='';await t.tick();assert.equal(t.state.log.length,0,'old line stays hidden');
    t.say('\\N[2]',2,'New line');await t.tick();assert.deepEqual(t.state.log.map(l=>l.text),['New line']);
});
test('old lines are hidden at the title even while the lower screen is off',async()=>{
    const t=game();t.say('\\N[1]',1,'Before');
    t.setControl({active:false,epoch:3,commands:[]});t.sandbox.SceneManager._scene=new t.sandbox.Scene_Title();await t.tick();
    t.setControl({active:true,epoch:4,commands:[]});t.sandbox.SceneManager._scene=new t.sandbox.Scene_Map();await t.tick();
    assert.equal(t.state.log.length,0);
});
test('party: battle members as cards, reserve and the other ParallelParty groups as chips',async()=>{
    const t=game();
    t.sandbox.$gameSystem._parties={_partyId:0,_data:[t.sandbox.$gameParty,undefined,t.party([99])]};
    await t.tick();const s=t.state;
    assert.deepEqual(s.party.map(a=>a.name),['Kalinka','Ange']);assert.equal(s.party[0].level,5);
    assert.deepEqual(s.party[0].equipment.map(e=>e.name),['Knife']);
    assert.deepEqual(s.reserve.map(a=>a.name),['Sarasa']);
    assert.deepEqual(s.others.map(g=>[g.id,g.members.map(a=>a.name)]),[[2,['Treasure Hunter']]]);
    assert.equal(s.gold,120);assert.equal(s.currency,'G');assert.equal(s.map,'Bohelos');assert.equal(s.levelLabel,'Lv');
});
test('battle mode, unchanged state is not resent, inactive display and new epoch',async()=>{
    const t=game();t.sandbox.SceneManager._scene=new t.sandbox.Scene_Battle();await t.tick();assert.equal(t.state.mode,'battle');
    await t.tick();assert.equal(t.snapshots,1);
    t.actors[1].hp=3;await t.tick();assert.equal(t.snapshots,2);assert.equal(t.state.party[0].hp,3);
    t.setControl({active:false,epoch:4,commands:[{action:'inventory',epoch:4}]});await t.tick();assert.equal(t.snapshots,2);
    t.setControl({active:true,epoch:5,commands:[]});await t.tick();assert.equal(t.snapshots,3);assert.equal(t.state.epoch,5);
});

// --- Panel -----------------------------------------------------------------------------------
class Element{
    constructor(tag){this.tag=tag;this.children=[];this._text='';this.hidden=false;this.parentNode=null;this.attributes=new Map();this.className='';
        this.scrollTop=0;this.scrollHeight=0;this.clientHeight=0;}
    set textContent(v){this.replaceChildren();this._text=String(v);}get textContent(){return this._text+this.children.map(c=>c.textContent||'').join('');}
    append(...n){for(const x of n)this.insertBefore(x,null);}
    replaceChildren(...n){for(const o of this.children)o.parentNode=null;this.children=[];this._text='';this.append(...n);}
    insertBefore(n,b){if(n===b)return;n.remove();const i=b?this.children.indexOf(b):this.children.length;this.children.splice(i,0,n);n.parentNode=this;}
    remove(){if(this.parentNode){const s=this.parentNode.children;s.splice(s.indexOf(this),1);this.parentNode=null;}}
    setAttribute(k,v){this.attributes.set(k,String(v));}getAttribute(k){return this.attributes.get(k);}
}
function panel(){
    const elements={};let ready=0;const images=[];
    const context={console,__PADPORT_CONFIG__:{language:'pl'},
        document:{documentElement:{},createElement:t=>{const e=new Element(t);if(t==='img')images.push(e);return e;},getElementById:id=>elements[id]||(elements[id]=new Element('div'))},
        GameCompanionHost:{ready:()=>ready++,command(){throw new Error('read-only panel sent a command')}}};
    context.window=context;vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(assets,'ui-strings.js'),'utf8'),context);
    vm.runInContext(fs.readFileSync(path.join(assets,'demons-roots-panel.js'),'utf8'),context);
    const tab=id=>elements.tabs.children[id==='log'?0:1];
    return {elements,images,tab,ready:()=>ready,update:d=>context.GameCompanionPanel.update(d)};
}
const PNG='data:image/png;base64,iVBORw0KGgo=';
const member=(id,name,hp=30)=>({id,name,level:5,hp,mhp:40,mp:4,mmp:10,portrait:'face:'+name,states:[],equipment:[{name:'Nóż',icon:''}]});
const base=(extra={})=>({epoch:1,mode:'map',scene:1,title:'Demons Roots',map:'Bohelos',gold:120,currency:'G',levelLabel:'Lv',hpLabel:'HP',mpLabel:'MP',
    images:{'face:Kalinka':PNG},party:[member(1,'Kalinka')],reserve:[],others:[],log:[],speaking:0,...extra});
test('panel: dialogue tab first, lines keep their rows, speaker and narration styles',()=>{
    const p=panel();assert.equal(p.ready(),1);
    assert.equal(p.tab('log').textContent,'Dialogi');assert.equal(p.tab('party').textContent,'Drużyna');
    p.update(base({log:[{id:1,name:'Kalinka',text:'Cześć',portrait:'face:Kalinka'},{id:2,name:'',text:'Wiał wiatr.',portrait:''}],speaking:2}));
    assert.equal(p.elements.logView.hidden,false);assert.equal(p.elements.partyView.hidden,true);
    const log=p.elements.log,row=log.children[0];
    assert.match(row.textContent,/Kalinka.*Cześć/);assert.match(log.children[1].className,/narration/);assert.match(log.children[1].className,/current/);
    assert.equal(row.children[0].children.length,1,'speaker face shown');assert.equal(row.children[0].hidden,false);
    p.update(base({log:[{id:1,name:'Kalinka',text:'Cześć',portrait:'face:Kalinka'},{id:2,name:'',text:'Wiał wiatr.',portrait:''},{id:3,name:'Ange',text:'Hej',portrait:''}]}));
    assert.equal(log.children[0],row,'existing row reused');assert.equal(log.children.length,3);
    assert.equal(row.children[0].children[0].srcWrites??1,1,'face not reloaded');
    p.update(base({log:[{id:3,name:'Ange',text:'Hej',portrait:''}]}));assert.equal(log.children.length,1,'lines shifted out of the backlog are removed');
    assert.equal(p.elements.empty.hidden,true);
});
test('panel: follows new lines at the end, offers a jump when the player scrolled up',()=>{
    const p=panel(),v=p.elements.logView;
    const lines=n=>Array.from({length:n},(_,i)=>({id:i+1,name:'',text:'linia '+(i+1),portrait:''}));
    v.scrollHeight=1000;v.clientHeight=300;p.update(base({log:lines(3)}));assert.equal(v.scrollTop,1000,'first lines scroll to the end');
    // Measured before the new row is added (old height 1000), then the view follows.
    v.scrollTop=700;p.update(base({log:lines(4)}));assert.equal(v.scrollTop,1000,'at the end: follow');
    v.scrollHeight=1200;v.scrollTop=100;p.update(base({log:lines(5)}));assert.equal(v.scrollTop,100,'reading back: stay');
    assert.equal(p.elements.latest.hidden,false);
    p.update(base({log:lines(5),gold:121}));assert.equal(v.scrollTop,100,'other refreshes do not scroll');
    v.scrollHeight=1400;p.elements.latest.onclick();assert.equal(v.scrollTop,1400);assert.equal(p.elements.latest.hidden,true);
});
test('panel: battle brings the party forward and returns; a chosen tab is respected',()=>{
    const p=panel();p.update(base());
    p.update(base({mode:'battle',scene:2}));assert.equal(p.elements.partyView.hidden,false);
    p.update(base({mode:'map',scene:3}));assert.equal(p.elements.logView.hidden,false,'back to the dialogue');
    p.update(base({mode:'battle',scene:4}));p.tab('party').onclick();
    p.update(base({mode:'map',scene:5}));assert.equal(p.elements.partyView.hidden,false,'player chose the party during battle');
    p.tab('log').onclick();p.update(base());assert.equal(p.elements.logView.hidden,false);
});
test('panel: cards are stable, HP drops in one battle shake, reserve and other parties as chips',async()=>{
    const p=panel();p.update(base({reserve:[{id:3,name:'Sarasa',hp:10,mhp:20,portrait:''}],others:[{id:2,members:[{id:99,name:'Łowca',hp:5,mhp:5,portrait:''}]}]}));
    const card=p.elements.party.children[0];
    assert.match(card.textContent,/Kalinka/);assert.match(card.textContent,/Lv 5/);assert.match(card.textContent,/HP30 \/ 40/);assert.match(card.textContent,/Nóż/);
    assert.match(p.elements.reserve.textContent,/Sarasa/);assert.equal(p.elements.reserveBox.hidden,false);
    assert.match(p.elements.others.textContent,/Łowca/);assert.equal(p.elements.othersBox.hidden,false);
    assert.equal(p.elements.reserveTitle.textContent,'Rezerwa');assert.equal(p.elements.othersTitle.textContent,'Pozostałe drużyny');
    const portrait=p.images.find(i=>i.onload);portrait.naturalWidth=1;await portrait.onload();
    const before=p.images.filter(i=>i.onload).length,hits=[];
    card.animate=(f,o)=>{const a={o,cancel(){}};hits.push(a);return a;};
    p.update(base({mode:'battle',scene:7}));p.update(base({mode:'battle',scene:7,party:[member(1,'Kalinka',12)]}));
    assert.equal(p.elements.party.children[0],card);assert.equal(hits.length,1);
    assert.equal(p.images.filter(i=>i.onload).length,before,'HP change does not reload the portrait');
    p.update(base({mode:'battle',scene:8,party:[member(1,'Kalinka',2)]}));assert.equal(hits.length,1,'a new battle does not shake');
    p.update(base({reserve:[],others:[]}));assert.equal(p.elements.reserveBox.hidden,true);assert.equal(p.elements.others.children.length,0);
});
test('panel: waiting screen clears everything of the previous playthrough',()=>{
    const p=panel();p.update(base({log:[{id:1,name:'Kalinka',text:'Cześć',portrait:''}],reserve:[{id:3,name:'Sarasa',hp:1,mhp:1,portrait:''}]}));
    p.update({epoch:1,mode:'waiting',title:'Demons Roots'});
    assert.equal(p.elements.log.children.length,0);assert.equal(p.elements.party.children.length,0);assert.equal(p.elements.reserve.children.length,0);
    assert.equal(p.elements.waiting.hidden,false);assert.equal(p.elements.tabs.hidden,true);
    assert.equal(p.elements.logView.hidden,true);assert.equal(p.elements.partyView.hidden,true);
    assert.equal(p.elements.mapName.textContent,'');
});

const GAME=process.env.DEMONS_ROOTS_GAME;
test('real game: backlog, tachie and parallel-party code match the adapter',{skip:!GAME},()=>{
    const www=fs.existsSync(path.join(GAME,'www'))?path.join(GAME,'www'):GAME;
    const plugin=f=>fs.readFileSync(path.join(www,'js/plugins',f),'utf8');
    const plugins=fs.readFileSync(path.join(www,'js/plugins.js'),'utf8');
    for(const name of ['Saba_BackLog','Saba_Tachie','ParallelParty'])assert.match(plugins,new RegExp('"name":"'+name+'","status":true'));
    assert.match(plugins,/"backLogMode":"2"/,'every message is logged');
    assert.match(plugin('Saba_BackLog.js'),/this\.logList\.push\(new Game_TalkLog\(name, message\)\)/);
    assert.match(plugin('Saba_BackLog.js'),/BackLog\.\$gameBackLog = new Game_BackLog\(\)/);
    assert.match(plugin('Saba_Tachie.js'),/Tachie\.backLogMode == 2\) \{\s*Saba\.BackLog\.\$gameBackLog\.addLog\(\$gameTemp\.tachieName, \$gameMessage\.allText\(\)\)/);
    assert.match(plugin('Saba_Tachie.js'),/\$gameTemp\.tachieActorId = actorId;/);
    assert.match(plugin('ParallelParty.js'),/this\._data\s+= \[\$gameParty\];\s*this\._partyId = 0;/);
    assert.match(plugin('ParallelParty.js'),/Game_System\.prototype\.changeParty[\s\S]*this\._parties = new Game_Parties\(\)/);
    const system=JSON.parse(fs.readFileSync(path.join(www,'data/System.json'),'utf8'));assert.equal(system.gameTitle,'Demons Roots');
});

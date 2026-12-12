/* 曹冲称象 · 三维粘土舞台。动画片和游戏共用：同一套角色、布景、灯光。
   用法：var stage=CLAY.create(canvas,{shadow:2048}); stage.apply(P,t); stage.render();
   P 是一格画面的“摆法”（大象在哪、船沉多深、谁举着手……），由动画片或游戏给出。 */
(function(){
'use strict';
var T=THREE;
var K={BANKY:.42,BOATX:2.3,RIM:.80,D:.38,DECK:-.14,HOME:-3.3,HOME2:-4.1,DECKX:2.15,PLANK0:-1.75,PLANK1:-.45,CCX:-4.5,CCZ:3.5,
  SCALE:[-1.6,-.2],BASKET:[-.98,.98,-.2],RAD:{1000:.36,600:.33,500:.29,200:.22,100:.17}};
K.MARKY=-(K.RIM-K.D);

/* ---------- 噪声与“手捏”变形 ---------- */
function h3(x,y,z){var s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y,z){var xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
  function L(a,b,t){return a+(b-a)*t}
  return L(L(L(h3(xi,yi,zi),h3(xi+1,yi,zi),u),L(h3(xi,yi+1,zi),h3(xi+1,yi+1,zi),u),v),L(L(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),L(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v),w)-.5}
function fbm(x,y,z){return vn(x,y,z)+.5*vn(x*2.1,y*2.1,z*2.1)+.25*vn(x*4.3,y*4.3,z*4.3)}
function hash(n){var x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
var seedN=1;
function weld(g){var p=g.attributes.position,n=g.attributes.normal,m={},i,k,a;
  for(i=0;i<p.count;i++){k=Math.round(p.getX(i)*400)+','+Math.round(p.getY(i)*400)+','+Math.round(p.getZ(i)*400);a=m[k]||(m[k]=[0,0,0,[]]);a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);a[3].push(i)}
  for(k in m){a=m[k];var l=Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1;for(i=0;i<a[3].length;i++)n.setXYZ(a[3][i],a[0]/l,a[1]/l,a[2]/l)}}
function lump(g,amp,freq){var p=g.attributes.position,n=g.attributes.normal,s=(seedN++)*17.3,i;
  for(i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=amp*fbm(x*freq+s,y*freq+s,z*freq+s);p.setXYZ(i,x+n.getX(i)*d,y+n.getY(i)*d,z+n.getZ(i)*d)}
  g.computeVertexNormals();weld(g);return g}

/* ---------- 粘土表面：指纹、压痕、颗粒 ---------- */
var HT=null;
function clayHeight(){var c=document.createElement('canvas');c.width=c.height=1024;var x=c.getContext('2d'),i,r;
  x.fillStyle='#808080';x.fillRect(0,0,1024,1024);
  for(i=0;i<70;i++){var cx=hash(i)*1024,cy=hash(i+99)*1024,R=40+hash(i+7)*90,rot=hash(i+33)*6.28,sq=.55+hash(i+51)*.3;
    [-1024,0,1024].forEach(function(ox){[-1024,0,1024].forEach(function(oy){x.save();x.translate(cx+ox,cy+oy);x.rotate(rot);x.scale(1,sq);
      var g=x.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,'rgba(60,60,60,.35)');g.addColorStop(.7,'rgba(110,110,110,.15)');g.addColorStop(1,'rgba(128,128,128,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill();
      x.lineWidth=2.2;for(r=5;r<R*.9;r+=6){x.strokeStyle='rgba(235,235,235,'+(.22*(1-r/R))+')';x.beginPath();x.ellipse(0,R*.15,r,r*1.15,0,Math.PI*1.05,Math.PI*1.95);x.stroke()}
      x.restore()})})}
  for(i=0;i<260;i++){x.strokeStyle='rgba('+(hash(i+500)<.5?'40,40,40':'220,220,220')+',.18)';x.lineWidth=1+hash(i+600)*2.5;x.beginPath();var a=hash(i+700)*1024,b=hash(i+800)*1024,t=hash(i+900)*6.28,l=10+hash(i+950)*50;x.moveTo(a,b);x.quadraticCurveTo(a+Math.cos(t)*l*.5+6,b+Math.sin(t)*l*.5-6,a+Math.cos(t)*l,b+Math.sin(t)*l);x.stroke()}
  var d=x.getImageData(0,0,1024,1024);for(i=0;i<d.data.length;i+=4){var n=(Math.random()-.5)*14;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}x.putImageData(d,0,0);
  return c}
var matCache={};
function lin(c){return new T.Color(c).convertSRGBToLinear()}
function clay(color,o){o=o||{};var key=color+'|'+(o.rep||2)+'|'+(o.bump==null?'d':o.bump)+'|'+(o.k||'');if(matCache[key]&&!o.m)return matCache[key];
  var t=new T.CanvasTexture(HT);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.repeat.set(o.rep||2,o.rep||2);
  var p={color:lin(color),roughness:.66,metalness:0,bumpMap:t,bumpScale:(o.bump==null?.022:o.bump)*2.6,clearcoat:.12,clearcoatRoughness:.55,envMapIntensity:.9};
  if(o.m)for(var k in o.m)p[k]=o.m[k];
  var m=new T.MeshPhysicalMaterial(p);if(!o.m)matCache[key]=m;return m}

/* ---------- 基本形体 ---------- */
function M(g,mat,x,y,z){var m=new T.Mesh(g,mat);m.position.set(x||0,y||0,z||0);m.castShadow=m.receiveShadow=true;return m}
function ball(rx,ry,rz,amp,freq){ry=ry==null?rx:ry;rz=rz==null?rx:rz;var big=Math.max(rx,ry,rz),ws=big>.5?64:big>.15?36:20,g=new T.SphereGeometry(1,ws,Math.round(ws*.66));g.scale(rx,ry,rz);g.computeVertexNormals();return lump(g,amp==null?.03:amp,freq||2.2)}
function lathe(pts,amp,freq){var g=new T.LatheGeometry(pts.map(function(p){return new T.Vector2(p[0],p[1])}),48);g.computeVertexNormals();return lump(g,amp==null?.02:amp,freq||3)}
function capsule(r,h,amp){var pts=[],i,a;for(i=0;i<=8;i++){a=-Math.PI/2+i/8*Math.PI/2;pts.push([Math.cos(a)*r+.0001,Math.sin(a)*r])}for(i=0;i<=8;i++){a=i/8*Math.PI/2;pts.push([Math.cos(a)*r+.0001,h+Math.sin(a)*r])}return lathe(pts,amp==null?.02:amp,3)}
function tubeGeo(points,r0,r1,amp,seg){seg=seg||40;var curve=new T.CatmullRomCurve3(points.map(function(p){return new T.Vector3(p[0],p[1],p[2])})),fr=curve.computeFrenetFrames(seg,false),pos=[],idx=[],uv=[],RS=16,i,j;
  for(i=0;i<=seg;i++){var t=i/seg,c=curve.getPointAt(t),r=r0+(r1-r0)*t,N=fr.normals[i],B=fr.binormals[i];
    for(j=0;j<=RS;j++){var a=j/RS*6.2832,cx=Math.cos(a)*r,sy=Math.sin(a)*r;pos.push(c.x+N.x*cx+B.x*sy,c.y+N.y*cx+B.y*sy,c.z+N.z*cx+B.z*sy);uv.push(j/RS,t*3)}}
  for(i=0;i<seg;i++)for(j=0;j<RS;j++){var p=i*(RS+1)+j,q=p+RS+1;idx.push(p,q,p+1,q,q+1,p+1)}
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  return {g:lump(g,amp==null?.012:amp,3),a:curve.getPointAt(0),b:curve.getPointAt(1)}}
function tube(points,r0,r1,mat,caps,amp){var t=tubeGeo(points,r0,r1,amp),G=new T.Group();G.add(M(t.g,mat));
  if(caps!==false){G.add(M(ball(r0*1.02,null,null,.006),mat,t.a.x,t.a.y,t.a.z));G.add(M(ball(r1*1.02,null,null,.006),mat,t.b.x,t.b.y,t.b.z))}return G}
function ring(fn,n,r,mat){var p=[],i;for(i=0;i<=n;i++)p.push(fn(i/n*6.2832));return tube(p,r,r,mat,false)}

var C={ele:'#8fa6c4',eleD:'#7a91b0',pink:'#eba7a0',red:'#d94a36',yellow:'#f2b63a',green:'#63ad5e',skin:'#f3c69a',black:'#27221f',white:'#f6efe2',wood:'#a8672f',woodL:'#c98a45',woodD:'#6b4423',water:'#2f7fc9',grass:'#86c25a',blue:'#4a7cc4',purple:'#8562b8',stone:'#8f8c88',tear:'#63bdf0'};
var eyeMat;

/* ---------- 大象（可动：四条腿、头、分节的鼻子、耳朵、眉毛、眼皮、下巴） ---------- */
var TRUNK_REST=[.75,-.05,-.2,-.25,-.15,.1,.45,.6,.5],TRUNK_LIFT=[1.5,.3,.3,.25,.2,.2,.3,.4,.4];
function elephant(){var G=new T.Group(),m=clay(C.ele,{rep:3}),md=clay(C.eleD),R={legs:[],ears:[],segs:[],eyes:[],brows:[]},i;
  var body=new T.Group();G.add(body);R.body=body;
  body.add(M(ball(1.3,.98,.9,.09,1.5),m,0,1.3,0));
  [[.72,.5],[-.74,-.5],[.72,-.5],[-.74,.5]].forEach(function(p){var hip=new T.Group();hip.position.set(p[0],1.02,p[1]);hip.add(M(capsule(.3,.74,.025),p[1]<0?md:m,0,-.72,0));hip.add(M(ball(.34,.1,.34,.012),md,0,-.96,0));
    for(var k=-1;k<=1;k++){var toe=M(ball(.075,.06,.05,.004),clay(C.white,{bump:.008}),.27,-.95,k*.13);toe.rotation.y=-k*.5;hip.add(toe)}
    G.add(hip);R.legs.push(hip)});
  var head=new T.Group();head.position.set(1.42,1.78,0);body.add(head);R.head=head;
  head.add(M(ball(.76,.72,.7,.06,1.8),m));
  var orn=M(ball(.3,.1,.36,.012),clay(C.red),.26,.62,0);orn.rotation.z=-.42;head.add(orn);head.add(M(ball(.1,.1,.1,.004),clay(C.yellow,{bump:.008}),.44,.6,0));
  head.add(M(ball(.17,.1,.16,.006),clay('#6e211b',{bump:.002}),.3,-.5,0));
  R.jaw=M(ball(.24,.14,.22,.012),md,.3,-.52,0);head.add(R.jaw);
  var par=new T.Group();par.position.set(.52,-.12,0);head.add(par);
  for(i=0;i<9;i++){var sg=new T.Group();sg.position.set(0,i?-.17:0,0);par.add(sg);var r=.27-(.27-.115)*i/8;sg.add(M(ball(r,r*1.05,r,.012,3),m));R.segs.push(sg);par=sg}
  [1,-1].forEach(function(s){var ear=new T.Group();ear.position.set(-.18,.14,s*.58);ear.rotation.set(s*-.25,s*.55,0);
    ear.add(M(ball(.6,.68,.1,.035,2),m,-.1,0,s*.1));ear.add(M(ball(.42,.49,.06,.02,2),clay(C.pink,{bump:.012}),-.08,-.02,s*.17));head.add(ear);R.ears.push(ear);
    var eg=new T.Group();eg.position.set(.5,.2,s*.36);eg.add(M(ball(.14,.15,.1,.004),clay(C.white,{bump:.004})));eg.add(M(new T.SphereGeometry(.08,20,14),eyeMat,.085,0,s*.04));head.add(eg);R.eyes.push(eg);
    head.add(M(ball(.13,.1,.03,.008),clay(C.pink,{bump:.008}),.5,-.07,s*.54));
    head.add(tube([[.45,-.38,s*.3],[.75,-.5,s*.36],[.98,-.42,s*.38],[1.1,-.22,s*.36]],.085,.04,clay(C.white,{bump:.008})));
    var bg=new T.Group();bg.position.set(.53,.44,s*.38);bg.add(tube([[-.13,-.02,s*.03],[0,.03,0],[.13,-.02,-s*.06]],.03,.024,clay(C.black,{bump:.004}),false));bg.userData.y=.44;head.add(bg);R.brows.push(bg)});
  var tears=new T.Group();[1,-1].forEach(function(s){tears.add(M(ball(.07,.11,.07,.004),clay(C.tear,{bump:.004,k:'drop',m:{roughness:.15,clearcoat:1}}),.62,.02,s*.44))});head.add(tears);R.tears=tears;
  var tail=new T.Group();tail.position.set(-1.22,1.55,0);tail.add(tube([[0,0,0],[-.28,-.15,0],[-.38,-.55,.05],[-.33,-.75,.1]],.07,.05,md));tail.add(M(ball(.1,.14,.1,.02),clay(C.black),-.33,-.83,.1));body.add(tail);R.tail=tail;
  var bg2=new T.SphereGeometry(1,48,24,0,Math.PI*2,0,1.42);bg2.scale(1,1.03,.96);bg2.computeVertexNormals();
  var bl=M(lump(bg2,.02,3),clay(C.red),-.05,1.31,0);bl.scale.set(.86,1,1);body.add(bl);
  function rim(a,dy){var rr=Math.sin(1.42);return [Math.cos(a)*rr*.86-.05,1.31+Math.cos(1.42)*1.03+(dy||0),Math.sin(a)*rr*.96]}
  body.add(ring(function(a){return rim(a)},40,.065,clay(C.yellow,{bump:.012})));
  for(i=0;i<16;i++){var q=rim(i/16*6.2832+.2,-.13);body.add(M(ball(.055,.08,.055,.004),clay(i%2?C.yellow:C.white,{bump:.006}),q[0]*1.01,q[1],q[2]*1.01))}
  [1,-1].forEach(function(s){body.add(M(ball(.2,.2,.08,.01),clay(C.yellow,{bump:.012}),-.05,1.75,s*.86));body.add(M(ball(.09,.09,.05,.004),clay(C.red,{bump:.006}),-.05,1.75,s*.93))});
  G.userData=R;return G}
function setEle(R,ex,t,walk){var f=Math.floor(t*12),open=.15,br=0,bu=0,eye=1,i;
  if(ex==='sad'){open=0;br=.55}else if(ex==='surprise'){open=.8;bu=1;eye=1.2}else if(ex==='laugh'){open=.7+(f%2?.3:0);bu=.5;eye=.4}
  if(((f+29)%47)<2)eye=.12;
  R.eyes.forEach(function(e){e.scale.set(1,eye,1)});
  R.brows.forEach(function(b){b.position.y=b.userData.y+bu*.09;b.rotation.z=br});
  R.jaw.position.y=-.52-.14*open;R.jaw.rotation.z=-.45*open;
  R.tail.rotation.x=Math.sin(t*5)*.35*(walk?1:.4)}

/* ---------- 小人（可动：胳膊、头、眉毛、眼皮、嘴型、胡子） ---------- */
function person(o){var G=new T.Group(),robe=clay(o.robe),dark=clay(o.dark),skin=clay(C.skin,{bump:.012}),blk=clay(C.black,{bump:.015}),trim=clay(o.trim,{bump:.01}),hr=o.head||.36,R={arms:{},eyes:[],brows:[],hr:hr,browBase:o.stern?-.3:0};
  var body=new T.Group();G.add(body);R.body=body;
  body.add(M(lathe([[.0001,0],[.4,0],[.47,.06],[.44,.3],[.36,.75],[.27,1.02],[.16,1.13],[.0001,1.15]],.03,2.5),robe));
  body.add(ring(function(a){return [Math.cos(a)*.475,.075,Math.sin(a)*.475]},32,.035,trim));
  body.add(tube([[-.2,1.09,.1],[-.08,.95,.3],[.02,.8,.385]],.036,.036,trim,false));body.add(tube([[.2,1.09,.1],[.1,.97,.29],[.02,.84,.375]],.036,.036,trim,false));
  body.add(tube([[.02,.8,.385],[.01,.45,.445],[0,.1,.478]],.03,.03,trim,false));
  body.add(ring(function(a){return [Math.cos(a)*.385,.66,Math.sin(a)*.385]},32,.05,clay(o.belt,{bump:.01})));
  body.add(M(ball(.075,.075,.04,.004),clay(o.belt==='#27221f'?C.yellow:C.white,{bump:.006}),0,.66,.42));
  [1,-1].forEach(function(s){body.add(M(ball(.13,.075,.17,.01),blk,s*.17,.05,.4))});
  var hy=1.13+hr*.82,hd=new T.Group();hd.position.set(0,hy,0);G.add(hd);R.head=hd;
  hd.add(M(ball(hr,hr*.96,hr*.95,.015,3),skin));
  hd.add(M(ball(hr*.1,hr*.09,hr*.1,.003),skin,0,-hr*.05,hr*.96));
  var hg=new T.SphereGeometry(hr*1.06,40,20,0,Math.PI*2,0,1.25);hg.rotateX(-.35);hg.computeVertexNormals();hd.add(M(lump(hg,.012,4),blk,0,.01,-.01));
  [1,-1].forEach(function(s){hd.add(M(ball(hr*.17,hr*.2,hr*.1,.004),skin,s*hr*.97,-hr*.02,0));
    var e=M(new T.SphereGeometry(hr*.105,18,12),eyeMat,s*hr*.36,.02,hr*.9);hd.add(e);R.eyes.push(e);
    hd.add(M(ball(hr*.16,hr*.12,.02,.004),clay(C.pink,{bump:.006}),s*hr*.58,-hr*.22,hr*.74));
    var bg=new T.Group();bg.position.set(s*hr*.37,hr*.3,hr*.87);bg.add(tube([[-hr*.17,0,-hr*.02],[0,hr*.035,hr*.03],[hr*.17,0,-hr*.02]],hr*.045,hr*.04,blk,false));bg.userData.s=s;bg.userData.y=hr*.3;hd.add(bg);R.brows.push(bg);
    var sh=new T.Group();sh.position.set(s*.3,.98,0);sh.add(tube([[0,0,0],[s*.13,-.25,.07],[s*.17,-.5,.15]],.1,.14,dark));sh.add(M(ball(.095,.095,.095,.01),skin,s*.18,-.6,.17));body.add(sh);R.arms[s]=sh;
    if(o.hat==='buns'){hd.add(M(ball(hr*.36,hr*.34,hr*.36,.012),blk,s*hr*.7,hr*.86,-.02));hd.add(M(ball(hr*.13,hr*.1,hr*.13,.004),clay(C.red,{bump:.006}),s*hr*.56,hr*.66,.02))}});
  if(o.hat==='top'){hd.add(M(ball(hr*.3,hr*.34,hr*.3,.012),blk,0,hr*1.12,-.05));hd.add(tube([[-hr*.55,hr*1.12,-.05],[hr*.55,hr*1.14,-.05]],.022,.022,clay(C.yellow,{bump:.006})))}
  var my=-hr*(o.beard?.34:.27),mz=hr*(o.beard?1.0:.9),red=clay('#6e211b',{bump:.002});
  R.smile=M(new T.TorusGeometry(hr*.2,hr*.035,8,20,Math.PI),red,0,my+hr*.07,mz);R.smile.rotation.set(-.2,0,Math.PI);hd.add(R.smile);
  R.frown=M(new T.TorusGeometry(hr*.17,hr*.035,8,20,Math.PI),red,0,my-hr*.13,mz);R.frown.rotation.set(-.2,0,0);hd.add(R.frown);
  R.open=M(ball(hr*.21,hr*.2,hr*.06,.002),red,0,my,mz);hd.add(R.open);
  R.tongue=M(ball(hr*.11,hr*.07,hr*.04,.002),clay('#e8837a',{bump:.002}),0,my-hr*.09,mz+hr*.035);hd.add(R.tongue);
  if(o.beard){R.beard=new T.Group();R.beard.add(M(ball(hr*.5,hr*.62,hr*.3,.02),blk,0,-hr*.72,hr*.62));hd.add(R.beard);
    [1,-1].forEach(function(s){hd.add(tube([[s*hr*.06,-hr*.2,hr*.97],[s*hr*.3,-hr*.24,hr*.9],[s*hr*.52,-hr*.36,hr*.76]],hr*.07,hr*.03,blk))})}
  if(o.hat==='guan'){hd.add(M(lump(new T.BoxGeometry(.34,.3,.3,6,6,6),.02,4),blk,0,hr+.1,-.04));hd.add(tube([[-.42,hr+.1,-.04],[.42,hr+.1,-.04]],.045,.045,clay(C.yellow,{bump:.01})))}
  G.userData=R;return G}
/* 表情和口型：happy 微笑 / laugh 大笑 / surprise 吃惊 / worry 发愁 / think 琢磨；talk 时嘴一张一合，像定格动画换嘴 */
var TALK=[.15,.7,.35,1,.5,.1,.85,.4];
function setFace(p,ex,talk,t,id){var R=p.userData,hr=R.hr,f=Math.floor(t*12),open=0,w=1,eye=1,bu=0,br=0,mode='smile';
  if(ex==='laugh'){open=.8+(f%2?.15:0);w=1.3;eye=.3;bu=.5}
  else if(ex==='surprise'){open=.8;w=.62;eye=1.25;bu=1}
  else if(ex==='worry'){mode='frown';br=.45;bu=.2}
  else if(ex==='think'){mode='frown';br=-.15;bu=.3}
  if(talk){open=Math.max(open,TALK[(f+id*3)%8]*.9);if(w===1)w=.85+.25*TALK[(f+id*5)%8]}
  if(((f+id*17)%43)<2)eye=.12;
  R.eyes.forEach(function(e){e.scale.set(1,eye,1)});
  R.brows.forEach(function(b){var s=b.userData.s;b.position.y=b.userData.y+bu*hr*.13;b.rotation.z=-s*(br+R.browBase)});
  var op=open>.05;R.open.visible=op;R.tongue.visible=open>.55;if(op)R.open.scale.set(w,Math.max(.25,open),1);
  R.smile.visible=!op&&mode==='smile'&&!R.beard;R.frown.visible=!op&&mode==='frown'&&!R.beard;
  if(R.beard)R.beard.position.y=-open*hr*.2;
  R.head.rotation.x=talk?Math.sin(t*7+id)*.06:(ex==='worry'?.13:(ex==='laugh'?-.12:0));R.head.rotation.z=ex==='think'?.12:0}

function label(text,size,color){var c=document.createElement('canvas');c.width=256;c.height=128;var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  var m=new T.Mesh(new T.PlaneGeometry(size*2,size),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
  m.userData.set=function(s){if(m.userData.s===s)return;m.userData.s=s;var x=c.getContext('2d');x.clearRect(0,0,256,128);x.font='96px "ZCOOL KuaiLe","PingFang SC",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;
    var w=x.measureText(s).width,k=Math.min(1,236/w);x.save();x.translate(128,68);x.scale(k,k);x.fillText(s,0,0);x.restore();t.needsUpdate=true};
  m.userData.set(text);return m}

CLAY_create.K=K;
function CLAY_create(canvas,opts){
  opts=opts||{};
  var renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,preserveDrawingBuffer:!!opts.preserve});
  renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.physicallyCorrectLights=true;
  var scene=new T.Scene();scene.background=lin('#1c1a22');
  if(!HT)HT=clayHeight();
  eyeMat=eyeMat||new T.MeshPhysicalMaterial({color:0x050505,roughness:.08,clearcoat:1,clearcoatRoughness:.05});
  var S={renderer:renderer,scene:scene,K:K};

  /* 布景 */
  function edge(z){return -.95+.35*Math.sin(z*.45+.5)+.2*Math.sin(z*1.1)}
  (function(){var g=new T.PlaneGeometry(24,24,130,130);g.rotateX(-Math.PI/2);var p=g.attributes.position,i;
    for(i=0;i<p.count;i++){var x=p.getX(i)-10,z=p.getZ(i)-2,d=edge(z)-x,h;
      if(d>0){var t=Math.min(1,d/.7);h=K.BANKY*(1-(1-t)*(1-t))+.05*fbm(x*.8,0,z*.8)*t}else h=-.4*Math.min(1,-d/.5);
      p.setXYZ(i,x,h,z)}
    g.computeVertexNormals();var b=M(g,clay(C.grass,{rep:10,bump:.03}));scene.add(b)})();
  var waterTex=(function(){var c=document.createElement('canvas');c.width=c.height=512;var x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,512,512);
    for(var i=0;i<120;i++){var a=hash(i+3)*512,b=hash(i+77)*512,l=30+hash(i+31)*70;[-512,0,512].forEach(function(ox){x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=5+hash(i+9)*6;x.lineCap='round';x.beginPath();x.moveTo(a+ox,b);x.quadraticCurveTo(a+ox+l/2,b-8,a+ox+l,b);x.stroke()})}
    x.filter='blur(3px)';x.drawImage(c,0,0);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7,7);return t})();
  var water=M(new T.PlaneGeometry(70,44),new T.MeshPhysicalMaterial({color:lin(C.water),roughness:.16,clearcoat:1,clearcoatRoughness:.08,bumpMap:waterTex,bumpScale:.05}));
  water.rotation.x=-Math.PI/2;water.castShadow=false;scene.add(water);
  [['#7fb9a8',-9,-9,5.5,3.4],['#69ad9a',-2,-10,6,4.4],['#7fb9a8',6,-9.5,5,3.2],['#5a9c6c',11,-8,5.5,3.8],['#5a9c6c',1.5,-7,3.4,2.1],['#4f935f',7.5,-6,2.6,1.5]].forEach(function(h){scene.add(M(ball(h[3],h[4],2.2,.25,.5),clay(h[0],{rep:8,bump:.04}),h[1],-.3,h[2]))});
  (function(){var c=document.createElement('canvas');c.width=16;c.height=256;var x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#6fbbe6');g.addColorStop(.6,'#bfe4ee');g.addColorStop(1,'#f3e7c6');x.fillStyle=g;x.fillRect(0,0,16,256);
    var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;var bd=new T.Mesh(new T.PlaneGeometry(80,26),new T.MeshStandardMaterial({map:t,roughness:1}));bd.position.set(0,9,-13);scene.add(bd)})();
  function cloud(x,y,z,s){var G=new T.Group(),m=clay('#fbf7ee',{bump:.05,rep:3,k:'cloud',m:{roughness:.95,clearcoat:0}});[[0,0,0,1],[.9,.15,0,.75],[-.85,.05,.05,.7],[.3,.45,-.05,.7],[1.5,-.05,0,.5]].forEach(function(b){G.add(M(ball(b[3],b[3]*.72,b[3]*.5,.1,1.6),m,b[0],b[1],b[2]))});G.position.set(x,y,z);G.scale.setScalar(s);scene.add(G);return G}
  var clouds=[cloud(-5,5.3,-9,1),cloud(3.6,6,-10,.85),cloud(10,4.6,-10,.7)];
  scene.add(M(ball(1,1,.35,.04,1.5),clay(C.yellow,{rep:3,m:{clearcoat:0,emissive:lin('#f2b63a'),emissiveIntensity:.35}}),7.4,5.5,-11.5));
  function tree(x,z,s,col){var G=new T.Group();G.add(M(capsule(.13,.9,.02),clay(C.woodD)));[[0,1.35,0,.62],[-.38,1.05,.1,.42],[.4,1.1,-.05,.45],[.05,1.85,0,.4]].forEach(function(b){G.add(M(ball(b[3],b[3]*.92,b[3],.07,2.4),clay(col,{rep:3}),b[0],b[1],b[2]))});G.position.set(x,K.BANKY-.03,z);G.scale.setScalar(s);scene.add(G)}
  tree(-7.4,-3.6,1.5,'#4c9a4a');tree(-4.6,-4.4,1.25,'#5cab52');tree(-2.6,-3.4,1.0,'#4c9a4a');tree(-9.2,-2.2,1.2,'#5cab52');
  [[-4.9,4.3,.28],[-1.7,5.3,.2],[-6.6,2.4,.22],[-2.3,-2.1,.2],[-7.9,4.1,.25],[-3.6,6.1,.24],[-6.3,6.0,.2],[-8.9,5.6,.26]].forEach(function(p){scene.add(M(ball(p[2],p[2]*.45,p[2]*.8,.03,4),clay('#5f9e48'),p[0],K.BANKY+.02,p[1]))});
  [[-3.9,4.2,C.white],[-3.7,4.35,C.yellow],[-5.6,3.0,C.pink],[-5.4,3.2,C.white],[-1.9,4.6,C.yellow],[-6.9,1.6,C.white],[-7.6,4.9,C.pink],[-7.4,5.1,C.white],[-4.9,5.9,C.yellow],[-2.6,6.3,C.white],[-2.4,6.2,C.pink],[-8.6,2.9,C.yellow]].forEach(function(p){scene.add(M(ball(.07,.05,.07,.004),clay(p[2],{bump:.004}),p[0],K.BANKY+.05,p[1]))});
  [[-.55,-2.6],[-.75,-2.9],[-.4,-3.3],[-.6,5.6],[-.35,5.9]].forEach(function(p,i){var h=1.1+hash(i)*.7,G=new T.Group();G.add(tube([[0,0,0],[.04,h*.5,0],[.1+hash(i+5)*.1,h,0]],.035,.025,clay('#5a9a3e',{bump:.006})));G.add(M(capsule(.06,.24,.006),clay(C.woodD,{bump:.006}),.1+hash(i+5)*.1,h-.05,0));G.position.set(p[0],.02,p[1]);G.rotation.y=hash(i+9)*6;scene.add(G)});
  [[-.35,2.9,.16],[-.2,3.3,.11],[-.5,-1.9,.14]].forEach(function(p){scene.add(M(ball(p[2],p[2]*.6,p[2]*.85,.02,4),clay(C.stone),p[0],.04,p[1]))});

  /* 船 */
  function hullZ(x,y){var v=1-(x/2.75)*(x/2.75)-(y/1.5)*(y/1.5);return 1.35*Math.sqrt(Math.max(0,v))*(1-(x/2.75)*(x/2.75)*.18)}
  var boat=new T.Group();scene.add(boat);
  (function(){var wood=clay(C.wood,{rep:3,bump:.03}),hg=new T.SphereGeometry(1,96,48,0,Math.PI*2,Math.PI/2,Math.PI/2);hg.scale(2.75,1.5,1.35);
    var p=hg.attributes.position,i;for(i=0;i<p.count;i++){var xx=p.getX(i)/2.75;p.setY(i,p.getY(i)+xx*xx*.16*(1+p.getY(i)/1.5));p.setZ(i,p.getZ(i)*(1-xx*xx*.18))}
    hg.computeVertexNormals();boat.add(M(lump(hg,.035,2),wood));
    var dg=new T.CircleGeometry(1,64);dg.rotateX(-Math.PI/2);dg.scale(2.62,1,1.25);boat.add(M(dg,clay('#8a5528',{rep:4}),0,K.DECK,0));
    boat.add(ring(function(a){var cx=Math.cos(a);return [cx*2.74,cx*cx*.16,Math.sin(a)*1.34*(1-cx*cx*.18)]},64,.13,clay(C.woodL)));
    [-.4,-.8].forEach(function(yy){var k=Math.sqrt(1-(yy/1.5)*(yy/1.5));boat.add(ring(function(a){var cx=Math.cos(a)*k;return [cx*2.75,yy+cx*cx*.16*(1+yy/1.5),Math.sin(a)*1.36*k*(1-cx*cx*.18)]},64,.028,clay(C.woodD,{bump:.01})))})})();
  var markSeg=[];(function(){var mm=clay('#e8402a',{bump:.01});for(var i=0;i<10;i++){var x=-1.5+i*.085,z=hullZ(x,K.MARKY),z2=hullZ(x+.085,K.MARKY),s=M(capsule(.05,.09,.004),mm,x,K.MARKY,z+.015);s.rotation.set(0,-Math.atan2(z2-z,.085),-Math.PI/2);boat.add(s);markSeg.push(s)}})();
  var chisel=new T.Group();(function(){var bl=new T.ConeGeometry(.09,.42,16);bl.scale(1,1,.35);bl.rotateX(Math.PI);bl.translate(0,.21,0);chisel.add(M(bl,new T.MeshPhysicalMaterial({color:lin('#cfd6dc'),roughness:.25,metalness:.6})));chisel.add(M(capsule(.085,.42,.01),clay(C.red),0,.44,0));chisel.rotation.set(1.05,0,-.35)})();boat.add(chisel);
  var plank=M(lump(new T.BoxGeometry(1,.07,.62,12,2,6),.012,3),clay(C.woodL));scene.add(plank);

  /* 角色 */
  var ele=elephant();ele.scale.setScalar(.9);scene.add(ele);
  var cc=person({robe:C.green,dark:'#4f9a4c',trim:C.white,belt:C.red,hat:'buns',head:.42});cc.scale.setScalar(.92);scene.add(cc);
  var cao=person({robe:'#c23a28',dark:'#a02d1e',trim:C.black,belt:C.yellow,hat:'guan',beard:1,stern:1});cao.scale.setScalar(1.35);cao.position.set(-6.1,K.BANKY,.6);cao.rotation.y=.75;scene.add(cao);
  var m1=person({robe:C.blue,dark:'#3a66a8',trim:C.white,belt:C.black,hat:'top'});m1.scale.setScalar(1.15);m1.position.set(-7.1,K.BANKY,-.5);m1.rotation.y=.8;scene.add(m1);
  var m2=person({robe:C.purple,dark:'#6d4c9c',trim:C.white,belt:C.black,hat:'top'});m2.scale.setScalar(1.15);m2.position.set(-5.2,K.BANKY,-1.3);m2.rotation.y=.6;scene.add(m2);

  /* 道具 */
  function qmark(col){var G=new T.Group(),m=clay(col,{bump:.01});G.add(tube([[-.14,.5,0],[-.08,.66,0],[.08,.72,0],[.2,.6,0],[.16,.44,0],[.03,.33,0],[.02,.18,0]],.055,.055,m));G.add(M(ball(.07,.07,.07,.005),m,.02,0,0));return G}
  var qs=[qmark(C.yellow),qmark(C.red),qmark(C.white)];qs[0].position.set(-7.1,2.75,-.5);qs[1].position.set(-5.2,2.75,-1.3);qs[2].position.set(-6.1,3.35,.6);qs.forEach(function(q){scene.add(q)});
  var star=(function(){var sh=new T.Shape(),i;for(i=0;i<10;i++){var a=i/10*6.2832+Math.PI/2,r=i%2?.16:.36;if(i)sh.lineTo(Math.cos(a)*r,Math.sin(a)*r);else sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
    var g=new T.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:4});g.center();return M(g,clay(C.yellow,{bump:.01}))})();scene.add(star);
  var big=new T.Group(),bigL=new T.Group(),bigR=new T.Group();(function(){var w=clay(C.woodL),rope=clay(C.woodD,{bump:.004});
    bigL.add(tube([[-2.1,0,0],[0,0,0]],.1,.1,w));bigL.add(tube([[-1.5,0,0],[-1.5,-.7,0]],.025,.025,rope,false));bigL.add(tube([[-.5,0,0],[-.5,-.7,0]],.025,.025,rope,false));
    bigR.add(tube([[0,0,0],[2.1,0,0]],.1,.1,clay('#b87c3c')));bigR.add(tube([[1.8,0,0],[1.8,-.5,0]],.025,.025,rope,false));bigR.add(M(lathe([[.0001,0],[.2,0],[.14,.36],[.0001,.4]],.01),clay('#5c5c66'),1.8,-.9,0));
    big.add(bigL);big.add(bigR)})();scene.add(big);
  var scale=new T.Group(),sign,basketStones=new T.Group();(function(){var w=clay(C.wood),ax=K.SCALE[0],az=K.SCALE[1],top=[ax,2.75,az];
    [[ax-.75,az+.5],[ax+.75,az+.5],[ax,az-.8]].forEach(function(f){scale.add(tube([[f[0],K.BANKY,f[1]],top],.075,.065,w))});
    scale.add(tube([top,[ax,2.42,az]],.02,.02,clay(C.woodD,{bump:.004}),false));
    scale.add(tube([[ax-.72,2.34,az],[ax+.75,2.46,az]],.055,.05,clay(C.yellow,{bump:.01})));
    scale.add(tube([[ax-.6,2.35,az],[ax-.6,1.95,az]],.018,.018,clay(C.woodD,{bump:.004}),false));scale.add(M(lathe([[.0001,0],[.16,0],[.11,.3],[.0001,.33]],.008),clay('#5c5c66'),ax-.6,1.62,az));
    var bx=K.BASKET[0],by=K.BASKET[1],bz=K.BASKET[2];[[-.34,0],[.34,0],[0,.34]].forEach(function(o){scale.add(tube([[ax+.62,2.45,az],[bx+o[0],by+.05,bz+o[1]]],.014,.014,clay(C.woodD,{bump:.004}),false))});
    var bg=new T.SphereGeometry(.44,40,20,0,Math.PI*2,Math.PI/2,Math.PI/2);bg.scale(1,.75,1);bg.computeVertexNormals();var bm=clay('#d9a55a');bm.side=T.DoubleSide;scale.add(M(lump(bg,.02,3),bm,bx,by+.05,bz));
    scale.add(ring(function(a){return [bx+Math.cos(a)*.44,by+.05,bz+Math.sin(a)*.44]},32,.04,clay(C.woodL)));
    [[-.14,0,.05,.2],[.16,.02,-.04,.18],[0,.14,.08,.19],[.02,.05,-.16,.15]].forEach(function(s){basketStones.add(M(ball(s[3],s[3]*.8,s[3],.03,3),clay(C.stone),bx+s[0],by-.05+s[1],bz+s[2]))});scale.add(basketStones);
    var board=M(lump(new T.BoxGeometry(1.7,.72,.12,10,6,2),.02,2.5),clay('#fff3d6'),ax,3.2,az);scale.add(board);sign=label('0斤',.78,'#d94a36');sign.position.set(ax,3.2,az+.075);scale.add(sign)})();scene.add(scale);
  var tearMat=clay(C.tear,{bump:.004,k:'drop',m:{roughness:.15,clearcoat:1}}),drops=[],conf=[],i;
  for(i=0;i<10;i++){drops.push(M(ball(.07+i%3*.025,null,null,.004),tearMat));scene.add(drops[i])}
  var cfc=[C.red,C.yellow,C.green,C.white,C.blue];for(i=0;i<44;i++){conf.push(M(ball(.07+i%3*.02,null,null,.004),clay(cfc[i%5],{bump:.004})));conf[i].castShadow=false;scene.add(conf[i])}
  /* 石头 */
  var stoneGeo={},stoneMat=[clay('#8d8a86'),clay('#a39c90'),clay('#99958f')],stoneLbl={},stones=[],fly=[],stonePos=[],sig='';
  function sGeo(w){return stoneGeo[w]||(stoneGeo[w]=ball(K.RAD[w],K.RAD[w]*.8,K.RAD[w]*.95,K.RAD[w]*.12,3))}
  function sMesh(w,i,lab){var m=M(sGeo(w),stoneMat[i%3]);m.rotation.y=hash(i+w)*6.28;m.userData.w=w;m.userData.i=i;
    if(lab){m.userData.l=label(String(w),K.RAD[w]*.72,'#1c1714')}return m}
  function layout(ws){var pos=[],x=-1.85,row=0,layer=0,y=K.DECK,maxR=0,lim=1.85,i;
    for(i=0;i<ws.length;i++){var r=K.RAD[ws[i]];if(x+2*r>lim){row++;if(row>1){row=0;layer++;y+=maxR*1.45;maxR=0;lim=Math.max(.8,1.85-layer*.3)}x=-lim+(row?r*.6:0)}
      pos.push([x+r,y+r*.78,(row?-.42:.42)*(1-layer*.15)]);x+=2*r*.97;maxR=Math.max(maxR,r)}return pos}

  /* 灯光 */
  (function(){var pm=new T.PMREMGenerator(renderer),es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(20,32,16),new T.MeshBasicMaterial({color:lin('#2c313c'),side:T.BackSide})));
    function pan(c,k,x,y,z,sx,sy){var m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:lin(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)}
    pan('#fff2dc',2.6,-9,12,9,10,10);pan('#cfe2ff',1.1,12,6,6,8,10);pan('#ffffff',.9,0,16,-4,14,8);pan('#4a4034',.5,0,-15,0,30,30);scene.environment=pm.fromScene(es,.04).texture})();
  var key=new T.DirectionalLight(lin('#ffe9c8'),4.3),keyPos=new T.Vector3(-9,9,7);key.position.copy(keyPos);key.castShadow=true;var sm=opts.shadow||2048;key.shadow.mapSize.set(sm,sm);
  var sc=key.shadow.camera;sc.left=-12;sc.right=12;sc.top=10;sc.bottom=-8;sc.near=1;sc.far=40;key.shadow.bias=-.0004;key.shadow.normalBias=.03;key.shadow.radius=3;scene.add(key);
  var rim=new T.DirectionalLight(lin('#bcd4ff'),.9);rim.position.set(9,6,-8);scene.add(rim);scene.add(new T.HemisphereLight(lin('#dfeaff'),lin('#6a5a40'),.3));

  var cam=new T.PerspectiveCamera(26,16/9,.5,90),WIDE={p:[-.5,6.0,16.5],l:[-.7,1.75,.2],f:25},camP=new T.Vector3(),camL=new T.Vector3();
  S.camera=cam;S.WIDE=WIDE;

  function groundY(x,by){var a=K.PLANK0,b=K.PLANK1;if(x<=a)return K.BANKY;if(x<=b)return K.BANKY+(by+.14-K.BANKY)*(x-a)/(b-a);if(x<=.3)return by+.14+(K.DECK-.14)*(x-b)/(.3-b);return by+K.DECK}
  S.groundY=groundY;
  function armSet(p,s,side,fwd){var a=p.userData.arms[s];a.rotation.set(-fwd,0,s*side)}

  /* 摆出一格画面 */
  S.apply=function(P,t){
    var f6=Math.floor(t*6),jit=function(id){return hash(f6*13+id)-.5},stepv=function(sp){return Math.abs(Math.sin(t*Math.PI*sp))},v;
    var c=P.cam||WIDE;camP.set(c.p[0],c.p[1],c.p[2]);camL.set(c.l[0],c.l[1],c.l[2]);cam.fov=c.f||26;cam.position.copy(camP);cam.lookAt(camL);cam.updateProjectionMatrix();S.focus=camL;
    var by=K.RIM-(P.sink||0)+jit(1)*.008;boat.position.set(K.BOATX,by,0);boat.rotation.z=jit(2)*.006;S.boatY=by;
    plank.visible=!!P.plank;if(plank.visible){var y0=K.BANKY+.04,y1=by+.15,dx=K.PLANK1+.1-K.PLANK0+.3;plank.position.set((K.PLANK0-.3+K.PLANK1+.1)/2,(y0+y1)/2,0);plank.scale.x=Math.sqrt(dx*dx+(y1-y0)*(y1-y0));plank.rotation.z=Math.atan2(y1-y0,dx)}
    // 大象
    var E=ele.userData,ex=P.ex==null?K.HOME:P.ex,ey=P.on?by+K.DECK:groundY(ex,by),walk=P.walk?1:0,ph=t*Math.PI*2.5;
    if(P.shake)ex+=(Math.floor(t*12)%2?.05:-.05);
    ele.position.set(ex,ey+walk*stepv(2.5)*.07,P.ez||0);ele.rotation.set(0,(P.face===-1?Math.PI:0)+(P.eyaw==null?(walk?0:-.3):P.eyaw),walk*Math.sin(ph)*.03+jit(3)*.01+(P.shake?(Math.floor(t*12)%2?.04:-.04):0));
    for(v=0;v<4;v++)E.legs[v].rotation.z=walk*Math.sin(ph+(v<2?0:Math.PI))*.42;
    E.head.rotation.z=(P.headUp||0)+Math.sin(t*1.7)*.03+jit(4)*.015-walk*Math.sin(ph*2)*.04;var lift=Math.min(1,P.trunk||0);for(v=0;v<9;v++)E.segs[v].rotation.z=TRUNK_REST[v]+(TRUNK_LIFT[v]-TRUNK_REST[v])*lift+Math.sin(t*2.2-v*.55)*.05*(1+walk*1.5);
    var F=P.face||{},TK=P.talk||{};setEle(E,F.ele||(P.tears?'sad':'happy'),t,walk);E.body.scale.set(1,1+walk*Math.sin(ph*2)*.015,1);
    E.ears[0].rotation.y=.55+Math.sin(t*3)*.22;E.ears[1].rotation.y=-.55-Math.sin(t*3)*.22;
    E.tears.visible=!!P.tears;if(P.tears){var tf=(t*1.6)%1;E.tears.position.y=-tf*.5;E.tears.scale.setScalar(1-tf*.3)}
    // 曹冲
    var ccx=P.ccOn?K.BOATX-2.0:(P.ccx==null?K.CCX:P.ccx),ccz=P.ccOn?0:(P.ccz==null?K.CCZ:P.ccz),ccy=(P.ccOn?by+K.DECK:K.BANKY)+stepv(3)*.22*(P.ccHop||0);
    cc.position.set(ccx,ccy,ccz);cc.rotation.set(0,P.ccYaw==null?(P.ccOn?1.2:.95):P.ccYaw,jit(5)*.02);var sq=(stepv(3)-.45)*.13*(P.ccHop||0);cc.scale.set(.92*(1-sq*.6),.92*(1+sq),.92*(1-sq*.6));
    setFace(cc,F.cc||'happy',TK.cc,t,1);setFace(cao,F.cao||'happy',TK.cao,t,2);setFace(m1,F.m1||'happy',TK.m1,t,3);setFace(m2,F.m2||'happy',TK.m2,t,4);var gest=function(k){return k?Math.abs(Math.sin(t*4))*.22:0};
    armSet(cc,1,(P.ccArm||0)*2.1+jit(6)*.05+gest(TK.cc),P.ccFwd||0);armSet(cc,-1,(P.ccHop?.9:0)+jit(7)*.05,0);
    cao.position.y=K.BANKY+stepv(2.6)*.16*(P.caoHop||0);sq=(stepv(2.6)-.45)*.1*(P.caoHop||0);cao.scale.set(1.35*(1-sq*.6),1.35*(1+sq),1.35*(1-sq*.6));cao.rotation.z=jit(8)*.015;cao.rotation.y=P.caoYaw==null?.75:P.caoYaw;
    armSet(cao,1,(P.caoArms||0)*2.3+jit(9)*.05+gest(TK.cao),TK.cao?.25:0);armSet(cao,-1,(P.caoArms||0)*2.3+jit(10)*.05,0);
    armSet(m1,1,gest(TK.m1)*1.6,TK.m1?.3:0);armSet(m2,-1,gest(TK.m2)*1.6,TK.m2?.3:0);m1.rotation.z=Math.sin(t*4)*.08*(P.sway||0)+jit(11)*.012;m2.rotation.z=Math.sin(t*4+2)*.08*(P.sway||0)+jit(12)*.012;
    m1.userData.head.rotation.y=Math.sin(t*2.5)*.5*(P.sway||0);m2.userData.head.rotation.y=-Math.sin(t*2.5+1)*.5*(P.sway||0);
    qs.forEach(function(q,k){q.visible=(P.q||0)>0;q.scale.setScalar((P.q||0)*(k===2?1.25:1));q.position.y=(k===2?3.35:2.75)+Math.sin(t*5+k)*.06;q.rotation.z=jit(20+k)*.2;q.rotation.y=.3});
    star.visible=(P.star||0)>0;if(star.visible){star.position.set(ccx+.1,ccy+2.05,ccz);star.scale.setScalar(P.star*(1+stepv(2)*.15));star.rotation.set(0,Math.sin(t*3)*.5,jit(30)*.3)}
    // 大秤
    big.visible=!!P.bigV;if(big.visible){var b=P.bigBrk||0;big.position.set(ex,3.25+jit(31)*.01,0);big.rotation.z=P.bigTilt||0;
      bigL.position.set(-.3*b,-2.4*b*b,0);bigL.rotation.z=-.9*b;bigR.position.set(.3*b,-2.4*b*b,0);bigR.rotation.z=1*b;big.scale.setScalar(b>.9?Math.max(.001,(1-b)/.1):1)}
    // 记号与小刀
    var mk=P.mark||0,ps=P.pulse?1+stepv(2)*.6:1;for(v=0;v<10;v++){markSeg[v].visible=mk*10>v+.5||mk>=1;markSeg[v].scale.set(ps,1,ps)}
    chisel.visible=!!P.chisel;if(chisel.visible){var cxl=P.chisel.x==null?-1.5+mk*.85:P.chisel.x,cyl=P.chisel.y==null?K.MARKY:P.chisel.y;chisel.position.set(cxl,cyl+(Math.floor(t*12)%2)*.012,hullZ(cxl,cyl)+.02)}
    // 石头
    var ws=(P.stones||[]).map(function(s){return s.w}),ns=ws.join(',')+(P.labels?'L':'');
    if(ns!==sig){sig=ns;stones.forEach(function(m){boat.remove(m);if(m.userData.l)boat.remove(m.userData.l)});stones=ws.map(function(w,k){var m=sMesh(w,k,P.labels);boat.add(m);if(m.userData.l)boat.add(m.userData.l);return m});stonePos=layout(ws)}
    stones.forEach(function(m,k){var p=stonePos[k],s=P.stones[k];m.position.set(p[0],p[1]+(s.dy||0),p[2]);m.visible=!s.hide;var lb=m.userData.l;if(lb){var rr=K.RAD[m.userData.w];lb.position.set(p[0],p[1]+(s.dy||0)+rr*.5,p[2]+rr*.8);lb.rotation.x=-.75;lb.visible=m.visible}});
    var fl=P.flying||[];while(fly.length<fl.length){var fm=sMesh(600,fly.length,false);scene.add(fm);fly.push(fm)}
    fly.forEach(function(m,k){var s=fl[k];m.visible=!!s;if(!s)return;if(m.userData.w!==s.w){m.geometry=sGeo(s.w);m.userData.w=s.w}var p=s.p,a=s.from,bk=K.BASKET;m.position.set(a[0]+(bk[0]-a[0])*p,a[1]+(bk[1]+.2-a[1])*p+Math.sin(p*Math.PI)*1.6,a[2]+(bk[2]-a[2])*p);m.rotation.x=p*5});
    // 秤
    scale.visible=!!P.scale;if(scale.visible){sign.userData.set((P.sign||0)+'斤');basketStones.children.forEach(function(m,k){m.visible=(P.basket==null?(P.sign>0?4:0):P.basket)>k});sign.scale.setScalar(P.signPulse?1+stepv(2)*.12:1)}
    // 水花、彩球
    var dv=P.drops>0&&P.drops<1;drops.forEach(function(d,k){d.visible=dv;if(dv){var side=k<5?-1:1,q=P.drops,ang=(k%5)/5*2.4-1.2;d.position.set(K.BOATX+side*(2.9+q*.5*(k%5+1)*.4),Math.sin(q*Math.PI)*(.5+(k%5)*.22),Math.sin(ang)*(1+q))}});
    conf.forEach(function(m,k){m.visible=!!P.conf;if(P.conf)m.position.set(-7+hash(k)*13+Math.sin(t*2+k)*.2,7.5-((t*1.7+hash(k+40)*8)%8),1+hash(k+80)*3)});
    waterTex.offset.set((Math.floor(t*4)%20)*.004,(Math.floor(t*4)%20)*.002);
  };
  S.stoneWorld=function(i){var p=stonePos[i]||[0,0,0];return [K.BOATX+p[0],S.boatY+p[1],p[2]]};
  S.resize=function(w,h,pr){renderer.setPixelRatio(pr||1);renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
  S.render=function(){key.position.copy(keyPos);renderer.render(scene,cam)};
  /* 高质量出图：多次微移相机和主光再叠加，得到景深和柔和阴影（导出视频、截图用） */
  S.accum=function(N,ctx,W,H,ap){var right=new T.Vector3(),up=new T.Vector3(),base=cam.position.clone(),i;ap=ap==null?.06:ap;
    for(i=0;i<N;i++){var a=i*2.39996,r=Math.sqrt((i+.5)/N)*ap;cam.position.copy(base);cam.lookAt(S.focus);cam.updateMatrixWorld();right.setFromMatrixColumn(cam.matrixWorld,0);up.setFromMatrixColumn(cam.matrixWorld,1);
      cam.position.addScaledVector(right,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r);cam.lookAt(S.focus);key.position.set(keyPos.x+Math.cos(a*1.7)*r*9,keyPos.y,keyPos.z+Math.sin(a*1.7)*r*9);
      renderer.render(scene,cam);ctx.globalAlpha=1/(i+1);ctx.drawImage(renderer.domElement,0,0,W,H)}
    cam.position.copy(base);cam.lookAt(S.focus);key.position.copy(keyPos);
    var g=ctx.createRadialGradient(W/2,H/2,H*.5,W/2,H/2,H*1.05);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(10,5,20,.34)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(0,0,W,H)};
  /* 点选：返回点到的是大象、哪块石头，或者这一点在 z=0 竖直面上的 x、y */
  var ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,0,1),0),hit=new T.Vector3();
  S.pick=function(nx,ny){ndc.set(nx*2-1,-(ny*2-1));ray.setFromCamera(ndc,cam);var out={};
    if(ray.intersectObject(ele,true).length)out.ele=true;
    var hs=ray.intersectObjects(stones,false);if(hs.length)out.stone=hs[0].object.userData.i;
    if(ray.ray.intersectPlane(plane,hit)){out.x=hit.x;out.y=hit.y}return out};
  S.project=function(x,y,z){var v=new T.Vector3(x,y,z).project(cam);return [(v.x+1)/2,(1-v.y)/2]};
  return S;
}
window.CLAY={create:CLAY_create,K:K};
})();

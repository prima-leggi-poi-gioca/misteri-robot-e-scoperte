(function(){
  if(!window.THREE){
    console.error('Motore 3D non disponibile');
    return;
  }

  const canvas3d=document.getElementById('city3d');
  const canvas2d=document.getElementById('city');
  const mini=document.getElementById('miniMap');
  const miniCtx=mini.getContext('2d');
  // niente antialias:true, su Android 14+ dentro WebView fa restare lo schermo nero
  const renderer=new THREE.WebGLRenderer({canvas:canvas3d});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
  renderer.shadowMap.enabled=false;

  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x87c9ee);
  scene.fog=new THREE.Fog(0x87c9ee,180,780);

  const camera=new THREE.PerspectiveCamera(62,1,.1,1200);
  const hemi=new THREE.HemisphereLight(0xdaf4ff,0x526a45,1.15);
  scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffffff,1.15);
  sun.position.set(-120,180,80);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  scene.add(sun);

  const ground=new THREE.Mesh(
    new THREE.PlaneGeometry(6200,6200),
    new THREE.MeshStandardMaterial({color:0x668c59,roughness:1})
  );
  ground.rotation.x=-Math.PI/2;
  ground.receiveShadow=true;
  scene.add(ground);

  const ROAD_SPACING=220;
  const ROAD_WIDTH=42;
  const WORLD_SIZE=6000;
  const asphalt=new THREE.MeshStandardMaterial({color:0x343a40,roughness:.96});
  const sidewalk=new THREE.MeshStandardMaterial({color:0xa7a7a0,roughness:1});
  const white=new THREE.MeshBasicMaterial({color:0xf8f3c8});

  function plane(width,length,material,x,z,horizontal=false,y=.025){
    const geometry=horizontal
      ? new THREE.PlaneGeometry(length,width)
      : new THREE.PlaneGeometry(width,length);
    const mesh=new THREE.Mesh(geometry,material);
    mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);
    mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }

  for(let i=-13;i<=13;i++){
    const coordinate=i*ROAD_SPACING;
    plane(ROAD_WIDTH+8,WORLD_SIZE,sidewalk,coordinate,0);
    plane(ROAD_WIDTH,WORLD_SIZE,asphalt,coordinate,0,false,.04);
    plane(ROAD_WIDTH+8,WORLD_SIZE,sidewalk,0,coordinate,true);
    plane(ROAD_WIDTH,WORLD_SIZE,asphalt,0,coordinate,true,.045);
  }

  const dashGeometry=new THREE.BoxGeometry(.3,.025,8);
  const dashMaterial=white;
  const dashCount=27*120*2;
  const dashes=new THREE.InstancedMesh(dashGeometry,dashMaterial,dashCount);
  const matrix=new THREE.Matrix4();
  let dashIndex=0;
  for(let road=-13;road<=13;road++){
    for(let d=-60;d<60;d++){
      matrix.makeTranslation(road*ROAD_SPACING,.075,d*24);
      dashes.setMatrixAt(dashIndex++,matrix);
      matrix.makeRotationY(Math.PI/2);
      matrix.setPosition(d*24,.075,road*ROAD_SPACING);
      dashes.setMatrixAt(dashIndex++,matrix);
    }
  }
  dashes.instanceMatrix.needsUpdate=true;
  scene.add(dashes);

  const buildingColors=[0xc47662,0xd5a45f,0x789bad,0xa683ab,0x66a18c,0xb96f76];
  const buildingGeometry=new THREE.BoxGeometry(1,1,1);
  const buildingGroups=buildingColors.map(color=>
    new THREE.InstancedMesh(buildingGeometry,new THREE.MeshStandardMaterial({color,roughness:.82}),130)
  );
  const counts=buildingColors.map(()=>0);
  const facades=[];
  function pseudo(a,b){return Math.abs(Math.sin(a*91.17+b*47.31)*43758.5453)%1}
  for(let ix=-11;ix<11;ix++){
    for(let iz=-13;iz<13;iz++){
      const colorIndex=Math.abs(ix*3+iz*5)%buildingColors.length;
      const width=115+pseudo(ix,iz)*50;
      const depth=112+pseudo(iz,ix)*52;
      const height=22+pseudo(ix+4,iz-7)*95;
      const x=(ix+.5)*ROAD_SPACING;
      const z=(iz+.5)*ROAD_SPACING;
      const m=new THREE.Matrix4();
      m.compose(
        new THREE.Vector3(x,height/2,z),
        new THREE.Quaternion(),
        new THREE.Vector3(width,height,depth)
      );
      buildingGroups[colorIndex].setMatrixAt(counts[colorIndex]++,m);
      facades.push({ix,iz,x,z,width,depth,height,shop:pseudo(ix+19,iz-11)>.32});
    }
  }
  buildingGroups.forEach((group,index)=>{
    group.count=counts[index];group.castShadow=true;group.receiveShadow=true;scene.add(group);
  });

  const windowGeometry=new THREE.BoxGeometry(4.6,2.8,.18);
  const windowMaterial=new THREE.MeshStandardMaterial({
    color:0x9dd6eb,emissive:0x173546,metalness:.25,roughness:.2
  });
  const windows=new THREE.InstancedMesh(windowGeometry,windowMaterial,30000);
  const doorGeometry=new THREE.BoxGeometry(4.2,6.2,.28);
  const doors=new THREE.InstancedMesh(
    doorGeometry,
    new THREE.MeshStandardMaterial({color:0x51362a,metalness:.12,roughness:.65}),
    facades.length
  );
  const shopGlass=new THREE.InstancedMesh(
    new THREE.BoxGeometry(15,6.4,.3),
    new THREE.MeshStandardMaterial({color:0x7fd5e8,emissive:0x12394b,metalness:.3,roughness:.16}),
    facades.length
  );
  const awnings=new THREE.InstancedMesh(
    new THREE.BoxGeometry(17,.5,2.2),
    new THREE.MeshStandardMaterial({color:0xd93e47,roughness:.62}),
    facades.length
  );
  let windowCount=0,doorCount=0,shopCount=0;
  const identityRotation=new THREE.Quaternion();
  const sideRotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2);
  for(const building of facades){
    const floors=Math.max(2,Math.min(6,Math.floor((building.height-5)/8)));
    for(let floor=0;floor<floors;floor++){
      const y=7+floor*8;
      for(const side of [-1,1]){
        for(const offset of [-.23,.23]){
          matrix.compose(
            new THREE.Vector3(building.x+building.width*offset,y,building.z+side*(building.depth/2+.1)),
            identityRotation,new THREE.Vector3(1,1,1)
          );
          windows.setMatrixAt(windowCount++,matrix);
          matrix.compose(
            new THREE.Vector3(building.x+side*(building.width/2+.1),y,building.z+building.depth*offset),
            sideRotation,new THREE.Vector3(1,1,1)
          );
          windows.setMatrixAt(windowCount++,matrix);
        }
      }
    }
    matrix.compose(
      new THREE.Vector3(building.x-building.width*.28,3.1,building.z+building.depth/2+.18),
      identityRotation,new THREE.Vector3(1,1,1)
    );
    doors.setMatrixAt(doorCount++,matrix);
    if(building.shop){
      matrix.compose(
        new THREE.Vector3(building.x+building.width*.12,3.3,building.z+building.depth/2+.2),
        identityRotation,new THREE.Vector3(1,1,1)
      );
      shopGlass.setMatrixAt(shopCount,matrix);
      matrix.compose(
        new THREE.Vector3(building.x+building.width*.12,7.1,building.z+building.depth/2+1.15),
        identityRotation,new THREE.Vector3(1,1,1)
      );
      awnings.setMatrixAt(shopCount++,matrix);
    }
  }
  windows.count=windowCount;windows.instanceMatrix.needsUpdate=true;scene.add(windows);
  doors.count=doorCount;doors.instanceMatrix.needsUpdate=true;scene.add(doors);
  shopGlass.count=shopCount;shopGlass.instanceMatrix.needsUpdate=true;scene.add(shopGlass);
  awnings.count=shopCount;awnings.instanceMatrix.needsUpdate=true;scene.add(awnings);

  function shopTexture(name,color){
    const c=document.createElement('canvas');c.width=640;c.height=160;
    const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,640,160);
    g.strokeStyle='#fff';g.lineWidth=10;g.strokeRect(6,6,628,148);
    g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
    g.font='900 70px Arial';g.fillText(name,320,84);
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  }
  const shopNames=[
    ['BAR','#b9333d'],['FORNO','#b66b25'],['FARMACIA','#16834f'],
    ['ALIMENTARI','#2b6aa3'],['EDICOLA','#7650a3'],['ABBIGLIAMENTO','#a63d79'],
    ['PARRUCCHIERE','#c2185b'],['GELATERIA','#e07a1f'],['LIBRERIA','#4a5fc1'],
    ['FIORAIO','#2e8b57'],['PIZZERIA','#c0392b'],['GIOIELLERIA','#8e6b1f']
  ];
  const shopSigns=shopNames.map(([name,color])=>new THREE.InstancedMesh(
    new THREE.PlaneGeometry(26,5.2),
    new THREE.MeshBasicMaterial({map:shopTexture(name,color),transparent:true}),
    Math.ceil(facades.length/shopNames.length)
  ));
  const shopSignCounts=shopNames.map(()=>0);
  let visibleShopIndex=0;
  for(const building of facades){
    if(!building.shop)continue;
    const type=visibleShopIndex++%shopSigns.length;
    matrix.compose(
      new THREE.Vector3(building.x+building.width*.12,10.2,building.z+building.depth/2+.25),
      identityRotation,new THREE.Vector3(1,1,1)
    );
    shopSigns[type].setMatrixAt(shopSignCounts[type]++,matrix);
  }
  shopSigns.forEach((sign,index)=>{
    sign.count=shopSignCounts[index];sign.instanceMatrix.needsUpdate=true;scene.add(sign);
  });

  function createCar(color,label){
    const group=new THREE.Group();
    const bodyMaterial=new THREE.MeshStandardMaterial({color,metalness:.22,roughness:.38});
    const body=new THREE.Mesh(new THREE.BoxGeometry(3.5,1.05,6.4),bodyMaterial);
    body.position.y=1.05;body.castShadow=true;group.add(body);
    const cabin=new THREE.Mesh(
      new THREE.BoxGeometry(2.85,1.15,3.15),
      new THREE.MeshStandardMaterial({color:0x9fd8ed,metalness:.1,roughness:.22})
    );
    cabin.position.set(0,1.95,.2);cabin.castShadow=true;group.add(cabin);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(2.9,.18,3.2),bodyMaterial);
    roof.position.set(0,2.58,.2);group.add(roof);
    const wheelMaterial=new THREE.MeshStandardMaterial({color:0x111316,roughness:1});
    for(const x of [-1.8,1.8])for(const z of [-2.05,2.05]){
      const wheelMesh=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.42,16),wheelMaterial);
      wheelMesh.rotation.z=Math.PI/2;wheelMesh.position.set(x,.58,z);group.add(wheelMesh);
    }
    const rearMaterial=new THREE.MeshBasicMaterial({color:0xff2638});
    for(const x of [-1.18,1.18]){
      const light=new THREE.Mesh(new THREE.BoxGeometry(.48,.25,.08),rearMaterial);
      light.position.set(x,1.15,3.23);group.add(light);
    }
    group.userData={bodyMaterial,body,roof,label};
    return group;
  }

  const player=createCar(state.carColor,'TU');
  const ROUTE_START={x:8,z:2420};
  const ROUTE_SEGMENT=440;
  player.position.set(ROUTE_START.x,0,ROUTE_START.z);
  scene.add(player);
  let heading=0;
  let currentModel='';
  let currentColor='';
  let cameraReady=false;
  let cameraMode='cockpit';

  const trafficPalette=[0x2f78d0,0xe8e8e5,0xe0a21c,0x26333b,0xa83743,0x59a56b,0x8a58b8];
  const traffic3d=[];
  for(let i=0;i<42;i++){
    const car=createCar(trafficPalette[i%trafficPalette.length],'');
    const vertical=i%3!==0;
    car.userData.vertical=vertical;
    car.userData.speed=24+(i*7)%38;
    car.userData.direction=i%2?1:-1;
    if(vertical){
      car.position.x=((i%7)-3)*ROAD_SPACING+(car.userData.direction>0?-5.5:5.5);
      car.position.z=2300-(i*173)%4700;
      car.rotation.y=car.userData.direction>0?Math.PI:0;
    }else{
      car.position.z=((i%9)-4)*ROAD_SPACING+(car.userData.direction>0?5.5:-5.5);
      car.position.x=-2300+(i*211)%4700;
      car.rotation.y=car.userData.direction>0?-Math.PI/2:Math.PI/2;
    }
    scene.add(car);traffic3d.push(car);
  }

  function signTexture(type){
    const c=document.createElement('canvas');c.width=256;c.height=256;
    const g=c.getContext('2d');g.clearRect(0,0,256,256);
    g.textAlign='center';g.textBaseline='middle';g.font='900 66px Arial';
    if(type==='STOP'){
      g.fillStyle='#d9252e';g.strokeStyle='#fff';g.lineWidth=12;
      g.beginPath();
      for(let i=0;i<8;i++){
        const angle=Math.PI/8+i*Math.PI/4;
        const x=128+102*Math.cos(angle),y=128+102*Math.sin(angle);
        i?g.lineTo(x,y):g.moveTo(x,y);
      }
      g.closePath();g.fill();g.stroke();g.fillStyle='#fff';g.fillText('STOP',128,132);
    }else if(type==='50'){
      g.fillStyle='#fff';g.strokeStyle='#e02731';g.lineWidth=23;
      g.beginPath();g.arc(128,128,99,0,Math.PI*2);g.fill();g.stroke();
      g.fillStyle='#111';g.font='900 98px Arial';g.fillText('50',128,134);
    }else if(type==='PRECEDENZA'){
      g.fillStyle='#fff';g.strokeStyle='#e02731';g.lineWidth=20;
      g.beginPath();g.moveTo(128,231);g.lineTo(25,47);g.lineTo(231,47);g.closePath();g.fill();g.stroke();
    }else if(type==='ROTATORIA'){
      g.fillStyle='#176cc5';g.beginPath();g.arc(128,128,108,0,Math.PI*2);g.fill();
      g.fillStyle='#fff';g.font='900 125px Arial';g.fillText('↻',128,125);
    }else{
      g.fillStyle='#176cc5';g.fillRect(18,18,220,220);
      g.fillStyle='#fff';g.beginPath();g.moveTo(128,38);g.lineTo(37,214);g.lineTo(219,214);g.closePath();g.fill();
      g.fillStyle='#111';g.font='900 43px Arial';g.fillText('PEDONI',128,151);
    }
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  }

  function signLabelTexture(type){
    const labels={
      '50':'LIMITE 50 km/h',
      'PEDONI':'ATTRAVERSAMENTO PEDONALE',
      'PRECEDENZA':'DARE PRECEDENZA',
      'STOP':'FERMARSI - STOP',
      'ROTATORIA':'ROTATORIA'
    };
    const c=document.createElement('canvas');c.width=640;c.height=128;
    const g=c.getContext('2d');
    g.fillStyle='rgba(6,17,26,.92)';
    g.beginPath();g.roundRect(5,5,630,118,24);g.fill();
    g.strokeStyle='#aee7ff';g.lineWidth=5;g.stroke();
    g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
    g.font=type==='PEDONI'?'900 38px Arial':'900 46px Arial';
    g.fillText(labels[type],320,67);
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  }

  function createSign(type,x,z){
    const group=new THREE.Group();
    const pole=new THREE.Mesh(
      new THREE.CylinderGeometry(.12,.15,4.4,10),
      new THREE.MeshStandardMaterial({color:0x8b969e,metalness:.65,roughness:.3})
    );
    pole.position.y=2.2;group.add(pole);
    const face=new THREE.Sprite(new THREE.SpriteMaterial({map:signTexture(type),transparent:true}));
    face.position.y=5.2;face.scale.set(3.8,3.8,1);group.add(face);
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:signLabelTexture(type),transparent:true}));
    label.position.set(x<0?6.4:-6.4,5.2,0);label.scale.set(10,2,1);group.add(label);
    if(matchMedia('(max-width:850px)').matches)label.visible=false;
    group.position.set(x,0,z);group.userData.type=type;group.userData.label=label;scene.add(group);return group;
  }

  const roadSigns=[];
  const signTypes=['50','PEDONI','PRECEDENZA','STOP','ROTATORIA'];
  for(let i=0;i<34;i++){
    const z=2320-i*155;
    roadSigns.push(createSign(signTypes[i%signTypes.length],i%2?25:-25,z));
  }
  for(let i=0;i<18;i++){
    const x=-1870+i*220;
    const z=((i%7)-3)*ROAD_SPACING+(i%2?25:-25);
    roadSigns.push(createSign(signTypes[(i+2)%signTypes.length],x,z));
  }
  let lastSpokenSign=null;

  // --- Persone: passanti sul marciapiede + pedoni che attraversano agli attraversamenti ---
  const pedestrians=[];
  const skinTones=[0xe8b98a,0xc98d5f,0x8a5a3a,0xf0c9a0];
  const outfitColors=[0xd94f4f,0x3f7fd9,0x2e9e5b,0xe0a52a,0x7a4fbf,0x2a2f36,0xe8e4dc,0xc25a9c];
  function createPerson(outfitColor){
    const group=new THREE.Group();
    const body=new THREE.Mesh(
      new THREE.CylinderGeometry(.32,.38,1.15,8),
      new THREE.MeshStandardMaterial({color:outfitColor,roughness:.85})
    );
    body.position.y=.85;body.castShadow=true;group.add(body);
    const head=new THREE.Mesh(
      new THREE.SphereGeometry(.26,10,10),
      new THREE.MeshStandardMaterial({color:skinTones[Math.floor(Math.random()*skinTones.length)],roughness:.7})
    );
    head.position.y=1.65;group.add(head);
    return group;
  }
  function randomOutfit(){return outfitColors[Math.floor(Math.random()*outfitColors.length)]}

  for(const building of facades){
    if(!building.shop||Math.random()>.4)continue;
    const roadZ=(building.iz+1)*ROAD_SPACING;
    const walkZ=roadZ-23;
    const range=Math.min(40,building.width*.7);
    const person=createPerson(randomOutfit());
    person.position.set(building.x,0,walkZ);
    person.userData={mode:'stroll',baseX:building.x,range,speed:.85+Math.random()*.55,dir:Math.random()<.5?1:-1};
    scene.add(person);pedestrians.push(person);
  }

  function nearestMultiple(v,m){return Math.round(v/m)*m}
  function nearRoadOffset(v){const d=Math.abs(v-nearestMultiple(v,ROAD_SPACING));return d>15&&d<35}
  for(const sign of roadSigns){
    if(sign.userData.type!=='PEDONI')continue;
    const axis=nearRoadOffset(sign.position.x)?'x':'z';
    const roadCenter=axis==='x'?nearestMultiple(sign.position.x,ROAD_SPACING):nearestMultiple(sign.position.z,ROAD_SPACING);
    const fixedCoord=axis==='x'?sign.position.z:sign.position.x;
    const startSide=Math.random()<.5?1:-1;
    const person=createPerson(randomOutfit());
    if(axis==='x')person.position.set(roadCenter+startSide*23,0,fixedCoord);
    else person.position.set(fixedCoord,0,roadCenter+startSide*23);
    person.userData={mode:'crossing',axis,roadCenter,fixedCoord,side:startSide,phase:'wait',timer:1+Math.random()*5};
    scene.add(person);pedestrians.push(person);
  }

  function updatePedestrians(dt){
    for(const person of pedestrians){
      const d=person.userData;
      if(d.mode==='stroll'){
        person.position.x+=d.speed*dt*d.dir;
        person.rotation.y=d.dir>0?Math.PI/2:-Math.PI/2;
        if(person.position.x>d.baseX+d.range/2)d.dir=-1;
        if(person.position.x<d.baseX-d.range/2)d.dir=1;
        continue;
      }
      if(d.phase==='wait'){
        d.timer-=dt;
        if(d.timer<=0)d.phase='cross';
        continue;
      }
      const dir=d.side>0?-1:1;
      const moveAmt=1.15*dt*dir;
      if(d.axis==='x'){person.position.x+=moveAmt;person.rotation.y=dir>0?Math.PI/2:-Math.PI/2}
      else{person.position.z+=moveAmt;person.rotation.y=dir>0?0:Math.PI}
      const rel=(d.axis==='x'?person.position.x:person.position.z)-d.roadCenter;
      if(dir>0&&rel>=23){d.side=1;d.phase='wait';d.timer=3+Math.random()*4}
      else if(dir<0&&rel<=-23){d.side=-1;d.phase='wait';d.timer=3+Math.random()*4}
    }
  }

  const finish=new THREE.Group();
  const poleMaterial=new THREE.MeshStandardMaterial({color:0xe8eef2,metalness:.4,roughness:.35});
  for(const x of [-12,12]){
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.28,.35,8,12),poleMaterial);
    pole.position.set(x,4,0);finish.add(pole);
  }
  for(let i=0;i<12;i++){
    const tile=new THREE.Mesh(
      new THREE.BoxGeometry(2,.18,1.2),
      new THREE.MeshBasicMaterial({color:i%2?0xffffff:0x111111})
    );
    tile.position.set(-11+i*2,8,0);finish.add(tile);
  }
  finish.visible=false;scene.add(finish);

  const arrowShape=new THREE.Shape();
  arrowShape.moveTo(0,-5);arrowShape.lineTo(2.2,-1);arrowShape.lineTo(1,-1);
  arrowShape.lineTo(1,4);arrowShape.lineTo(-1,4);arrowShape.lineTo(-1,-1);
  arrowShape.lineTo(-2.2,-1);arrowShape.closePath();
  const roadArrow=new THREE.Mesh(
    new THREE.ShapeGeometry(arrowShape),
    new THREE.MeshBasicMaterial({color:0x35aaff,transparent:true,opacity:.82,side:THREE.DoubleSide})
  );
  roadArrow.rotation.x=-Math.PI/2;roadArrow.position.y=.16;scene.add(roadArrow);

  function nearestRoadDistance(value){
    return Math.abs(((value+ROAD_SPACING/2)%ROAD_SPACING+ROAD_SPACING)%ROAD_SPACING-ROAD_SPACING/2);
  }

  function resize3D(){
    const rect=canvas3d.getBoundingClientRect();
    renderer.setSize(rect.width,rect.height,false);
    camera.aspect=rect.width/Math.max(1,rect.height);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize',resize3D);resize3D();

  function updatePlayerAppearance(){
    if(currentColor!==state.carColor){
      player.userData.bodyMaterial.color.set(state.carColor);
      currentColor=state.carColor;
    }
    if(currentModel!==state.carModel){
      const scale=state.carModel==='city'?new THREE.Vector3(.9,.95,.86):
        state.carModel==='suv'?new THREE.Vector3(1.12,1.22,1.12):new THREE.Vector3(1,1,1.08);
      player.scale.copy(scale);currentModel=state.carModel;
    }
  }

  let routeSegments=[];
  let routePoints=[];
  let navigationProgress=0;
  let navigationSegment=0;
  let wasOffRoute=false;

  function buildRoute(){
    routeSegments=[];routePoints=[{x:ROUTE_START.x,z:ROUTE_START.z}];
    navigationProgress=0;navigationSegment=0;wasOffRoute=false;
    const maneuvers=routes[state.route].steps.slice(0,-1);
    const directions=[
      {x:0,z:-1},
      {x:1,z:0},
      {x:0,z:1},
      {x:-1,z:0}
    ];
    let direction=0,total=0,current={x:ROUTE_START.x,z:ROUTE_START.z},index=0;
    while(total<ROUTE_LENGTH){
      const length=Math.min(ROUTE_SEGMENT,ROUTE_LENGTH-total);
      const vector=directions[direction];
      const next={x:current.x+vector.x*length,z:current.z+vector.z*length};
      routeSegments.push({
        a:current,b:next,start:total,end:total+length,
        step:index%maneuvers.length
      });
      routePoints.push(next);total+=length;
      const symbol=maneuvers[index%maneuvers.length][0];
      if(symbol==='➡️'||symbol==='↻')direction=(direction+1)%4;
      if(symbol==='⬅️')direction=(direction+3)%4;
      current=next;index++;
    }
  }

  function updateNavigation(){
    let best=null;
    const first=Math.max(0,navigationSegment-1);
    const last=Math.min(routeSegments.length-1,navigationSegment+2);
    for(let i=first;i<=last;i++){
      const segment=routeSegments[i];
      const dx=segment.b.x-segment.a.x,dz=segment.b.z-segment.a.z;
      const lengthSquared=dx*dx+dz*dz;
      const t=Math.max(0,Math.min(1,((player.position.x-segment.a.x)*dx+(player.position.z-segment.a.z)*dz)/lengthSquared));
      const x=segment.a.x+dx*t,z=segment.a.z+dz*t;
      const distance=Math.hypot(player.position.x-x,player.position.z-z);
      if(!best||distance<best.distance)best={segment,index:i,t,distance};
    }
    const offRoute=best.distance>ROAD_WIDTH*.63;
    if(!offRoute){
      const projected=best.segment.start+(best.segment.end-best.segment.start)*best.t;
      if(projected>=navigationProgress-15){
        navigationProgress=Math.max(navigationProgress,projected);
        navigationSegment=best.index;
        if(best.t>.97&&navigationSegment<routeSegments.length-1)navigationSegment++;
      }
    }
    const active=routeSegments[Math.min(navigationSegment,routeSegments.length-1)];
    window.real3DNavigation={
      offRoute,
      progress:navigationProgress,
      step:active.step,
      distanceToManeuver:Math.max(0,active.end-navigationProgress)
    };
    if(offRoute&&!wasOffRoute){
      speakNavigation('Hai sbagliato strada. Torna verso la linea azzurra del percorso.');
      setMessage('GPS: percorso sbagliato. Torna sulla linea azzurra.');
    }else if(!offRoute&&wasOffRoute){
      speakNavigation('Sei tornata sul percorso corretto.');
    }
    wasOffRoute=offRoute;
  }

  function drawMiniMap(){
    const width=mini.width,height=mini.height;
    miniCtx.clearRect(0,0,width,height);
    miniCtx.fillStyle='#09131b';miniCtx.fillRect(0,0,width,height);
    miniCtx.strokeStyle='#516574';miniCtx.lineWidth=8;
    const scale=.28;
    const offsetX=((width/2-player.position.x*scale)%(ROAD_SPACING*scale)+ROAD_SPACING*scale)%(ROAD_SPACING*scale);
    const offsetZ=((height/2-player.position.z*scale)%(ROAD_SPACING*scale)+ROAD_SPACING*scale)%(ROAD_SPACING*scale);
    for(let x=-offsetX;x<width;x+=ROAD_SPACING*scale){miniCtx.beginPath();miniCtx.moveTo(x,0);miniCtx.lineTo(x,height);miniCtx.stroke()}
    for(let y=offsetZ;y<height;y+=ROAD_SPACING*scale){miniCtx.beginPath();miniCtx.moveTo(0,y);miniCtx.lineTo(width,y);miniCtx.stroke()}
    for(let y=offsetZ-ROAD_SPACING*scale;y>0;y-=ROAD_SPACING*scale){miniCtx.beginPath();miniCtx.moveTo(0,y);miniCtx.lineTo(width,y);miniCtx.stroke()}
    miniCtx.strokeStyle='#36b7ff';miniCtx.lineWidth=5;miniCtx.lineCap='round';miniCtx.lineJoin='round';
    miniCtx.beginPath();
    routePoints.forEach((point,index)=>{
      const x=width/2+(point.x-player.position.x)*scale;
      const y=height/2+(point.z-player.position.z)*scale;
      index?miniCtx.lineTo(x,y):miniCtx.moveTo(x,y);
    });
    miniCtx.stroke();
    const destination=routePoints[routePoints.length-1];
    const destinationX=width/2+(destination.x-player.position.x)*scale;
    const destinationY=height/2+(destination.z-player.position.z)*scale;
    miniCtx.fillStyle='#5af0a5';miniCtx.beginPath();miniCtx.arc(destinationX,destinationY,7,0,Math.PI*2);miniCtx.fill();
    miniCtx.save();miniCtx.translate(width/2,height/2);miniCtx.rotate(heading);
    miniCtx.fillStyle='#ff3646';miniCtx.beginPath();miniCtx.moveTo(0,-15);miniCtx.lineTo(10,12);miniCtx.lineTo(0,7);miniCtx.lineTo(-10,12);miniCtx.closePath();miniCtx.fill();
    miniCtx.restore();
    miniCtx.fillStyle='#fff';miniCtx.font='bold 17px Segoe UI';miniCtx.fillText('MAPPA GPS',10,24);
    miniCtx.fillStyle='#ff8790';miniCtx.font='bold 14px Segoe UI';miniCtx.fillText('SEI QUI',width/2+14,height/2-17);
    if(window.real3DNavigation&&window.real3DNavigation.offRoute){
      miniCtx.fillStyle='#ffdf51';miniCtx.font='900 18px Segoe UI';miniCtx.fillText('FUORI PERCORSO',10,height-12);
    }
  }

  window.reset3DRoute=function(){
    player.position.set(ROUTE_START.x,0,ROUTE_START.z);heading=0;
    buildRoute();
  };
  buildRoute();

  // --- Esercizi di parcheggio (area delimitata / manovra a esse tra due auto) ---
  const PARK_BASE={x:0,z:1200};
  let parkExercise=null;
  window.parkExerciseActive=false;

  function setTrafficVisible(visible){
    traffic3d.forEach(car=>car.visible=visible);
  }

  function zoneTexture(label){
    const c=document.createElement('canvas');c.width=256;c.height=256;
    const g=c.getContext('2d');g.clearRect(0,0,256,256);
    g.fillStyle='rgba(35,120,255,.22)';g.fillRect(10,10,236,236);
    g.strokeStyle='#2f8fff';g.lineWidth=18;
    g.strokeRect(10,10,236,236);
    if(label){
      g.fillStyle='#eaf4ff';g.font='900 120px Arial';g.textAlign='center';g.textBaseline='middle';
      g.fillText(label,128,138);
    }
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  }

  function createZoneMarker(center,angle,halfW,halfL,label){
    const plane=new THREE.Mesh(
      new THREE.PlaneGeometry(halfW*2,halfL*2),
      new THREE.MeshBasicMaterial({map:zoneTexture(label),transparent:true})
    );
    plane.rotation.set(-Math.PI/2,0,angle);
    plane.position.set(center.x,.05,center.z);
    scene.add(plane);
    return plane;
  }

  function removeParkExercise(){
    if(!parkExercise)return;
    parkExercise.cars.forEach(car=>scene.remove(car));
    if(parkExercise.marker)scene.remove(parkExercise.marker);
    parkExercise=null;
    window.parkExerciseActive=false;
    setTrafficVisible(true);
  }

  function teleportPlayerForExercise(){
    player.position.set(PARK_BASE.x-6,0,PARK_BASE.z-50);
    heading=Math.PI;player.rotation.y=heading;
    cameraReady=false;
    window.parkExerciseActive=true;
    setTrafficVisible(false);
  }

  function buildBayExercise(){
    removeParkExercise();
    const angle=Math.PI/2;
    const center={x:PARK_BASE.x+12,z:PARK_BASE.z};
    const halfW=2.2,halfL=4;
    const plane=createZoneMarker(center,angle,halfW,halfL,'P');
    parkExercise={type:'bay',center,angle,halfW,halfL,cars:[],marker:plane,done:false};
    teleportPlayerForExercise();
  }

  function buildParallelExercise(){
    removeParkExercise();
    const angle=0;
    const laneX=PARK_BASE.x+8;
    const gap=9.6;
    const halfW=2,halfL=gap/2-.4;
    const center={x:laneX,z:PARK_BASE.z};
    const carBehind=createCar(0x2f78d0,'');
    const carAhead=createCar(0xededeb,'');
    carBehind.position.set(laneX,0,PARK_BASE.z-(gap/2+3.4));
    carAhead.position.set(laneX,0,PARK_BASE.z+(gap/2+3.4));
    scene.add(carBehind);scene.add(carAhead);
    const marker=createZoneMarker(center,angle,halfW,halfL,null);
    parkExercise={
      type:'parallel',center,angle,halfW,halfL,
      cars:[carBehind,carAhead],marker,done:false
    };
    teleportPlayerForExercise();
  }

  function updateParkingExercise(){
    if(!parkExercise||parkExercise.done)return;
    for(const car of parkExercise.cars){
      if(car.position.distanceTo(player.position)<4.2){
        setMessage('Hai toccato un’auto! Fai manovra più lentamente e controlla gli specchietti.');
        return;
      }
    }
    const dx=player.position.x-parkExercise.center.x;
    const dz=player.position.z-parkExercise.center.z;
    const cos=Math.cos(-parkExercise.angle),sin=Math.sin(-parkExercise.angle);
    const localX=dx*cos-dz*sin;
    const localZ=dx*sin+dz*cos;
    const withinZone=Math.abs(localX)<parkExercise.halfW&&Math.abs(localZ)<parkExercise.halfL;
    let headingDiff=((heading-parkExercise.angle)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
    headingDiff=Math.abs(headingDiff);
    const aligned=headingDiff<.3||Math.abs(headingDiff-Math.PI)<.3;
    if(withinZone&&aligned&&state.speed<1.5){
      parkExercise.done=true;
      setMessage('🅿️ Parcheggio riuscito! Ottimo lavoro.',true);
      speakNavigation('Parcheggio riuscito. Ottimo lavoro.');
      if(window.onParkingSuccess)window.onParkingSuccess();
    }else if(withinZone&&!aligned){
      setMessage('Sei nell’area: raddrizza l’auto in linea con le righe.');
    }else{
      setMessage(parkExercise.type==='parallel'
        ? 'Manovra a esse: avvicinati, poi fai retromarcia lenta sterzando verso lo spazio libero.'
        : 'Avvicinati all’area di parcheggio e allinea l’auto dentro le righe.');
    }
  }

  window.startParkingExercise=function(type){
    if(type==='parallel')buildParallelExercise();
    else buildBayExercise();
  };
  window.endParkingExercise=function(){
    removeParkExercise();
    window.reset3DRoute();
  };

  window.renderDriving3D=function(dt){
    updatePlayerAppearance();
    if(state.raining){scene.fog.near=55;scene.fog.far=300;scene.background.setHex(0x5b6b76)}
    else{scene.fog.near=180;scene.fog.far=780;scene.background.setHex(0x87c9ee)}
    const direction=state.gear==='R'?-1:1;
    if(state.engine&&state.seatbelt&&!state.handbrake&&state.gear!=='P'&&state.speed>0){
      heading+=state.steering*Math.min(1.05,.32+state.speed*.012)*dt*direction;
      const movement=state.speed*dt*1.25*direction;
      player.position.x+=Math.sin(heading)*movement;
      player.position.z-=Math.cos(heading)*movement;
    }
    player.rotation.y=heading;
    const forward=new THREE.Vector3(Math.sin(heading),0,-Math.cos(heading));

    if(parkExercise){
      updateParkingExercise();
      window.real3DOffRoad=false;
      window.real3DCollision=false;
      finish.visible=false;
      roadArrow.visible=false;
    }else{
      roadArrow.visible=true;
      updateNavigation();

      const onRoad=Math.min(nearestRoadDistance(player.position.x),nearestRoadDistance(player.position.z))<ROAD_WIDTH*.58;
      window.real3DOffRoad=!onRoad;
      window.real3DCollision=false;

      for(const car of traffic3d){
        const movement=car.userData.speed*dt*.35*car.userData.direction;
        if(car.userData.vertical){
          car.position.z+=movement;
          if(car.position.z>3000)car.position.z=-3000;
          if(car.position.z<-3000)car.position.z=3000;
        }else{
          car.position.x+=movement;
          if(car.position.x>3000)car.position.x=-3000;
          if(car.position.x<-3000)car.position.x=3000;
        }
        if(car.position.distanceTo(player.position)<5.2)window.real3DCollision=true;
      }

      updatePedestrians(dt);
      let nearestCrossing=null;
      for(const person of pedestrians){
        if(person.userData.mode!=='crossing'||person.userData.phase!=='cross')continue;
        const distance=person.position.distanceTo(player.position);
        if(distance<14&&(!nearestCrossing||distance<nearestCrossing.distance))nearestCrossing={person,distance};
      }
      if(nearestCrossing){
        if(nearestCrossing.distance<3.5){
          setMessage('⚠️ Hai rischiato di investire un pedone! Fermati sempre quando attraversano.');
          window.real3DCollision=true;
        }else if(state.speed>8){
          setMessage('Attraversamento pedonale: rallenta, un pedone sta attraversando.');
        }else{
          setMessage('Pedone che attraversa: aspetta che finisca, poi riparti.',true);
        }
      }

      let closestSign=null;
      for(const sign of roadSigns){
        const distance=sign.position.distanceTo(player.position);
        if(distance<34&&(!closestSign||distance<closestSign.distance))closestSign={sign,distance};
      }
      if(closestSign){
        const type=closestSign.sign.userData.type;
        if(!nearestCrossing&&type==='50'&&state.speed>50)setMessage('Limite 50 km/h: rallenta.');
        if(!nearestCrossing&&type==='STOP'&&state.speed>5)setMessage('STOP: arresta completamente la macchina.');
        if(lastSpokenSign!==closestSign.sign){
          lastSpokenSign=closestSign.sign;
          const messages={
            '50':'Limite di velocità, 50 chilometri orari.',
            'PEDONI':'Attenzione, attraversamento pedonale.',
            'PRECEDENZA':'Dare precedenza al prossimo incrocio.',
            'STOP':'Stop. Preparati a fermarti.',
            'ROTATORIA':'Rotatoria. Dai precedenza ai veicoli già dentro.'
          };
          speakNavigation(messages[type]);
        }
      }else if(lastSpokenSign&&lastSpokenSign.position.distanceTo(player.position)>55){
        lastSpokenSign=null;
      }

      const travelled=navigationProgress;
      const remaining=Math.max(0,ROUTE_LENGTH-travelled);
      finish.visible=remaining<520&&!state.routeCompleted;
      if(finish.visible){
        finish.position.copy(player.position).addScaledVector(forward,Math.max(18,remaining));
        finish.rotation.y=heading;
      }

      const steps=routes[state.route].steps;
      const step=remaining<=FINISH_APPROACH?steps.length-1:routeSegments[Math.min(navigationSegment,routeSegments.length-1)].step;
      const symbol=steps[step][0];
      const offset=symbol==='⬅️'?-Math.PI/2:symbol==='➡️'?Math.PI/2:symbol==='↻'?Math.PI/2:0;
      roadArrow.position.copy(player.position).addScaledVector(forward,27);
      roadArrow.position.y=.18;
      roadArrow.rotation.set(-Math.PI/2,0,Math.PI-heading-offset);
    }

    if(cameraMode==='top'){
      player.visible=true;
      camera.up.set(0,0,-1);
      camera.position.set(player.position.x,42,player.position.z);
      camera.lookAt(player.position.x,0,player.position.z);
    }else if(cameraMode==='cockpit'){
      camera.up.set(0,1,0);
      player.visible=false;
      camera.position.copy(player.position).addScaledVector(forward,.4).add(new THREE.Vector3(0,1.75,0));
      camera.lookAt(player.position.clone().addScaledVector(forward,20).add(new THREE.Vector3(0,1.75,0)));
    }else{
      camera.up.set(0,1,0);
      player.visible=true;
      const cameraTarget=player.position.clone().addScaledVector(forward,-20).add(new THREE.Vector3(0,8.5,0));
      if(!cameraReady){camera.position.copy(cameraTarget);cameraReady=true}
      else camera.position.lerp(cameraTarget,1-Math.pow(.002,dt));
      camera.lookAt(player.position.clone().addScaledVector(forward,1).add(new THREE.Vector3(0,1.4,0)));
    }

    drawMiniMap();
    renderer.render(scene,camera);
  };

  window.setCameraMode=function(mode){
    cameraMode=(mode==='chase'||mode==='top')?mode:'cockpit';
    cameraReady=false;
  };

  canvas2d.style.visibility='hidden';
  window.real3DActive=true;
})();

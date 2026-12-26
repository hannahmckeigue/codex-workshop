import {avatars, width, height} from './trail.mjs';

export const view = {width: 480, height: 270};
const layer = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});
const rect = (g, color, x, y, w, h) => {
  g.fillStyle = color;
  g.fillRect(Math.floor(x), Math.floor(y), w, h);
};

function polygon(g, color, points) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], index) => index ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath();
  g.fill();
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function fir(g, x, y, size, dark, light, snow) {
  rect(g, '#493e4a', x - 2, y - size / 2, 4, size / 2);
  for (let row = 0; row < size * .87; row += 2) {
    const tier = Math.floor(row / (size * .25));
    const spread = Math.floor(1 + tier * size * .077 + (row % (size * .25)) * .66);
    const top = y - size + row;
    rect(g, dark, x - spread, top, spread * 2 + 1, 2);
    rect(g, light, x - spread + 1, top, Math.floor(spread * .92), 2);
    if (row < 6 || row % 12 < 4) rect(g, snow, x - spread + 2, top, Math.max(1, Math.floor(spread * .81)), 2);
  }
}

function glow(g, x, y, radius, color) {
  const fade = g.createRadialGradient(x, y, 1, x, y, radius);
  fade.addColorStop(0, color);
  fade.addColorStop(1, 'transparent');
  g.fillStyle = fade;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function chalet(g, x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  rect(g, '#34334a', -54, -3, 120, 8);
  rect(g, '#422c35', -48, -43, 104, 43);
  for (let j = -43; j < 0; j += 5) {
    rect(g, '#684139', -46, j, 101, 3);
    rect(g, '#9d6148', -45, j, 43, 1);
  }
  rect(g, '#4d3540', 13, -81, 10, 33);
  rect(g, '#8e879e', 11, -83, 14, 4);
  for (let row = 0; row < 41; row++) {
    rect(g, '#d3d2e3', -10 - row, -78 + row, 22 + row * 2, 1);
    rect(g, '#7793b0', 4 + row, -78 + row, 40 - Math.floor(row * .4), 1);
    if (row > 6) rect(g, '#adbfda', -9 - row, -78 + row, 4, 1);
  }
  polygon(g, '#46313a', [[-5,-74],[-48,-33],[39,-33]]);
  polygon(g, '#744536', [[-5,-67],[-39,-35],[31,-35]]);
  for (let row = 0; row < 6; row++) rect(g, '#523741', -9-row*5, -60+row*5, 8+row*10, 2);
  rect(g, '#392a36', -10, -29, 19, 29);
  rect(g, '#ae6a47', -7, -26, 13, 26);
  rect(g, '#ffcd89', 2, -12, 2, 2);
  for (const [wx, wy] of [[-36,-28],[21,-27],[-10,-50]]) {
    glow(g, wx + 6, wy + 5, 17, '#ffac4e83');
    rect(g, '#412d39', wx-2, wy-2, 17, 16);
    rect(g, '#ffbd69', wx, wy, 13, 12);
    rect(g, '#ffe1a1', wx+1, wy+1, 5, 5);
    rect(g, '#8a5140', wx+6, wy, 1, 12);
    rect(g, '#8a5140', wx, wy+6, 13, 1);
  }
  rect(g, '#6b4c49', -17, 0, 35, 3);
  rect(g, '#a38987', -20, 3, 42, 2);
  g.restore();
}

export function portrait(g, index, x, y, walk = 0, direction = 1) {
  const {coat, hat, skin, shape} = avatars[index];
  rect(g, '#29364b66', x - 8, y - 1, 16, 4);
  rect(g, '#262a3a', x-6, y-18, 12, 15);
  rect(g, coat, x-5, y-13, 10, 9);
  rect(g, coat, x-7, y-12, 3, 7);
  rect(g, coat, x+4, y-12, 3, 7);
  rect(g, skin, x-4, y-20, 8, 7);
  rect(g, '#25273b', x + direction - 1, y-17, 1, 1);
  rect(g, '#25273b', x + direction + 2, y-17, 1, 1);
  rect(g, hat, x-5, y-23, 10, 4);
  rect(g, hat, x-6, y-20, 12, 2);
  if (shape === 'hood' || shape === 'flaps') {
    rect(g, hat, x-6, y-18, 2, 5);
    rect(g, hat, x+4, y-18, 2, 5);
  }
  if (shape === 'pom') rect(g, '#ffe0ca', x-2, y-26, 4, 3);
  if (shape === 'scarf') rect(g, hat, x+4, y-13, 6, 3);
  rect(g, hat, x-5, y-13, 10, 2);
  rect(g, '#292d3f', x-5, y-5 + walk, 4, 5);
  rect(g, '#292d3f', x+1, y-5 - walk, 4, 5);
  rect(g, '#f4d8ae', x, y-9, 1, 1);
}

export function pet(g, index, x, y, step = 0) {
  rect(g, '#26324866', x-9, y, 19, 3);
  if (index === 0) {
    rect(g, '#685361', x-6, y-12, 12, 11);
    rect(g, '#ae9183', x-7, y-15, 14, 7);
    rect(g, '#ae9183', x-7, y-17, 3, 3);
    rect(g, '#ae9183', x+4, y-17, 3, 3);
    rect(g, '#e6cfb1', x-5, y-13, 10, 10);
    rect(g, '#332b3a', x-4, y-12, 2, 2);
    rect(g, '#332b3a', x+2, y-12, 2, 2);
    rect(g, '#df9a62', x-1, y-10, 2, 2);
    rect(g, '#997784', x-8, y-9+step, 3, 6);
    rect(g, '#997784', x+5, y-9+step, 3, 6);
    rect(g, '#deaa71', x-4, y-2, 3, 2);
    rect(g, '#deaa71', x+1, y-2, 3, 2);
  } else if (index === 1) {
    rect(g, '#9c614a', x-9, y-8, 15, 7);
    rect(g, '#c78b59', x-8, y-9, 12, 5);
    rect(g, '#c78b59', x-12, y-11+step, 4, 3);
    rect(g, '#c78b59', x+1, y-13, 9, 9);
    rect(g, '#794c43', x, y-13, 3, 6);
    rect(g, '#fac78f', x+5, y-8, 7, 4);
    rect(g, '#352939', x+10, y-8, 2, 2);
    rect(g, '#352939', x+6, y-11, 2, 2);
    rect(g, '#d4586c', x+2, y-6, 3, 4);
    rect(g, '#9c614a', x-8, y-3+step, 3, 4);
    rect(g, '#9c614a', x+3, y-3-step, 3, 4);
  } else {
    rect(g, '#28263d', x-7, y-7, 13, 6);
    rect(g, '#403953', x-7, y-8, 12, 3);
    rect(g, '#28263d', x+1, y-13, 9, 8);
    rect(g, '#28263d', x+1, y-16, 2, 4);
    rect(g, '#28263d', x+8, y-16, 2, 4);
    rect(g, '#403953', x-10, y-10+step, 4, 3);
    rect(g, '#403953', x-11, y-14+step, 2, 5);
    rect(g, '#f3d388', x+3, y-11, 2, 1);
    rect(g, '#f3d388', x+7, y-11, 2, 1);
    rect(g, '#28263d', x-6, y-3+step, 2, 4);
    rect(g, '#28263d', x+4, y-3-step, 2, 4);
  }
}

export function imp(g, x, y, step) {
  rect(g,'#393d6755',x-13,y,26,5);
  rect(g,'#4b4267',x-10,y-13,20,12);
  rect(g,'#686291',x-13,y-17,26,10);
  rect(g,'#67608d',x-12,y-25,4,10);
  rect(g,'#67608d',x+8,y-25,4,10);
  rect(g,'#b3c5de',x-10,y-23,3,5);
  rect(g,'#b3c5de',x+9,y-23,3,5);
  rect(g,'#c9d9ef',x-7,y-19,14,4);
  rect(g,'#ffe4a2',x-7,y-13,4,3);
  rect(g,'#ffe4a2',x+3,y-13,4,3);
  rect(g,'#403955',x-8,y-3+step,5,5);
  rect(g,'#403955',x+3,y-3-step,5,5);
}

export function hearthArt(avatar, companion) {
  const canvas = layer(view.width, view.height);
  const g = canvas.getContext('2d');
  const rng = random(317);
  rect(g,'#493343',0,0,480,270);
  for(let y=0;y<162;y+=11) {
    rect(g, y%3 ? '#63414c' : '#754951',0,y,480,8);
    rect(g,'#885656',0,y,480,1);
  }
  for(let y=162;y<270;y+=9) {
    rect(g, y%3 ? '#6f4a4c' : '#794d49',0,y,480,8);
    rect(g,'#845952',0,y,480,1);
    for(let x=(y%5)*13;x<480;x+=60) rect(g,'#503744',x,y,1,8);
  }
  for(let j=0;j<160;j++) rect(g,'#321f302a',rng()*480,rng()*270,5+rng()*17,1);
  rect(g,'#322b45',239,37,78,85);
  rect(g,'#52658d',244,42,68,74);
  for(let j=0;j<32;j++) rect(g,'#c6cfe5',246+rng()*63,44+rng()*68,2,2);
  polygon(g,'#b5b8d1',[[244,109],[267,87],[288,107],[311,98],[311,116],[244,116]]);
  rect(g,'#80565a',275,40,5,79);
  rect(g,'#80565a',241,76,73,4);
  rect(g,'#a27369',234,118,88,5);
  glow(g,383,163,102,'#ffa95b94');
  for(let y=74;y<180;y+=8) {
    rect(g,'#5f4751',330,y,106,7);
    for(let x=332+(y%3)*4;x<430;x+=13) rect(g,'#ad7a6d',x,y,11,3);
  }
  rect(g,'#281f31',349,117,69,61);
  rect(g,'#985b54',325,105,116,7);
  rect(g,'#b7816a',325,104,116,2);
  rect(g,'#473344',323,172,120,8);
  glow(g,383,153,42,'#ffac648f');
  polygon(g,'#ec8053',[[358,169],[363,152],[368,156],[375,135],[380,142],[390,127],[396,151],[402,144],[409,168]]);
  polygon(g,'#ffd08a',[[367,167],[375,154],[381,158],[389,141],[395,159],[403,168]]);
  rect(g,'#63392e',359,167,50,3);
  polygon(g,'#88576a',[[305,194],[415,194],[457,242],[270,242]]);
  polygon(g,'#b78582',[[311,199],[409,199],[445,237],[281,237]]);
  for(let y=205;y<232;y+=5) rect(g,'#9d686f',313,y,95,2);
  portrait(g,avatar,367,214);
  pet(g,companion,389,222);
  return canvas;
}

export function coverArt() {
  const canvas = layer(view.width, view.height);
  const g = canvas.getContext('2d');
  const rng = random(993);
  for (let y = 0; y < 180; y += 3) {
    rect(g, `rgb(${22+y*.42},${30+y*.23},${58+y*.27})`, 0, y, 480, 3);
  }
  glow(g, 365, 60, 70, '#fdd2aa4d');
  for (let row = -26; row <= 26; row++) {
    const span = Math.floor(Math.sqrt(26*26-row*row));
    rect(g, '#f6dbbd', 366-span, 58+row, span*2+1, 1);
    if (row % 5 === 0) rect(g, '#dec2b8', 366-span+2, 58+row, Math.min(span*2, 14), 1);
  }
  for (let i = 0; i < 135; i++) rect(g, i%4 ? '#a6a8c8' : '#fff0d0', rng()*480, rng()*132, 1+i%2, 1+i%2);
  polygon(g,'#4c5074',[[0,143],[60,105],[118,125],[219,61],[279,124],[335,96],[390,130],[442,78],[480,113],[480,204],[0,204]]);
  polygon(g,'#81758e',[[149,107],[219,61],[259,101],[233,99],[218,81],[210,95],[190,96],[181,108]]);
  polygon(g,'#9a8296',[[409,106],[442,78],[472,105],[454,103],[441,92],[430,102]]);
  polygon(g,'#333d5a',[[0,116],[93,152],[157,139],[252,170],[317,138],[434,120],[480,139],[480,270],[0,270]]);
  for (let i = 0; i < 78; i++) {
    const x = i*6 + rng()*6;
    const y = 166 + 27*Math.sin(x/111) + rng()*14;
    fir(g,x,y,15+rng()*24,'#26384e','#344d60','#758ba3');
  }
  polygon(g,'#8196b3',[[0,191],[111,208],[197,175],[241,181],[303,164],[380,176],[480,162],[480,270],[0,270]]);
  polygon(g,'#acb9cf',[[0,225],[126,220],[225,196],[291,201],[338,188],[385,198],[480,184],[480,270],[0,270]]);
  polygon(g,'#d2d1dc',[[210,270],[293,235],[357,221],[382,202],[383,192],[394,192],[405,204],[381,226],[329,242],[296,270]]);
  for (let i = 0; i < 230; i++) {
    const y = 207 + rng()*63;
    rect(g, i%4 ? '#91a4bf' : '#e2dce4', rng()*480,y,2+rng()*8,1);
  }
  for (const [x,y,s] of [[272,188,48],[309,197,49],[435,202,63],[465,223,80],[242,219,53],[23,250,119],[143,235,58],[111,261,93],[462,270,83]]) {
    fir(g,x,y,s,'#24394d','#39576a','#b9c7d8');
  }
  glow(g, 380, 198, 47, '#ffb56d48');
  chalet(g, 374, 192, .95);
  for (let j = 0; j < 10; j++) rect(g, '#dcc6c335', 391+j*1.8, 109-j*2.4, 4+j*2, 2+j*.2);
  portrait(g, 0, 326, 237);
  pet(g, 1, 310, 242);
  return canvas;
}

function route(g, points, color, size) {
  g.strokeStyle = color;
  g.lineWidth = size;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  points.forEach(([x,y], i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
  g.stroke();
}

export function landscape(area, index) {
  const canvas = layer(width,height);
  const g = canvas.getContext('2d');
  const rng = random(2023+index*668);
  const [base, mid, pale, dark, green] = area.palette;
  rect(g, base, 0, 0, width, height);
  for (let i = 0; i < 540; i++) {
    const x = rng()*width, y = rng()*height;
    rect(g, i%4 ? mid : pale, x,y,7+rng()*29,2+rng()*4);
    if (i%3 === 0) rect(g, base,x+6,y+3,28,2);
  }
  route(g, area.route, mid, 42);
  route(g, area.route, pale, 24);
  const obstacles = [];
  if (area.style === 'woods' || area.style === 'mill') {
    const river = area.style === 'woods' ? 710 : 724;
    route(g, [[river+16,-20],[river-12,96],[river+4,171],[river-9,293],[river+17,391],[river-3,570]], pale, 62);
    route(g, [[river+16,-20],[river-12,96],[river+4,171],[river-9,293],[river+17,391],[river-3,570]], area.style === 'mill' ? '#497c94' : '#405a7d', 44);
    for (let i = 0; i < 85; i++) rect(g,'#a3cada70',river-10+rng()*25,rng()*height,8+rng()*8,1);
    obstacles.push({x:river-34,y:0,w:63,h:96},{x:river-34,y:132,w:63,h:408});
  }
  if (area.style === 'home') {
    route(g, [[323,356],[390,415],[490,419]], mid, 22);
    route(g, [[323,356],[375,231],[462,140]], mid, 22);
    for (const [endX,endY,spacing] of [[483,287,16],[490,419,24],[462,140,21]]) {
      const steps = Math.ceil(Math.hypot(endX-323,endY-356)/spacing);
      for (let i=0; i<=steps; i++) {
        const x = 323 + (endX-323)*i/steps;
        const y = 356 + (endY-356)*i/steps;
        rect(g, '#565e7b', x, y + (i%2 ? 4 : -4), endX === 483 ? 4 : 6, 3);
      }
    }
    chalet(g, 770, 120, 1.2);
  }
  if (area.style === 'woods') {
    chalet(g, 120, 126, .52);
    polygon(g,'#51414b',[[435,155],[499,174],[511,168],[446,147]]);
    polygon(g,'#8c6159',[[436,151],[500,169],[511,164],[447,145]]);
    polygon(g,pale,[[439,146],[505,164],[512,161],[450,143]]);
    rect(g,'#c29479',504,165,7,5);
    rect(g,'#704c4b',507,166,2,3);
  }
  if (area.style === 'grove') {
    for (const [x,y] of [[121,326],[225,354],[386,338],[484,259],[613,166],[726,116]]) {
      rect(g,'#4d4151',x-1,y-15,2,16);
      glow(g,x,y-13,17,'#ffc48e77');
      rect(g,'#f2bb8c',x-3,y-15,6,6);
      rect(g,'#ffe5b2',x-1,y-14,3,4);
    }
  }
  if (area.style === 'market') {
    const square = [[145,405],[157,245],[279,158],[510,157],[650,223],[625,390],[464,425],[233,448]];
    polygon(g,mid,square);
    g.save();
    g.beginPath();
    square.forEach(([x,y], i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
    g.clip();
    for(let y=160;y<450;y+=12) {
      for(let x=150+(y%5)*5;x<660;x+=22) {
        rect(g,'#738398',x,y,21,1);
        rect(g,'#738398',x,y,1,8);
        if ((x+y)%3 === 0) rect(g,'#adb9c8',x+2,y+2,16,2);
      }
    }
    g.restore();
    route(g,[[203,301],[273,282],[348,277],[422,290],[518,316]],'#57546d',1);
    for(let i=0;i<6;i++) {
      const x=203+i*63, y=[301,283,278,282,294,316][i];
      glow(g,x,y+2,15,'#ffbe7880');
      rect(g,'#ffd396',x-2,y,4,4);
    }
  }
  if (area.style === 'mill') {
    chalet(g, 567, 190, .9);
    polygon(g, '#4a414f', [[609,179],[619,172],[631,172],[642,181],[644,196],[635,208],[619,211],[606,201],[604,189]]);
    rect(g,'#778b9b',608,190,33,3);
    rect(g,'#778b9b',623,175,3,32);
  }
  const reserved = [...area.props, area.spawn];
  const trees = [];
  for (let i = 0; i < 260; i++) {
    const x = 14+rng()*(width-28), y = 42+rng()*(height-43);
    const nearRoute = area.route.slice(1).some(([bx,by], j) => {
      const [ax,ay] = area.route[j];
      const length = (bx-ax)**2 + (by-ay)**2;
      const t = Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/length));
      return Math.hypot(x-ax-t*(bx-ax),y-ay-t*(by-ay)) < 34;
    });
    if (nearRoute || reserved.some(p => Math.abs(p.x-x)<34 && Math.abs(p.y-y)<46)
      || trees.some(tree => Math.hypot(tree.x-x, tree.y-y)<24)
      || obstacles.some(o => x>o.x-15 && x<o.x+o.w+15)
      || (area.style === 'home' && x>680 && y<150)
      || (area.style === 'market' && x>130 && x<680 && y>100 && y<420)) continue;
    trees.push({x,y,size: 25+rng()*30});
  }
  trees.sort((a,b) => a.y-b.y);
  for (const {x,y,size} of trees) {
    if (area.style === 'pass' && y%3<1.6) {
      polygon(g,dark,[[x-10,y],[x-11,y-9],[x-2,y-20],[x+8,y-16],[x+13,y-2]]);
      polygon(g,pale,[[x-11,y-9],[x-2,y-20],[x+8,y-16],[x+6,y-11],[x-5,y-13]]);
    } else {
      rect(g,'#25394e38',x-13,y-2,28,4);
      fir(g,x,y,size,dark,green,pale);
    }
    obstacles.push({x:x-6,y:y-10,w:12,h:11});
  }
  return {canvas, obstacles};
}

export function prop(g, area, object, progress) {
  const {kind, id, x, y} = object;
  if ((kind === 'wood' || kind === 'drift') && progress.found?.includes(id)) return;
  if (['wood', 'drift'].includes(kind)) {
    if (kind === 'drift') {
      polygon(g,'#d1e0ed',[[x-17,y],[x-13,y-6],[x-4,y-11],[x+7,y-12],[x+16,y-3],[x+19,y]]);
      rect(g,'#96765c',x+3,y-4,6,4);
    } else {
      rect(g,'#583b3a',x-9,y-5,20,7);
      rect(g,'#ad7b5e',x-9,y-8,18,4);
      rect(g,'#e0af81',x+6,y-7,5,6);
      rect(g,'#e5cfa5',x-3,y-9,2,11);
    }
    return;
  }
  if (kind === 'exit' && area.style === 'home') return;
  if (kind === 'bridge' || (kind === 'mill' && progress.cleared)) {
    const end = kind === 'bridge' ? 743 : 759;
    const start = kind === 'bridge' ? x-7 : 676;
    const py = kind === 'bridge' ? y : 113;
    for (let i = start; i < end; i+=6) {
      if (progress.cleared || i < x+12 || i > end-13) {
        rect(g,'#513d48',i,py-8,6,16);
        rect(g,'#a77a62',i,py-7,5,13);
      }
    }
    if (kind === 'bridge') return;
  }
  if (kind === 'keeper') {
    portrait(g,3,x,y);
    glow(g,x+10,y-10,17,'#ffd28b64');
    rect(g,'#ffcc7d',x+8,y-13,5,6);
  } else if (kind === 'stall') {
    const stripe = {wool:'#a66c8d',bread:'#ae815e',bells:'#678e9b',cocoa:'#b15c72'}[id];
    rect(g,'#513948',x-24,y-23,48,23);
    rect(g,'#8c5b56',x-22,y-14,44,11);
    for (let i=0; i<8; i++) rect(g,i%2 ? stripe : '#d5bdc0',x-28+i*7,y-32,7,12);
    rect(g,'#d8e1ed',x-29,y-34,58,3);
    rect(g,'#d5aa80',x-25,y-5,50,3);
  } else if (kind === 'gate') {
    route(g,[[x-57,y],[x+57,y]],'#594958',3);
    for (let i=-54;i<=54;i+=9) rect(g,'#826b71',x+i,y-9,3,12);
    rect(g,id === 'fir' && progress.gate ? '#e7c980' : '#4a394b',x-14,y-14,28,14);
    rect(g,'#d4ab74',x+3,y-8,3,3);
  } else if (kind === 'stone' || kind === 'mill') {
    rect(g,'#353950',x-13,y-11,26,14);
    rect(g,'#8596ae',x-11,y-15,22,8);
    rect(g,progress.cleared ? '#ffe39e' : '#b8e0ea',x-5,y-13,10,4);
  } else {
    rect(g,'#52404e',x-2,y-19,4,20);
    const lit = kind !== 'lantern' || progress.lantern;
    if (lit) glow(g,x,y-19,26,'#ffb15c74');
    rect(g,'#493b49',x-7,y-25,14,11);
    rect(g,lit ? '#ffcc83' : '#6d7287',x-5,y-23,10,6);
    if (kind === 'exit') rect(g,'#f9e0b2',x-2,y-21,4,2);
  }
}

export function snowfall(g, time, still) {
  for (let i=0; i<82; i++) {
    const x = (i*77.23 + time*(still?0:3+i%7)) % view.width;
    const y = (i*47.77 + time*(still?0:7+i%11)) % view.height;
    rect(g,i%5 ? '#ebf4ff77' : '#ebf4ffb8',x,y,i%5 ? 1 : 2,i%5 ? 1 : 2);
  }
}

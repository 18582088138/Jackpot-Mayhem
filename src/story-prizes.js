'use strict';
window.StoryPrizes = (() => {
  const { path, line, oval, star, enamel, brass, ink } = Art;
  const tiles = new Map();
  function seven(c) {
    // The foil edging follows the cut of the character, with a separate folded foot.
    const sevenShape = 'M-18 -18Q-10 -23 -2 -19Q6 -16 20 -23L23 -16Q12 -3 8 7L4 19L-10 23L-12 18Q-8 4 2 -8Q-6 -5 -11 -8L-14 -3L-23 -5Z';
    c.save();
    c.translate(1, 2);
    path(c, sevenShape, '#74464b', ink, 4);
    c.restore();
    path(c, sevenShape, enamel(c,-15,-20,13,20,[[0,'#ffb476'],[0.27,'#d9533a'],[0.69,'#b83443'],[1,'#752a46']]), '#ffe3a0', 3);
    line(c, 'M-16 -16Q-10 -20 -2 -16Q8 -13 17 -18M-7 16Q-4 5 5 -7', '#ffad75', 2);
    path(c, 'M-10 16l10-4 -1 5-8 3Z', '#e98153', null);
    for (const [x,y] of [[-16,-11], [16,-13], [-4,14]]) oval(c,x,y,1.2,1.2,'#ffe5a2','#904f43',0.55);
  }
  function chest(c) {
    // The left plane faces the player. The right plane exposes the steel luggage hinges.
    const wood = enamel(c,-23,-14,15,19,[[0,'#c47a57'],[0.4,'#9a5249'],[1,'#694049']]);
    path(c,'M-23 -9L10 -14L24 -7L24 13L-9 21L-23 13Z', '#774f46',ink,2.4);
    path(c,'M-23 -8L-9 -1L-9 20L-23 12Z', '#7a4d50',ink,1.3);
    path(c,'M-9 -1L24 -8L24 13L-9 20Z', wood,ink,1.6);
    path(c,'M-24 -8Q-22 -20 -15 -22L14 -27Q22 -24 25 -9L-9 -1Z',
      enamel(c,-15,-23,-7,0,[[0,'#f2b774'],[0.42,'#ce8660'],[1,'#905456']]),ink,2);
    path(c,'M-24 -8Q-23 -16 -16 -21Q-9 -17 -9 -1Z','#a06757',ink,1.2);
    for (const dx of [0,19]) {
      path(c,'M'+(-13+dx)+' -22l4-1q8 4 9 19l-5 1q-1-13-8-19Z',brass(c,dx-10,-22,5,20),ink,0.9);
      path(c,'M'+(-5+dx)+' -2l5-1v17l-5 1Z',brass(c,dx-6,-1,4,18),ink,0.85);
    }
    line(c,'M-23 -7l14 7 32-7', '#f7c786',1.7);
    line(c,'M-22 10l12 6m4 0 27-6', '#c18a62',1);
    path(c,'M3 -4l7-2 1 7-7 2Z','#efc16d',ink,1.2);
    oval(c,7,-0.5,1.1,1.5,ink,null);
    for(const [x,y] of [[-20,10],[-11,15],[20,10],[19,-9],[-15,-18]]) oval(c,x,y,1.1,1,'#f4d590',ink,0.55);
    path(c,'M-18 -2l6 2 2 6-5-1-4-5Z','#eedbae',ink,0.7);
    line(c,'M-16 0l3 2m-2 0 2 1','#af5f51',0.65);
  }
  function tile(type) {
    if (tiles.has(type)) return tiles.get(type);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 120;
    const c = canvas.getContext('2d');
    c.translate(60,60);
    c.scale(2,2);
    if (type === 'chest') chest(c);
    else seven(c);
    tiles.set(type,canvas);
    return canvas;
  }
  function draw(c,d,time) {
    const phase = time * 3 + (d.phase || 0);
    const chestDrop = d.type === 'chest';
    c.save();
    c.translate(d.x,d.y);
    World.shadow(c,0,1,chestDrop ? 15 : 11,0.36);
    const halo = chestDrop ? '#ffe09a' : '#ffb39c';
    oval(c,0,0,19 + Math.sin(phase),6,null,halo,1);
    const lift = Math.sin(phase) * (chestDrop ? 1.3 : 3) + (chestDrop ? 19 : 27);
    c.drawImage(tile(chestDrop ? 'chest' : 'seven'),-28,-lift-28,56,56);
    if (Math.sin(phase * 1.45) > 0.2) star(c,15,-lift-16,2.7,'#fff4c6',null);
    c.restore();
  }
  return { draw, tile };
})();

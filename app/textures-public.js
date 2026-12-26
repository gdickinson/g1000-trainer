"use strict";
/* PUBLIC-branch symbology: every symbol below is an original vector
   drawing (canvas paths) made from measured functional geometry —
   quad sizes, crop rectangles and symbol roles — not copied bitmap
   art. Each symbol is rendered once into an offscreen canvas with the
   same pixel dimensions the PFD draw code crops from, so call sites
   (texQuad/hsiQuad/tinted) are unchanged. White symbols are tinted at
   draw time by tinted(). No extracted PNGs ship on this branch. */
function mkTex(w,h,draw){
 const cv=(typeof document!=="undefined"&&document.createElement)
  ?document.createElement("canvas"):{};
 cv.width=w;cv.height=h;cv.naturalWidth=w;cv.naturalHeight=h;
 if(cv.getContext)draw(cv.getContext("2d"),w,h);
 return cv;
}
function polyPath(c,pts){c.beginPath();pts.forEach((p,i)=>
 i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();}
function filled(c,pts,fill,stroke,lw){polyPath(c,pts);
 if(fill){c.fillStyle=fill;c.fill();}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||2;c.stroke();}}

const IM={};
/* Geometry below is measured functional proportion (quad/crop sizes,
   symbol extents, stroke widths from reference frames/spec), drawn as
   original paths — no extracted pixels. Audit Dec 21: earlier public
   symbols were too thick/large (FD, wing, HSI arrows), compass numerals
   too small with a punched-out centre, BRG plate concave edge inverted. */
IM.triangle=mkTex(32,32,c=>filled(c,[[16,0],[32,32],[0,32]],"#FFFFFF","#000000",1));
IM.diamond=mkTex(32,32,c=>filled(c,[[16,0],[32,16],[16,32],[0,16]],"#FFFFFF","#000000",3));
/* Desired bug (HDG/ALT/IAS): solid block, bbox x1-31 y1-15 in 32x16
   quad, V-notch cut into top edge ~13px wide x 9px deep, apex centre
   (measured spec: ink 24.7x12.8 screen, notch 10.7x8.2). NOT a
   chevron band — bottom and sides are solid. */
IM.desiredBug=mkTex(32,16,c=>filled(c,
 [[1,1],[9.5,1],[16,10],[22.5,1],[31,1],[31,15],[1,15]],"#FFFFFF",null));
IM.slipBar=mkTex(64,16,c=>filled(c,[[7,1],[57,1],[63,15],[1,15]],"#FFFFFF","#000000",1));
IM.ringDot=mkTex(16,16,c=>{c.beginPath();c.arc(8,8,7,0,7);
 c.fillStyle="rgba(32,32,32,0.85)";c.fill();c.strokeStyle="#FFFFFF";c.lineWidth=3;c.stroke();});
IM.largeRing=mkTex(256,256,c=>{c.beginPath();c.arc(128,128,124,0,7);
 c.strokeStyle="rgba(255,255,255,0.92)";c.lineWidth=3.2;c.stroke();});
IM.hdgTag=mkTex(64,32,c=>{c.fillStyle="#000000";c.fillRect(1,7,62,24);});
IM.redArrow=mkTex(64,64,c=>filled(c,
 [[20,0],[44,0],[64,64],[43,64],[32,30],[21,64],[0,64]],"#FF0000",null));
IM.vspdTag=mkTex(64,32,c=>filled(c,[[0,16],[17,6],[54,6],[54,25],[17,25]],
 "#000000","#FFFFFF",1.5));

/* Bearing pointers: single chevron heads matching BRG legend
   icons; BRG1 single shaft/long chevron, BRG2 wide double shaft/
   short chevron/tail bar. Crops head 0-92, tail 420-512. */
function bearingArrow(doubleLine){
 return mkTex(64,512,c=>{
  c.strokeStyle="#FFFFFF";c.lineCap="square";
  const line=(pts,w)=>{c.lineWidth=w;c.beginPath();
   pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();};
  if(doubleLine){
   // BRG2 [reference icon]: wide double shaft, single chevron head,
   // shaft lines converge to the chevron apex, single centre line
   // protruding past the point at head and tail; tail bar joins the
   // shaft lines.
   line([[25,58],[25,470]],2.6);line([[39,58],[39,470]],2.6);
   line([[25,58],[32,40]],2.6);line([[39,58],[32,40]],2.6);
   line([[32,40],[19,66]],2.6);line([[32,40],[45,66]],2.6);
   line([[32,14],[32,40]],2.6);
   line([[25,470],[39,470]],2.6);
   line([[32,470],[32,508]],2.6);
  }else{
   // BRG1 [legend]: single shaft, single long chevron, point
   // protruding past apex on centre line, plain tail.
   line([[32,14],[32,508]],3);
   line([[32,36],[14,68]],3);line([[32,36],[50,68]],3);
  }
 });
}
IM.adf1Arrow=bearingArrow(false);
IM.adf2Arrow=bearingArrow(true);

/* Course arrow: small solid head (tip y25, base y64, half-width 17),
   narrow shaft (10px solid / 16px outline), plain shaft tail — no
   tail head. Slices: head 0-154, shaft 154-358, tail 358-512. */
function courseArrow(solid){
 return mkTex(64,512,c=>{
  if(solid){
   filled(c,[[32,20],[43,54],[34,54],[34,508],[30,508],[30,54],[21,54]],
    "#FFFFFF",null);
  }else{
   filled(c,[[32,16],[47,54],[37,54],[37,508],[27,508],[27,54],[17,54]],
    "rgba(0,0,0,0.35)","#FFFFFF",2.2);
  }
 });
}
IM.arrowSolid=courseArrow(true);
IM.arrowOutline=courseArrow(false);

/* Compass card: translucent dark disc (centre NOT punched out), ticks
   r113-125 (5deg short/thin, 10deg longer), numerals centred r100
   pix20 rotated radially, top outward. */
IM.compassDark=mkTex(256,256,c=>{
 c.beginPath();c.arc(128,128,126,0,7);
 c.fillStyle="rgba(32,32,32,0.43)";c.fill();
 for(let d=0;d<360;d+=5){
  const t=(d-90)*Math.PI/180,maj=d%10===0;
  const r1=maj?113:118,r2=125;
  c.strokeStyle="rgba(255,255,255,0.95)";c.lineWidth=maj?1.9:1.5;
  c.beginPath();
  c.moveTo(128+Math.cos(t)*r1,128+Math.sin(t)*r1);
  c.lineTo(128+Math.cos(t)*r2,128+Math.sin(t)*r2);c.stroke();}
 const labels=["N","3","6","E","12","15","S","21","24","W","30","33"];
 labels.forEach((s,i)=>{
  const d=i*30,t=(d-90)*Math.PI/180;
  c.save();c.translate(128+Math.cos(t)*100,128+Math.sin(t)*100);
  c.rotate(d*Math.PI/180);
  if(typeof glyphText==="function")
   glyphText(c,s,0,0,20,"#FFFFFF","c");
  c.restore();});
});

/* Ownship on the HSI [guide Fig 2-1]: rounded nose, slim fuselage, wings
   swept on the leading edge only, small tailplane. */
IM.plane=mkTex(64,64,c=>{
 filled(c,[[32,0.8],[35.7,2.3],[37.9,7],[37.9,19.5],[59.1,28.1],[59.1,34.5],
  [37.9,34.5],[37.9,50.7],[43.7,56.2],[43.7,60.1],[20.3,60.1],[20.3,56.2],
  [26.1,50.7],[26.1,34.5],[4.9,34.5],[4.9,28.1],[26.1,19.5],[26.1,7],
  [28.3,2.3],[32,0.8]],"#FFFFFF",null);
});

/* BRG tag plate (measured geometry, spec/raw/brg-inset-trace.md):
   plate quad 168.6x62.1 screen px, crop (99.84,65.28,156.16x62.72)
   mirrored per side. Shape is NOT a full-width dip: top edge is
   straight for ~86px from the outer edge, then the inner edge is a
   concave circular arc — centre (461,520.9) r169.7 in field coords,
   roughly concentric with the HSI centre, clearing the disc — down
   to the bottom-inner corner; bottom straight ~166px, outer edge
   vertical. Drawn here in BRG2 local quad coords (outer = right)
   under the crop transform; BRG1 is the mirror flip at draw time.
   Legend arrows in the top strip: left crop = BRG2 double-line,
   right crop = BRG1 single-line (both flipped at draw, pointing
   outward), tinted cyan. */
IM.adfTag=mkTex(256,128,c=>{
 c.save();
 c.translate(99.84,65.28);
 c.scale(156.16/168.6,62.72/62.1);
 /* local: x 0=inner,168.6=outer; y 0=top,62.1=bottom.
    Arc centre local (-54.6,-98.2), r169.7: passes (83.3,0.8) top
    and (6.7,60.2) bottom-inner. */
 const cx=-54.6,cy=-98.2,r=169.7;
 const a0=Math.atan2(0.8-cy,83.3-cx),a1=Math.atan2(60.2-cy,6.7-cx);
 const plate=()=>{c.beginPath();
  c.moveTo(168.6,0.8);c.lineTo(83.3,0.8);
  c.arc(cx,cy,r,a0,a1,false);
  c.lineTo(168.6,61.6);c.closePath();};
 plate();c.fillStyle="#000000";c.fill();
 c.strokeStyle="#FFFFFF";
 c.lineWidth=2.4; /* inner arc outline 2-3px */
 c.beginPath();c.arc(cx,cy,r,a0,a1,false);c.stroke();
 c.lineWidth=1.2; /* top/outer/bottom outline ~1px */
 c.beginPath();c.moveTo(83.3,0.8);c.lineTo(168.1,0.8);
 c.lineTo(168.1,61.6);c.lineTo(6.7,61.6);c.stroke();
 c.restore();
 /* Legend arrows, texture strip y~5.6-27 (crop sy5.63 sh21.38):
    chevron head + shaft(s), ~2.6px thick. */
 c.strokeStyle="#FFFFFF";c.lineCap="square";
 const seg=(pts,w)=>{c.lineWidth=w;c.beginPath();
  pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();};
 /* right crop (x211-256): single shaft, head pointing right in
    texture (flipped to point left/outward for BRG1) */
 seg([[252,16.3],[240,9.3]],2.2);seg([[252,16.3],[240,23.3]],2.2);
 seg([[214,16.3],[250,16.3]],2.6);
 /* left crop (x0-45): double shaft + tail join, head pointing left
    in texture (flipped to point right/outward for BRG2) */
 seg([[4,16.3],[16,9.3]],2.2);seg([[4,16.3],[16,23.3]],2.2);
 seg([[12,12.8],[40,12.8]],2.6);seg([[12,19.8],[40,19.8]],2.6);
 seg([[36,16.3],[44,16.3]],2.6);
});

/* Pitch-ladder numerals: one label per 29px slot, 10 at top to 80. */
IM.hrznLabels=mkTex(32,256,c=>{
 if(typeof glyphText!=="function")return;
 for(let i=0;i<9;i++)
  glyphText(c,String((i+1)*10),16,i*29+14.5,20,"#FFFFFF","c");
});

/* Aircraft symbol and single-cue command bars [guide Fig 2-1, 7-3], drawn
   in screen px from the apex, 2 texture px each. `quad` is where the PFD
   puts the texture ([x,y,w,h] from the symbol centre on the horizon). */
function symbolTex(quad,draw){
 const im=mkTex(quad[2]*2,quad[3]*2,c=>{c.scale(2,2);c.translate(-quad[0],-quad[1]);draw(c);});
 im.quad=quad;return im;}

/* Command bars: thin wedges that fit onto the wings' upper edge, with an
   end facet. */
IM.fd=symbolTex([-141,-2,282,33],c=>{
 for(const s of[-1,1]){
  filled(c,[[0,0],[s*139,17.6],[s*139,29],[s*120,29]],"#FF00FF","#000000",1.2);
  c.beginPath();c.moveTo(s*139,17.6);c.lineTo(s*120,29);c.stroke();}
});

/* Two slim wings from one apex, flat at the bottom; lower half in shade. */
IM.center=symbolTex([-122,-2,244,33],c=>{
 for(const s of[-1,1]){
  filled(c,[[0,0],[s*120,29],[s*64,29]],"#8C8420","#000000",1.5);
  filled(c,[[0,0],[s*118,28.2],[s*84,28.2]],"#FCFC03",null);}
});

/* Outboard bars: yellow top, shaded lower half. */
IM.side=symbolTex([-205,-5,46,10],c=>{
 c.fillStyle="#000000";c.fillRect(-205,-5,46,10);
 c.fillStyle="#FCFC03";c.fillRect(-204,-4,44,4);
 c.fillStyle="#8C8420";c.fillRect(-204,0,44,4);
});

let TEX_READY=true;
function texQuad(c,img,x,y,w,h,o){if(!img||!(img.naturalWidth||img.width))return;o=o||{};c.save();
 c.imageSmoothingEnabled=o.smooth!==false;
 if(o.flipX||o.flipY){c.translate(x+(o.flipX?w:0),y+(o.flipY?h:0));
  c.scale(o.flipX?-1:1,o.flipY?-1:1);x=0;y=0;}
 if(o.sw!=null)c.drawImage(img,o.sx||0,o.sy||0,o.sw,o.sh,x,y,w,h);
 else c.drawImage(img,x,y,w,h);c.restore();}
function hsiQuad(c,im,x,y,w,h,sx,sy,sw,sh,flipX,flipY){
 if(!im||!(im.naturalWidth||im.width))return;c.save();c.imageSmoothingEnabled=true;
 c.translate(x+w/2,y+h/2);c.scale(flipX?-1:1,flipY?-1:1);
 c.drawImage(im,sx,sy,sw,sh,-w/2,-h/2,w,h);c.restore();}
const _tintCache={};
function tinted(name,colour){
 if(!colour||colour==="#FFFFFF")return IM[name];
 const key=name+"|"+colour;let cv=_tintCache[key];if(cv)return cv;
 const im=IM[name];if(!im||!(im.naturalWidth||im.width))return im;
 cv=document.createElement("canvas");
 cv.width=im.naturalWidth||im.width;cv.height=im.naturalHeight||im.height;
 cv.naturalWidth=cv.width;cv.naturalHeight=cv.height;
 const g=cv.getContext("2d");g.drawImage(im,0,0);
 g.globalCompositeOperation="multiply";g.fillStyle=colour;g.fillRect(0,0,cv.width,cv.height);
 g.globalCompositeOperation="destination-in";g.drawImage(im,0,0);
 _tintCache[key]=cv;return cv;}

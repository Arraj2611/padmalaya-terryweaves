// Yarn under the pick glass. Each fabric in our range is built thread by thread in a shader: terry loops, cut velour,
// satin floats, embroidery stitches, cords, the patta rib, tassels. Every thread takes its colour from the product
// picture at the spot where it stands, so the cloth keeps its true colours and stays sharp at any magnification.
//
// The yarn map (one small PNG per picture): R = yarn that takes dye, G = how white the thread is (on waffle: the lie of the cloth,
// -30 to 30 degrees, so cells follow each sleeve and lapel), B = fabric * 16 + towel * 8.

/** Re-dyes a colour: keeps its light and shade, swaps the yarn's hue, leaves white and contrast threads alone. */
export const DYE_GLSL = `
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 dyed(vec3 c,vec3 T,vec2 m,float Lk){
  float ref=mix(Lk,.93,m.y),r=lum(c)/max(ref,.02);
  vec3 b=mix(T,vec3(.985,.975,.96),m.y);
  vec3 d=r<1.?b*pow(vec3(max(r,.0)),1.+.28*(1.-b)):mix(b,vec3(1.),clamp((r-1.)*.42,0.,.6));
  return mix(c,d,m.x);
}`;

export const YARN_VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";

export const YARN_FRAG = `precision highp float;
#define G_LOOP 1.12
#define G_VELOUR 1.16
#define G_WEAVE 1.36
#define G_TWILL 1.26
#define G_FLOAT 1.19
#define G_WAFFLE 1.17
#define G_RIB 1.36
#define G_CORD 1.28
#define G_FRINGE 1.18
varying vec2 v;
uniform sampler2D uImg,uMap,uFine; // the picture, its yarn map, and the sharp large picture
uniform vec4 uView;   // picture rectangle in view: x, y, w, h (0..1)
uniform vec2 uGrid;   // threads across the picture, and down it
uniform vec2 uL;      // each towel's own yarn lightness
uniform vec4 uDye;    // shade; a = 1 means as shown
uniform float uWild;  // how tousled the loops are
${DYE_GLSL}
float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec2 h2(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
vec2 uvOf(vec2 q){return clamp(q/uGrid,.001,.999);}
vec4 yarnMap(vec2 q){return texture2D(uMap,uvOf(q));}
float fab(vec2 q){return floor(yarnMap(q).b*255./16.+.01);}
bool isPile(float f){return f>.5&&f<2.5;}
// the colour of the thread standing at q
vec3 hue(vec2 q,float soft){
  vec2 u=uvOf(q),s=soft/uGrid;
  vec4 c=texture2D(uImg,u)*2.+texture2D(uImg,u+vec2(s.x,0.))+texture2D(uImg,u-vec2(s.x,0.))+texture2D(uImg,u+vec2(0.,s.y))+texture2D(uImg,u-vec2(0.,s.y));
  vec3 k=c.rgb/max(c.a,.01);
  if(uDye.a>.5)return k;
  vec4 m=yarnMap(q);if(floor(m.b*255./16.+.01)==11.)m.g=0.;
  return dyed(k,uDye.rgb,m.rg,mod(floor(m.b*255./8.+.01),2.)>.5?uL.y:uL.x);
}
// light on the thread: deepens in colour rather than going grey, and lifts towards a clean tint
vec3 lit(vec3 c,float s,float shine){
  // pale yarn lets light through, so its shadows stay soft and white stays white
  float pale=min(c.r,min(c.g,c.b));s=mix(s,1.+.12*pale,.48*smoothstep(.45,.95,pale));
  vec3 d=s<1.?c*pow(vec3(max(s,.02)),1.15-.45*c):c+(1.-c)*(s-1.)*.36+c*(s-1.)*.30;
  return clamp(d+shine*(.35+.65*c),0.,1.);
}
// one twisted yarn: d across (-1..1), s along (in yarn widths)
float ply(float d,float s){float a=sin(s*3.6+d*1.7);return .5+.5*a;}
vec3 flatYarn(vec2 q,float ang,float th,float len,float stp,float gloss,float twist,float ribGap){
  float c=cos(ang),s=sin(ang);
  vec2 r=vec2(c*q.x+s*q.y,-s*q.x+c*q.y)/th;
  float j=floor(r.y),u=r.x/len+j*stp,i=floor(u),f=u-i,d=(r.y-j)*2.-1.;
  float wob=(ns(vec2(r.x*.7,j*7.))-.5)*.22;d=clamp(d+wob,-1.,1.);
  float round_=sqrt(max(0.,1.-d*d)),end=min(f,1.-f)*len;
  float arch=smoothstep(0.,.75,end);
  vec2 k=vec2(r.x,j+.5);
  vec2 at=vec2(c*k.x-s*k.y,s*k.x+c*k.y)*th;
  vec3 col=hue(at,.18);
  float p=ply(d,r.x*twist),fib=ns(vec2(r.x*3.,r.y*14.));
  float sh=.50+.50*round_-.17*d+.16*(p-.5)*round_*twist+.16*(fib-.5);
  sh*=mix(ribGap,1.,arch);
  float hl=pow(max(0.,1.-abs(d+.32)*1.25),3.)*pow(max(0.,sin(3.1416*f)),1.4);
  sh*=.95+.12*h1(vec2(i,j)+3.);
  return lit(col,sh*G_FLOAT,gloss*hl*(.75+.5*fib));
}
vec3 loops(vec2 q,out float top){
  // each loop is an arch of twisted two-ply yarn standing in front of the row behind it
  vec2 sc=vec2(1.12,1.42),Q=q*sc,b=floor(Q);float best=-1.,dd=0.,ph=0.,rnd=0.;vec2 at=q;top=-1.;
  float fz=(ns(q*15.)-.5)*.16+(ns(q*34.)-.5)*.14;
  for(int y=-2;y<=2;y++)for(int x=-1;x<=1;x++){
    vec2 id=b+vec2(float(x),float(y)),r=h2(id);float w=h1(id+17.);
    vec2 c=(id+.5+vec2(mod(id.y,2.)*.5-.25,0.)+(r-.5)*vec2(.46,.5))/sc,o=q-c;
    float a=(w-.5)*uWild,ca=cos(a),sa=sin(a);
    vec2 l=vec2(ca*o.x+sa*o.y,-sa*o.x+ca*o.y+.06);
    float rx=.265+.07*r.x,ry=.40+.10*r.y,yr=.205;
    float k=length(l/vec2(rx,ry)),g=length(l/vec2(rx*rx,ry*ry)),d=k*(k-1.)/max(g,.001)/yr+fz;
    if(abs(d)<1.){
      float z=.62-.55*l.y/ry+.55*r.x+.42*sqrt(1.-d*d);
      if(z>best&&fab(c)==1.){best=z;dd=d;ph=atan(l.x/rx,-l.y/ry);at=c;rnd=w;top=z;}
    }
  }
  if(best<0.)return lit(hue(q,.6),.60+.16*ns(q*9.),0.);
  float rd=sqrt(1.-dd*dd);vec2 n=vec2(sin(ph),-cos(ph))*dd;
  float light=dot(n,normalize(vec2(-.5,-.87))),t=ph*4.6+dd*1.25+rnd*6.;
  float seam=smoothstep(.0,.55,abs(sin(t))),fib=ns(vec2(t*3.2+dd*2.,dd*6.+ph*1.5)+rnd*40.);
  float ao=smoothstep(.1,1.25,best);
  float s=(.70+.24*rd+.27*light)*mix(.80,1.,seam)*(.88+.24*fib)*mix(.70,1.10,ao);
  return lit(hue(at,.8),s*G_LOOP*(.95+.1*rnd),.10*pow(max(0.,light*.7+rd*.5),4.)*ao*fib);
}
vec3 velour(vec2 q){
  // sheared pile: every loop is cut, so you look down on soft bundles of yarn ends standing side by side
  vec2 w2=vec2(ns(q*3.1),ns(q*3.1+40.))-.5,g=q*vec2(2.05,2.3)+w2*.35,b=floor(g);float f1=9.,f2=9.;vec2 id=b,o=vec2(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 c=b+vec2(float(x),float(y)),r=c+.5+vec2(mod(c.y,2.)*.5-.25,0.)+(h2(c)-.5)*.42-g;float d=dot(r,r);
    if(d<f1){f2=f1;f1=d;id=c;o=-r;}else if(d<f2)f2=d;
  }
  float w=h1(id+5.),fr=ns(q*21.)-.5,dome=smoothstep(-.05,.62,sqrt(f2)-sqrt(f1)+fr*.30);
  vec2 t=g*5.2+w2*3.,tb=floor(t);float m=9.,mr=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=tb+vec2(float(x),float(y)),r=c+h2(c+31.)-t;float d=dot(r,r);if(d<m){m=d;mr=h1(c+3.);}}
  float ends=(1.-smoothstep(.02,.60,m))*(.55+.45*mr),light=dot(o,normalize(vec2(-.5,-.87)));
  // on pale cloth the gaps between bundles glow with bounced light, so the cut ends show and the gaps soften
  vec3 c=hue(q,.7);float pale=smoothstep(.45,.95,min(c.r,min(c.g,c.b)));
  float s=.64+.28*mix(dome,.62+.22*dome,pale)+.20*light*(1.-.6*pale)+(.32+.26*pale)*(ends-.34)+.10*fr+.07*(w-.5);
  return lit(c,s*G_VELOUR*(1.-.06*pale),.09*ends*dome*mr);
}
vec3 weave(vec2 q,float th,float gloss){
  vec2 r=q/th+(vec2(ns(q*1.3),ns(q*1.3+9.))-.5)*.3,b=floor(r),f=(r-b)*2.-1.;bool over=mod(b.x+b.y,2.)<.5;
  float d=(over?f.y:f.x)*1.02,a=over?f.x:f.y,w=.80+.20*(1.-a*a);d/=w;
  float rd=sqrt(max(0.,1.-d*d)),bend=1.-.30*a*a,al=over?r.x:r.y,id=h1(vec2(over?b.y:b.x,over?1.:2.));
  float p=sin(al*5.+d*1.6+id*6.),fib=ns(vec2(al*4.,d*5.+id*30.));
  float s=abs(d)>1.?.42:(.46+.50*rd)*bend-.12*(over?f.y:f.x*.6)+.09*p*rd+.20*(fib-.5);
  vec3 c=hue((over?vec2(r.x,b.y+.5):vec2(b.x+.5,r.y))*th,.35);
  return lit(c,s*G_WEAVE*(over?1.03:.96),gloss*pow(rd*bend,5.)*(over?1.:.5));
}
vec3 rib(vec2 q){
  // patta: heavy weft packed over a fine warp, so the cloth reads as horizontal beads of yarn
  vec2 r=q/vec2(.62,.46);float j=floor(r.y);r.x+=mod(j,2.)*.5;float i=floor(r.x);vec2 f=(r-vec2(i,j))*2.-1.;
  f.y+=(ns(vec2(r.x*.8,j*5.))-.5)*.25;
  float rd=sqrt(max(0.,1.-f.y*f.y*.95)),bd=sqrt(max(0.,1.-f.x*f.x*.72));
  float tw=sin(r.x*9.5+f.y*2.2+h1(vec2(j,2.))*6.),fib=ns(r*vec2(5.,15.));
  float s=.30+.72*rd*pow(bd,1.5)-.16*f.y-.07*f.x+.11*tw*rd+.15*(fib-.5);
  return lit(hue(vec2(q.x,(j+.5)*.46),.2),s*G_RIB*(.95+.1*h1(vec2(i,j))),.07*pow(rd*bd,5.));
}
vec3 waffle(vec2 q){
  // honeycomb: long floats stand up as ridges round every cell, and the middle sinks to a small plain weave
  float g=(yarnMap(q).g-.5)*1.0472,sa=sin(g),ca=cos(g),th=.34;
  vec2 r=vec2(ca*q.x-sa*q.y,sa*q.x+ca*q.y);
  r+=(vec2(ns(q*.55),ns(q*.55+31.))-.5)*.55+(vec2(ns(q*2.1+7.),ns(q*2.1+50.))-.5)*.16; // hand of the cloth: no two cells alike
  vec2 t=r/th,ti=floor(t),cm=fract((ti+.5)*th/3.4)*2.-1.,f=fract(r/3.4)*2.-1.,a=abs(f),b=abs(cm);
  // threads, not a ruler, decide where a wall turns the corner; the pit is plain weave
  float e=pow(pow(a.x,3.5)+pow(a.y,3.5),1./3.5);
  bool pit=max(b.x,b.y)<.46,h=pit?mod(ti.x+ti.y,2.)<.5:b.y+.10*(mod(ti.x+ti.y,2.)-.5)>b.x;
  float ac=h?t.y:t.x,al=h?t.x:t.y,n=floor(ac),d=(ac-n)*2.-1.,id=h1(vec2(n,h?3.:7.)),rd=sqrt(max(0.,1.-d*d));
  float p=sin(al*3.4+d*1.5+id*6.),fib=ns(vec2(al*3.,d*4.+id*30.));
  float up=smoothstep(.50,1.,e),far=dot(normalize(f+.001),vec2(.62,.78)),wall=smoothstep(.40,.72,e)*(1.-smoothstep(.84,1.06,e));
  float s=(.80+.22*up)*(.62+.44*rd)+.23*wall*far-.10*d+.085*p*rd+.16*(fib-.5);
  vec2 k=(h?vec2(al,n+.5):vec2(n+.5,al))*th;
  vec3 c=hue(q,.5);float pale=smoothstep(.45,.95,min(c.r,min(c.g,c.b)));
  s*=G_WAFFLE;s=1.+(s-1.)*(1.+.45*pale)-.09*pale;
  return lit(c,s,.07*up*pow(rd,4.)*(1.-.6*pale));
}
vec3 cord(vec2 q,bool up,float th){
  // a raised two-ply cord, the chain that runs along ladders, pinstripes and beads
  vec2 r=(up?q.yx:q)/th;float j=floor(r.y),d=(r.y-j)*2.-1.,rd=sqrt(max(0.,1.-d*d));
  float t=r.x*.62+d*.30*(mod(j,2.)<.5?1.:-1.)+h1(vec2(j,9.)),i=floor(t),f=(t-i)*2.-1.;
  float seg=sqrt(max(0.,1.-f*f*.85)),fib=ns(vec2(t*9.+d*4.,r.y*7.));
  float s=.34+.68*rd*seg-.18*(up?d*.7+f*.4:d)+.17*(fib-.5);
  vec2 k=vec2(r.x,j+.5)*th;
  return lit(hue(up?k.yx:k,.2),s*G_CORD,.16*pow(rd*seg,6.));
}
vec3 twill(vec2 q){
  // diamond twill: each float crosses two threads, and its line turns back on itself to draw diamonds
  vec2 r=q/.42,b=floor(r);float P=16.,x=abs(mod(b.x,P)-8.),y=abs(mod(b.y,P)-8.),t=mod(x+y,4.);
  bool over=t<2.;vec2 f=(r-b)*2.-1.;float d=(over?f.y:f.x)*1.08,a=over?f.x:f.y,rd=sqrt(max(0.,1.-d*d));
  float al=over?r.x:r.y,id=h1(vec2(over?b.y:b.x,over?1.:2.)),p=sin(al*4.6+d*1.6+id*6.),fib=ns(vec2(al*4.,d*5.+id*30.));
  float s=abs(d)>1.?.45:.46+.52*rd-.08*a*a-.11*(over?f.y:f.x*.6)+.08*p*rd+.20*(fib-.5);
  return lit(hue((over?vec2(r.x,b.y+.5):vec2(b.x+.5,r.y))*.42,.3),s*G_TWILL*(over?1.09:.91),(over?.16:.03)*pow(rd,5.));
}
vec3 fringe(vec2 q){
  vec2 r=q/vec2(.36,3.);r.x+=(ns(vec2(r.x*.5,r.y*1.3))-.5)*1.3;float i=floor(r.x),d=(r.x-i)*2.-1.,rd=sqrt(max(0.,1.-d*d));
  float tw=sin(q.y*5.+d*2.+i*2.4),fib=ns(vec2(r.x*8.,q.y*2.));
  float s=.42+.58*rd-.16*d+.09*tw*rd+.16*(fib-.5);
  return lit(hue(q,.15),s*G_FRINGE,.12*pow(rd,6.)*(.5+.5*tw));
}
void main(){
  vec2 uv=uView.xy+v*uView.zw,q=uv*uGrid;
  vec4 src=texture2D(uFine,uv);
  float f=fab(q),top=-1.;vec3 c;
  bool near=f==1.;
  if(!near)near=fab(q+vec2(0.,.9))==1.||fab(q-vec2(0.,.9))==1.||fab(q+vec2(.8,0.))==1.||fab(q-vec2(.8,0.))==1.;
  vec3 lp=vec3(0.);if(near)lp=loops(q,top);
  if(f==1.||top>1.05)c=lp;
  else if(f==2.)c=velour(q);
  else if(f==3.)c=weave(q,.40,.05);
  else if(f==4.)c=flatYarn(q,0.,.40,5.,.4,.34,.5,.52);
  else if(f==5.)c=flatYarn(q,-.82,.40,6.,.37,.36,.8,.6);
  else if(f==6.)c=twill(q);
  else if(f==7.)c=flatYarn(q,.82,.40,6.,.37,.36,.8,.6);
  else if(f==8.)c=cord(q,true,.80);
  else if(f==9.)c=cord(q,false,.80);
  else if(f==10.)c=fringe(q);
  else if(f==11.)c=waffle(q);
  else if(f==13.)c=rib(q);
  else if(f==14.)c=flatYarn(q,1.5708,.44,3.,.333,.06,1.,.55);
  else{c=src.rgb/max(src.a,.01);vec4 m=texture2D(uMap,uv);if(uDye.a<.5)c=dyed(c,uDye.rgb,m.rg,mod(floor(m.b*255./8.+.01),2.)>.5?uL.y:uL.x);}
  // raised threads cast a small shadow on the ground weave below them
  if(f==3.||f==6.){float u=fab(q-vec2(.16,.24)),u2=fab(q-vec2(.07,.12));float hi=((u>3.5&&u<5.5)||(u>6.5&&u<8.5)?.5:0.)+((u2>3.5&&u2<5.5)||(u2>6.5&&u2<8.5)?.5:0.);c*=1.-.34*hi;}
  gl_FragColor=vec4(c*src.a,src.a);
}`;

/* 새 사옥 — 일하는 책상.
   컴퓨터 화면: 차트 · 종목 표 · 비교 선 · 문서 · 식 · 대화창 · 일정 · 기사 · 영상. 무엇이 떠 있고 무엇이 바뀌는지는 앉은 사람의 손이 정함(job.js).
   화면 그림은 셰이더가 그때그때 그려 가까이 보아도 선명하고, 화면이 몇 개든 층마다 한 번에 그림. 실제 종목 · 이름 · 숫자는 넣지 않음 */
'use strict';
const PANE_FS=`#include <clipping_planes_pars_fragment>
uniform float tm,op,dark,mk;varying vec2 u;varying vec4 v0,v1,v2,v3,v4;varying float as;
const vec3 PAPER=vec3(.972,.970,.952),INKG=vec3(.40,.45,.44),SOFT=vec3(.76,.79,.775),PALE=vec3(.905,.918,.905),RED=vec3(.835,.45,.40),BLUE=vec3(.42,.56,.70),GREEN=vec3(.52,.65,.49),SAND=vec3(.80,.70,.55);
vec3 col;vec4 Q,L3;/* Q 친 글자 · 넘긴 만큼 · 고른 것 · 화살표가 움직이는 중. L3 그은 선 */
float hh(float n){return fract(sin(n*12.9898)*43758.547);}
/* 네모: p 안쪽이면 1, 가장자리는 한 점 너비로 부드럽게 */
vec2 W_;/* 나머지를 쓰는 좌표는 끊기는 곳에서 줄이 생기므로 원래 좌표의 너비를 씀 */
float by(vec2 p,vec2 a,vec2 b){vec2 w=W_*.6+1e-5,q=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return q.x*q.y;}
float bx(vec2 p,vec2 a,vec2 b){vec2 w=fwidth(p)*.6+1e-5,q=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return q.x*q.y;}
float ln(float d,float w){float f=fwidth(d)+1e-5;return 1.-smoothstep(w,w+f*1.4,abs(d));}
void put(vec3 c,float a){col=mix(col,c,clamp(a,0.,1.));}
float base(float i,float s){return .52+.17*sin(i*.17+s*6.)+.10*sin(i*.41+s*17.);}
float pr(float i,float s){return base(i,s)+.045*sin(i*1.31+s*31.)+.07*(hh(floor(i)+s*77.)-.5);}
float words(vec2 p,float id,float wide);
/* 봉 차트. q 는 0..1 판 좌표, pan 봉 몇 개만큼 넘겼는지, c 화살표. 장이 열려 있을 때만 마지막 봉이 움직임 */
void chart(vec2 q,float s,float n,float pan,vec2 c_,float ax){
  float b=floor(s*40.)+mk*floor(tm/14.),x=q.x*n+pan,i=floor(x)+b,f=fract(x),last=b+n-1.,live=mk*step(abs(i-last),.5);
  for(float k=1.;k<5.;k++)put(PALE,bx(q,vec2(0.,.3+k*.14),vec2(1.,.306+k*.14)));
  if(i<last+.5){float o=pr(i,s),c=pr(i+1.,s);if(live>.5){float g=fract(tm/14.);c=mix(o,c,g)+.022*sin(tm*1.9+s*9.)+.012*sin(tm*4.3);}
  float hi=max(o,c)+.05*hh(i*3.1+s),lo=min(o,c)-.05*hh(i*5.7+s);vec3 k=c>=o?RED:BLUE;vec2 p=vec2(f,q.y);W_=vec2(fwidth(x),fwidth(q.y));
  float up=c>=o?1.:0.,v=.05+.16*hh(i*2.3+s*3.)*(1.+abs(c-o)*5.);if(live>.5)v*=.35+.65*fract(tm/14.);
  float bbx=base(x+b-2.5,s);put(SAND*1.05,ln(q.y-bbx-.012,.0035)*.9);put(GREEN,ln(q.y-(bbx*.55+.36),.0035)*.8);
  put(k,by(p,vec2(.46,lo),vec2(.54,hi)));put(k,by(p,vec2(.17,min(o,c)-.004),vec2(.83,max(o,c)+.004)));
  put(mix(k,PAPER,.35),by(p,vec2(.17,.02),vec2(.83,.02+min(v,.24))));}
  if(mk>.5){float lp=mix(pr(last,s),pr(last+1.,s),fract(tm/14.))+.022*sin(tm*1.9+s*9.)+.012*sin(tm*4.3);put(INKG,ln(q.y-lp,.0015)*step(.5,fract(q.x*40.))*.6);}
  /* 그은 선 */if(L3.x>-90.){vec2 A=vec2((L3.x-pan)/n,L3.y),d=vec2((L3.z-pan)/n,L3.w)-A,z=vec2(ax,1.);float h=clamp(dot((q-A)*z,d*z)/max(dot(d*z,d*z),1e-5),0.,1.),e=length((q-A-d*h)*z),e2=min(length((q-A)*z),length((q-A-d)*z));put(INKG,1.-smoothstep(.0042,.0042+fwidth(e)*1.3,e));put(INKG,1.-smoothstep(.011,.011+fwidth(e2)*1.3,e2));put(PAPER,1.-smoothstep(.006,.006+fwidth(e2)*1.3,e2));}
  /* 짚은 자리의 십자선 */if(Q.w>.5&&c_.x<1.&&c_.y<.96){put(INKG,ln(q.x-c_.x,.0012)*step(.45,fract(q.y*34.))*.5);put(INKG,ln(q.y-c_.y,.0014)*step(.45,fract(q.x*34.*ax))*.5);put(INKG,bx(q,vec2(.945,c_.y-.02),vec2(1.,c_.y+.02)));put(PAPER,bx(q,vec2(.955,c_.y-.006),vec2(.99,c_.y+.006)));}
  /* 종목 찾기 칸 */if(Q.x>.5){put(SOFT,bx(q,vec2(.026,.842),vec2(.344,.948)));put(vec3(1.),bx(q,vec2(.03,.848),vec2(.34,.942)));float w=min(.26,Q.x*.026);vec2 p=vec2((q.x-.05)/.3,(q.y-.848)/.094);W_=fwidth(p);put(INKG,words(p,s*31.,1.6)*step(q.x,.05+w)*step(.05,q.x));put(INKG,bx(q,vec2(.054+w,.866),vec2(.058+w,.924))*step(.5,fract(tm*1.1)));}
}
/* 종목 표: 휠로 넘기고, 값이 바뀐 줄은 잠깐 물듦 */
void table(vec2 q,float s,float n,float sc,float hot,float sel){
  float y=(1.-q.y)*n,r=floor(y),f=fract(y),j=r+floor(sc)-1.;W_=vec2(fwidth(q.x),fwidth(y));if(r<1.){put(PALE,1.);put(SOFT,bx(vec2(q.x,f),vec2(.05,.38),vec2(.17,.62))+bx(vec2(q.x,f),vec2(.45,.38),vec2(.55,.62))+bx(vec2(q.x,f),vec2(.70,.38),vec2(.80,.62)));return;}
  float a=hh(j*1.7+s*9.),d=hh(j*3.3+s*5.+mk*floor(tm*.5+a*7.)*.17)-.44,fl=smoothstep(.16,.0,fract(tm*.5+a*7.)-.0)*step(.45,hh(j+floor(tm*.5+a*7.)));vec3 k=d>0.?RED:BLUE;vec2 p=vec2(q.x,f);
  put(k,fl*.22*mk);if(abs(j-sel)<.5){put(GREEN,.34);put(GREEN,by(p,vec2(-.1,-.1),vec2(.012,1.1)));}else if(abs(r-floor((1.-hot)*n))<.5)put(GREEN,.13);put(PALE,by(p,vec2(0.,.0),vec2(1.,.05)));
  put(INKG,by(p,vec2(.05,.36),vec2(.14+.17*a,.64)));put(k,by(p,vec2(.58-.07-.05*hh(j*7.1+s),.36),vec2(.58,.64)));put(k,by(p,vec2(.82-.05-.05*abs(d),.36),vec2(.82,.64))*.85);
  put(mix(k,PAPER,.45),by(p,vec2(.86,.34),vec2(.86+.11*hh(j*9.+s+mk*floor(tm*.25+a*3.)),.66)));
}
/* 비교 선 세 줄: 열 때 왼쪽부터 그어짐. 짚은 때의 값에 점 */
void lines(vec2 q,float s,float age){
  for(float k=0.;k<6.;k++)put(PALE,bx(q,vec2(0.,.08+k*.16),vec2(1.,.086+k*.16)));float g=clamp(age/2.6,0.,1.);g=g*g*(3.-2.*g);float x=q.x*9.;vec2 c_=vec2(v1.x,v1.y/.935);
  for(float k=0.;k<3.;k++){float z=s*7.+k*2.7,y=.34+k*.13+.17*sin(x*.62+z)*(.5+q.x*.7)+.05*sin(x*1.9+z*3.)+.02*sin(x*5.3+z),w=fwidth(q.y-y);vec3 c=k<1.?RED:k<2.?GREEN:BLUE;float a=(1.-smoothstep(.006,.006+w*1.3,abs(q.y-y)))*step(q.x,g);if(k<1.)put(mix(RED,PAPER,.78),step(q.y,y)*step(q.x,g)*step(.08,q.y)*.55);put(c,a);
    put(c,bx(q,vec2(.03+k*.16,.955),vec2(.06+k*.16,.985)));put(SOFT,bx(q,vec2(.07+k*.16,.96),vec2(.14+k*.16,.98)));}
  if(Q.w>.5&&c_.y<.94&&c_.x<g){put(INKG,ln(q.x-c_.x,.0013)*step(.4,fract(q.y*34.))*.6);x=c_.x*9.;for(float k=0.;k<3.;k++){float z=s*7.+k*2.7,y=.34+k*.13+.17*sin(x*.62+z)*(.5+c_.x*.7)+.05*sin(x*1.9+z*3.)+.02*sin(x*5.3+z),d=length((q-vec2(c_.x,y))*vec2(as,1.));put(PAPER,1.-smoothstep(.02,.02+fwidth(d)*1.3,d));put(k<1.?RED:k<2.?GREEN:BLUE,1.-smoothstep(.0135,.0135+fwidth(d)*1.3,d));}}
}
/* 글줄. 한 줄 = 낱말 막대 몇 개. 친 만큼만 보임 */
float words(vec2 p,float id,float wide){float a=0.,x=0.;for(float k=0.;k<7.;k++){float w=(.06+.11*hh(id*3.7+k*1.9))*wide;if(x+w>1.)break;a+=by(p,vec2(x,.32),vec2(x+w,.68));x+=w+.028*wide;}return a;}
void page(vec2 q,float s,float typed){
  float per=30.,n=11.,all=typed/per,top=max(0.,floor(all)-n+2.-Q.y),y=(.86-q.y)/.86*n*1.02,r=floor(y),id=r+top;put(INKG,bx(q,vec2(.12,.905),vec2(.12+.28+.2*hh(s*3.),.94)));if(y<0.)return;
  float x=(q.x-.12)/.76,f=fract(y),done=clamp((all-id),0.,1.),fig=mod(id+floor(s*9.),13.),nx=mod(id+1.+floor(s*9.),13.);/* 문단의 마지막 줄은 끝까지 차지 않음: job.js 의 lastW */if(id<floor(all)-.5&&(nx>7.5&&nx<11.5||mod(id+1.+floor(s*5.),6.)<.5))done=.4+.45*fract(id*.37+s);W_=vec2(fwidth(x),fwidth(y));
  if(fig>7.5&&fig<11.5){if(done>.0){float fy=1.-(fig-8.+f)/3.7,bi=floor(x*9.),h_=.15+.7*hh(bi+floor((id-fig)/13.)*7.+s);W_=vec2(fwidth(x)*9.,fwidth(x));put(mix(GREEN,PAPER,.35),step(0.,fy)*step(fy,h_)*by(vec2(fract(x*9.),x),vec2(.2,0.),vec2(.8,1.))*.9);}}
  else put(mix(SOFT,INKG,.42),words(vec2(x,f),id+s*50.,1.)*step(x,done)*step(0.,x)*(mod(id+floor(s*5.),6.)<.5?0.:1.));
  float ci=floor(all)-top;put(INKG,bx(vec2(x,y),vec2(fract(all),ci+.2),vec2(fract(all)+.006,ci+.8))*step(.5,fract(tm*1.1)));
}
float codeW(float id,float s){float px=0.;for(float k=0.;k<4.;k++){if(hh(id*1.9+k+s)<.16&&k>0.)break;px+=.125+.2*hh(id*5.3+k*2.7+s*3.);}return px-.035;}
/* 식: 들여쓴 줄과 색 다른 낱말, 오른쪽은 셈이 진행되는 판 */
void code(vec2 q,float s,float typed){
  put(PALE,bx(q,vec2(0.),vec2(.055,1.)));put(PALE*.985,bx(q,vec2(.66,0.),vec2(1.,1.)));
  if(q.x<.66){float per=22.,n=17.,all=typed/per+4.,top=max(0.,floor(all)-n+3.),y=(1.-q.y)*n,r=floor(y),id=r+top,f=fract(y),ind=.035*floor(hh(id*2.1+s)*3.4),x=(q.x-.08-ind)/.55,done=clamp(all-id,0.,1.)*codeW(id,s);W_=vec2(fwidth(q.x)/.55,fwidth(y));
    put(SOFT,by(vec2(q.x,f),vec2(.018,.38),vec2(.038,.62))*step(id,all));float px=0.;for(float k=0.;k<4.;k++){float w=.09+.2*hh(id*5.3+k*2.7+s*3.),e=hh(id+k*3.1);if(hh(id*1.9+k+s)<.16&&k>0.)break;vec3 c=e<.24?RED:e<.46?GREEN:e<.62?SAND:mix(SOFT,INKG,.6);put(c,by(vec2(x,f),vec2(px,.33),vec2(px+w,.67))*step(x,done));px+=w+.035;}
    float ce=fract(all)*codeW(floor(all),s);if(abs(id-floor(all))<.5)put(INKG,by(vec2(x,f),vec2(ce,.18),vec2(ce+.009,.82))*step(.5,fract(tm*1.1)));}
  else{vec2 p=(q-vec2(.69,.06))/vec2(.28,.88);float g=Q.z<-1.?1.:Q.z,y=.56+.26*p.x+.07*sin(p.x*9.+s*20.+L3.y*3.)+.03*sin(p.x*23.+s*9.);put(GREEN,bx(q,vec2(.905,.955),vec2(.955,.99)));put(PAPER,bx(p,vec2(-.03,.46),vec2(1.03,1.03)));put(GREEN,ln(p.y-y,.007)*step(p.x,g)*step(0.,p.x));
    put(SOFT,bx(p,vec2(0.,.34),vec2(1.,.375)));put(GREEN,bx(p,vec2(0.,.34),vec2(g,.375)));for(float k=0.;k<4.;k++){put(SOFT,bx(p,vec2(0.,.24-k*.075),vec2(.3+.2*hh(k+s),.265-k*.075)));put(mix(SOFT,INKG,.6),bx(p,vec2(.72,.24-k*.075),vec2(.72+.26*hh(k*3.+s+floor(g*7.)),.265-k*.075)));}}
}
/* 대화창: 자판으로 친 말이 엔터를 칠 때 올라감. Q.z 누가 한 말인지, L3 (방금 올라온 뒤 흐른 때, 몇째 말) */
void chat(vec2 q,float s){
  put(PALE,bx(q,vec2(0.),vec2(.3,1.)));for(float k=0.;k<6.;k++){vec2 c=vec2(.055,.9-k*.155);float d=length((q-c)*vec2(as,1.));put(k<1.?vec3(1.):PALE,bx(q,vec2(.0,c.y-.07),vec2(.3,c.y+.07)));put(mix(k<2.?GREEN:SAND,PAPER,.25+.4*hh(k+s)),1.-smoothstep(.034,.034+fwidth(d),d));put(SOFT,bx(q,vec2(.1,c.y+.008),vec2(.16+.06*hh(k*3.+s),c.y+.03))+bx(q,vec2(.1,c.y-.032),vec2(.2+.07*hh(k*5.+s),c.y-.014)));}
  float n=L3.y,g=smoothstep(0.,.3,L3.x),y=.15;for(float k=0.;k<7.;k++){float id=n-k,me=mod(floor(Q.z/exp2(k)),2.),two=step(.6,fract(id*.381+s*1.7)),h_=.075+.05*two,w=.16+.3*fract(id*.618+s),x0=me>.5?.95-w:.36;float a=k<1.?g:1.,y0=y;y+=(h_+.032)*a;vec2 lo=vec2(x0,y0),hi=vec2(x0+w,y0+h_);put(me>.5?mix(GREEN,PAPER,.55):PALE,bx(q,lo,hi)*a);put(mix(SOFT,INKG,.5),(bx(q,lo+vec2(.02,h_-.052),vec2(hi.x-.02-.05*hh(id),y0+h_-.03))+two*bx(q,lo+vec2(.02,.024),vec2(lo.x+w*.6,y0+.046)))*a);}
  put(vec3(1.),bx(q,vec2(.33,.03),vec2(.97,.105)));if(Q.x>.5){float w=min(.56,Q.x*.0145);vec2 p=vec2((q.x-.35)/.58,(q.y-.03)/.075);W_=fwidth(p);put(mix(SOFT,INKG,.7),words(p,n*3.1+s*20.,1.)*step(q.x,.35+w)*step(.35,q.x));put(INKG,bx(q,vec2(.354+w,.045),vec2(.357+w,.09))*step(.5,fract(tm*1.1)));}
}
/* 기사: 왼쪽 목록에서 고른 것을 오른쪽에서 읽음 */
vec3 hills(vec2 q,float s);
void news(vec2 q,float s,float sc,float sel){
  put(PALE,bx(q,vec2(0.),vec2(.3,1.)));for(float k=0.;k<6.;k++){float y=.985-k*.165,z=hh(k*2.3+s);put(vec3(1.),step(abs(k-sel),.5)*bx(q,vec2(0.,y-.155),vec2(.3,y)));put(mix(z<.35?GREEN:z<.65?SAND:BLUE,PAPER,.42),bx(q,vec2(.016,y-.132),vec2(.082,y-.026)));put(mix(SOFT,INKG,.6),bx(q,vec2(.098,y-.062),vec2(.2+.08*hh(k+s*3.),y-.036)));put(SOFT,bx(q,vec2(.098,y-.104),vec2(.17+.1*hh(k*3.+s),y-.084)));}
  if(q.x<.31)return;float r=floor(s*97.)+sel*3.;vec2 p=vec2((q.x-.36)/.58,(.965-q.y)/.05+sc);float Y=p.y,id=floor(Y);W_=vec2(fwidth(p.x),fwidth(p.y));
  put(INKG,by(p,vec2(0.,.1),vec2(.7+.25*hh(r),.95))+by(p,vec2(0.,1.35),vec2(.3+.4*hh(r+1.7),2.2)));put(SOFT,by(p,vec2(0.,2.75),vec2(.24,3.1)));
  if(Y>3.8&&Y<9.8&&p.x>0.&&p.x<1.)col=hills(vec2(p.x,(9.8-Y)/6.),hh(r+.3));if(Y>10.4&&mod(id+r,6.)>.5)put(mix(SOFT,INKG,.45),words(vec2(p.x,fract(Y)),id*1.3+r,1.)*step(0.,p.x));
}
/* 영상: 틀어 둔 그림과 자막, 아래는 흐른 만큼 */
void video(vec2 q,float s,float age){
  col=vec3(.2,.235,.23);vec2 p=(q-vec2(.05,.15))/vec2(.9,.81);if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){col=hills(vec2(p.x+sin(age*.05)*.1,p.y),s);vec2 z=vec2(as*.9,.81);for(float k=0.;k<2.;k++){vec2 c=vec2(.34+k*.32,.40+.006*sin(age*(2.1+k)));float h=length((p-c-vec2(0.,.17))*z),b=length((p-c+vec2(0.,.27))*z*vec2(.8,.62));put(mix(INKG,k<1.?BLUE:SAND,.55),1.-smoothstep(.2,.2+fwidth(b),b));put(vec3(.9,.78,.68),1.-smoothstep(.075,.075+fwidth(h),h));put(INKG*.8,(1.-smoothstep(.078,.078+fwidth(h),h))*step(c.y+.19,p.y));}
    float n=floor(age/2.7);vec2 w=vec2((p.x-.2)/.6,(p.y-.05)/.1);W_=fwidth(w);put(vec3(.12),by(w,vec2(-.06,-.05),vec2(1.06,1.05))*.62);put(vec3(.97),words(w,n*1.7+s*30.,1.25)*step(0.,w.x));}
  put(SOFT*.7,bx(q,vec2(.05,.07),vec2(.95,.082)));float g=fract(.1+hh(s*7.)*.5+age/300.);put(GREEN,bx(q,vec2(.05,.066),vec2(.05+.9*g,.086)));float d=length((q-vec2(.05+.9*g,.076))*vec2(as,1.));put(PAPER,1.-smoothstep(.016,.016+fwidth(d),d));
}
/* 일정: 요일 다섯 칸 */
void plan(vec2 q,float s){float x=q.x*5.,y=(1.-q.y)*9.,i=floor(x),f=fract(x);W_=vec2(fwidth(x),fwidth(y));put(PALE,step(y,1.));put(SOFT,by(vec2(f,y),vec2(.35,.38),vec2(.62,.62)));if(i==2.)put(mix(GREEN,PAPER,.86),step(1.,y));put(PALE,by(vec2(f,y),vec2(-.01,0.),vec2(.014,9.)));put(PALE,by(vec2(f,fract(y)),vec2(-1.,-.1),vec2(2.,.03))*step(1.,y));for(float k=0.;k<3.;k++){float a=1.2+k*2.6+floor(hh(i*3.+k+s)*2.),h_=1.+floor(hh(i+k*7.+s)*1.9);if(hh(i*9.+k*3.+s)<.28)continue;float e=hh(i+k*1.7+s*3.);vec3 c=e<.4?GREEN:e<.7?SAND:e<.86?BLUE:RED;put(mix(c,PAPER,.45),by(vec2(f,y),vec2(.08,a),vec2(.92,a+h_)));put(mix(c,INKG,.35),by(vec2(f,y),vec2(.16,a+.22),vec2(.5+.25*e,a+.42)));}
  /* 끌어서 만든 자리와 이름 */if(L3.x>-90.){vec2 lo=vec2(L3.x+.012,L3.y-max(L3.z,.012)),hi=vec2(L3.x+.188,L3.y);put(mix(GREEN,PAPER,.2),bx(q,lo,hi));put(PAPER,bx(q,vec2(lo.x+.014,hi.y-.05),vec2(lo.x+.014+.13*L3.w,hi.y-.028)));}}
/* 자리를 비우면: 숲 언덕 배경 */
vec3 hills(vec2 q,float s){vec3 c=mix(vec3(.93,.95,.93),vec3(.83,.89,.88),q.y);float d=length((q-vec2(.72,.7))*vec2(as,1.));c=mix(c,vec3(.985,.93,.82),1.-smoothstep(.1,.1+fwidth(d),d));for(float k=0.;k<3.;k++){float y=.52-k*.15+.07*sin(q.x*(3.+k*1.7)+s*9.+k*2.)+.03*sin(q.x*(8.-k)+k*5.),w=fwidth(q.y-y);c=mix(c,mix(vec3(.74,.82,.74),vec3(.47,.60,.47),k/2.),1.-smoothstep(y-w,y+w,q.y));}return c;}
void draw(float kind,vec2 q,float s,float age){
  col=PAPER;vec2 c=vec2(v1.x,v1.y/.935);
  if(kind<.5)chart(q,s,30.,Q.y,c,as);
  else if(kind<1.5){if(q.x<.64)chart(vec2(q.x/.64,q.y),s+(Q.z+9.)*.0731,20.,0.,vec2(c.x/.64,c.y),as*.64);else{table(vec2((q.x-.645)/.355,q.y),s,15.,Q.y,c.x>.64?c.y:-9.,Q.z);put(SOFT,bx(q,vec2(.638,0.),vec2(.642,1.)));}}
  else if(kind<2.5)table(q,s,14.,Q.y,c.y,Q.z);
  else if(kind<3.5)lines(q,s,age);
  else if(kind<4.5)page(q,s,Q.x);
  else if(kind<5.5)code(q,s,Q.x);
  else if(kind<6.5)chat(q,s);
  else if(kind<7.5)plan(q,s);
  else if(kind<8.5)news(q,s,Q.y,Q.z);
  else video(q,s,age);
}
void main(){vec4 diffuseColor=vec4(1.);
#include <clipping_planes_fragment>
  vec2 q=u;float s=v0.z,age=v2.x,wipe=clamp(age/.28,0.,1.);
  if(q.y>.935){col=PALE*.97;for(float k=0.;k<3.;k++){float d=length((q-vec2(.022+k*.022,.968))*vec2(as,1.));put(SOFT,1.-smoothstep(.0105,.0105+fwidth(d),d));}for(float k=0.;k<4.;k++)put(abs(k-mod(v0.x,4.))<.5?PAPER:PALE*.93,bx(q,vec2(.12+k*.15,.935),vec2(.255+k*.15,.985)));}
  else{q.y/=.935;Q=vec4(v1.z,v1.w,v2.z,step(1.,v2.y));L3=v3;draw(v0.x,q,s,age);if(wipe<1.){vec3 a=col;Q=vec4(v4.y,v4.z,v4.w,0.);L3=vec4(-99.,0.,0.,0.);draw(v0.y,q,v4.x,9.);float w=smoothstep(0.,1.,wipe);col=mix(col,a,w);}}
  /* 마우스 화살표 */
  float ck=fract(v2.y)*2.;vec2 p=(u-v1.xy)*vec2(as,1.);float z=.058+.01*ck;p/=z;float a=max(min(min(p.x,-(p.y+p.x)*.71),(p.y+1.-p.x*.42)*.92),min(min(p.y+1.32,-p.y-.55),.085-abs(p.x-.29+(p.y+.95)*.42))),fw=fwidth(p.x)+fwidth(p.y);if(v1.x>=0.){put(vec3(1.),smoothstep(-.09-fw,-.09,a));put(INKG*.55,smoothstep(-.02,-.02+fw,a));if(ck>.01){float d=length(p);put(GREEN,(1.-smoothstep(.06,.06+fw,abs(d-1.1*(1.-ck)-.2)))*ck);}}
  col=mix(col,hills(u,s),v2.w);
  /* 꺼진 화면은 어두운 유리 */
  vec3 off=mix(vec3(.30,.34,.335),vec3(.40,.44,.43),smoothstep(.2,.95,u.x*.5+u.y*.6));col=mix(off*mix(1.,.55,dark),col*mix(1.,.9,dark),v0.w);
  gl_FragColor=vec4(pow(max(col,0.),vec3(2.2)),op);
#include <colorspace_fragment>
}`;
const paneM=fade=>{const m=new THREE.ShaderMaterial({transparent:!!fade,clipping:true,clippingPlanes:CUT,uniforms:{},vertexShader:`#include <clipping_planes_pars_vertex>
attribute vec4 a0,a1,a2,a3,a4;varying vec2 u;varying vec4 v0,v1,v2,v3,v4;varying float as;void main(){u=uv;v0=a0;v1=a1;v2=a2;v3=a3;v4=a4;as=length(instanceMatrix[0].xyz)/length(instanceMatrix[1].xyz);vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
#include <clipping_planes_vertex>
gl_Position=projectionMatrix*mvPosition;}`,fragmentShader:PANE_FS});m.uniforms={tm:paneT,mk:paneL,dark:U.on,op:{get value(){return m.opacity}}};return m},paneT={value:0},paneL={value:0};
/* 물건 하나에 달린 화면 자리: 물건 좌표의 가운데 · 높이 · 보는 쪽 · 크기 · 마우스 자리 · 앉는 사람 자리 */
function panes(t){const d=T[t],o=[],one=(x,z,y,a)=>{const s=Math.sin(a),c=Math.cos(a);o.push({x:x-.4235*s,z:z-.4235*c,y:y+.3735,a,w:.575,h:.315,m:{x:x+.31*c+.005*s,z:z-.31*s+.005*c,y},p:{x:x+.36*s,z:z+.36*c}})};
  if(d.desk)for(const k of d.two?[1,-1]:[1])for(let i=0;i<d.desk;i++)one((i-(d.desk-1)/2)*1.6,k*(d.D/2-.14),.76,k>0?0:Math.PI);
  if(d.pc)one(0,.21,0,0);
  for(const[x,z,f]of d.laps||[])o.push({x,z:z-f*.1155,y:d.hi+.12,a:f>0?0:Math.PI,w:.3,h:.18,p:{x,z:z+f*.42},lap:1});return o}
const DESKS={};
/* 층 하나의 화면과 마우스 */
function deskScreens(lv,list,fade){const old=DESKS[lv]?.L||[],G=new THREE.Group(),L=[];G.name='desks';for(const i of list){const up=T[i.t].top?perch(i):0;panes(i.t).forEach((s,n)=>{const q=spin(s,i.x,i.z,i.a),p=spin(s.p,i.x,i.z,i.a),m=s.m&&spin(s.m,i.x,i.z,i.a),key=i.id+'#'+n,o=old.find(o=>o.key===key);L.push({...(o||{seed:rnd(),kind:0,was:0,age:9,typed:0,cx:.3+rnd()*.4,cy:.3+rnd()*.4,on:0,lock:1,gone:999,scroll:0,sel:-9,line:null,mask:37,n:9,mx:0,mz:0,click:0}),key,lv,s,x:q.x,z:q.z,a:q.a,y:s.y+up,px:p.x,pz:p.z,m:m&&{x:m.x,z:m.z,y:s.m.y+up},who:null})})}
  DESKS[lv]={L};if(!L.length)return G;const g=new THREE.PlaneGeometry(1,1),n=L.length,at_=['a0','a1','a2','a3','a4'].map(k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a}),mt=paneM(fade);if(fade){mt.userData.base=1;fade.push(mt)}const M=new THREE.InstancedMesh(g,mt,n);M.frustumCulled=false;M.renderOrder=1;
  L.forEach((o,k)=>{const c=Math.cos(o.a),s=Math.sin(o.a),f=.0042;CM.makeRotationY(o.a);CM.scale(V(o.s.w,o.s.h,1));CM.setPosition(X(o.x)+s*f,o.y,Z(o.z)+c*f);M.setMatrixAt(k,CM)});G.add(M);
  const W=L.filter(o=>o.m);if(W.length){const b=new Batch(),o=at(b,0,0,0);o.pad(.06,.024,.1,0,.002,0,WHITE,0,0,.012);const q=new THREE.BufferGeometry(),f=a=>new THREE.Float32BufferAttribute(a,3);q.setAttribute('position',f(b.p));q.setAttribute('normal',f(b.n));q.setAttribute('color',f(b.c));let fm=flat;if(fade){fm=dup(flat);fm.transparent=true;fm.userData.base=1;fade.push(fm)}const mm=[new THREE.InstancedMesh(q,fm,W.length),new THREE.InstancedMesh(q,INKS,W.length)];mm[1].name='ink';for(const m of mm){m.frustumCulled=false;G.add(m)}DESKS[lv].mice={mm,W};W.forEach((o,k)=>mouseAt(DESKS[lv].mice,k,o))}
  Object.assign(DESKS[lv],{M,at:at_});panesUp(DESKS[lv]);return G}
function mouseAt(D,k,o){const c=Math.cos(o.a),s=Math.sin(o.a);CM.makeRotationY(o.a+(o.ry||0));/* 마우스는 쥔 손과 같은 쪽을 봄 */CM.setPosition(X(o.m.x)+c*o.mx-s*o.mz,o.m.y,Z(o.m.z)-s*o.mx-c*o.mz);for(const m of D.mm){m.setMatrixAt(k,CM);m.instanceMatrix.needsUpdate=true}}
function panesUp(D){D.L.forEach((o,k)=>{D.at[0].setXYZW(k,o.kind,o.was,o.seed,o.on);D.at[1].setXYZW(k,o.lap||o.s.lap?-1:o.cx,o.cy,o.typed,o.scroll);D.at[2].setXYZW(k,o.age,Math.min(.998,o.click)*.5+(o.who?.act.w.mouse>.6?1:0),o.kind===6?o.mask:o.sel??-9,o.lock);const l=o.kind===6||o.kind===5?[o.born??9,o.n||0,0,0]:o.line||[-99,0,0,0],w=o.old||[0,0,0,-9];D.at[3].setXYZW(k,...l);D.at[4].setXYZW(k,...w)});for(const a of D.at)a.needsUpdate=true}
/* 누가 어느 화면 앞에 있나: 0.4초마다 한 번 */
let deskT=0;function whoSits(){for(const lv of LVS)for(const o of DESKS[lv]?.L||[])o.who=null;for(const p of folk){if(p.away||!p.g.visible&&!p.lvNow)continue;const lv=p.lvNow(),L=DESKS[lv]?.L;if(!L?.length)continue;const sit=p.mode==='sit'&&p.desk&&p.sitK>.9,up=p.mode==='use'&&p.u?.k==='stand';if(!sit&&!up)continue;const[u,v]=p.where();let b=null,bd=up?.9:.62;for(const o of L){const d=Math.hypot(o.px-u,o.pz-v);if(d<bd){bd=d;b=o}}if(b)b.who=p;p.pane=b}}
let barT=0;function deskRun(dt){if(!calm)paneT.value=NOW%3600;paneL.value=trading()?1:0;if((deskT-=dt)<=0){deskT=.4;whoSits()}const bar=paneL.value*Math.floor(paneT.value/14),step=bar-barT;barT=bar;
  for(const lv of LVS){const D=DESKS[lv];if(!D?.M)continue;const vis=seen_(lv);let k=0;for(const o of D.L){const p=o.who,i=o.m?k++:-1;o.age+=dt;o.click=Math.max(0,o.click-dt*2.6);if(o.born!=null)o.born+=dt;/* 새 봉이 생기면 그어 둔 선도 봉을 따라감 */if(step&&o.line&&o.kind<2){o.line[0]-=step;o.line[2]-=step}
    if(p){o.gone=0;if(p.kp)onKeys(p,dt);/* 자리에 앉으면 하던 창이 켜짐. 처음이면 맡은 일의 첫 창 */if(o.lock>.9&&!o.woke){o.woke=1;if(!o.K){o.kind=JOBS[taskOf(p)][0][0];ownWin(o)}o.was=o.kind;o.age=9}o.lock+=(0-o.lock)*Math.min(1,dt*3);o.on+=(1-o.on)*Math.min(1,dt*3);
      /* 마우스는 화살표와 함께 움직임 */if(i>=0&&p.mus){o.mx=p.mus[0];o.mz=p.mus[1];if(vis)mouseAt(D.mice,i,o)}
      if(o.to!=null&&o.to!==o.scroll){const d=o.to-o.scroll;o.scroll+=Math.sign(d)*Math.min(Math.abs(d),dt*Math.max(9,Math.abs(d)*7))}if(o.kind===8)o.scroll=o.to=K_(o.scroll,0,34);if(o.kind===2||o.kind===1||o.kind===4)if(o.to<0)o.to=0;
      if(o.kind===5&&o.sel>=0&&o.sel<1)o.sel=Math.min(1,o.sel+dt/6.5);/* 대화창: 내가 말한 뒤에 답이 옴 */if(o.kind===6&&o.typed<1&&(o.wait=(o.wait??jr(5,14))-dt)<=0){said_(o,0);o.wait=jr()<.35?jr(1.2,2.6):jr(9,26)}
    }else{o.gone+=dt;o.woke=0;o.run=null;const far=o.gone>240;o.lock+=((o.gone>14?1:0)-o.lock)*Math.min(1,dt*1.6);o.on+=((far?0:o.gone>14?.82:1)-o.on)*Math.min(1,dt*1.2)}}
    if(vis)panesUp(D)}}
const pin_=(a,b,v)=>v<a?a:v>b?b:v;

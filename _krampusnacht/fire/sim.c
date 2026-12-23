// 2D burning-gas simulation: fuel burns into heat, heat rises, swirls are sharpened. Writes raw frames of heat and smoke.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define NX 224
#define NY 336
#define I(x,y) ((y)*NX+(x))
typedef float A[NX*NY]; static A u,v,u0,v0,T,T0,F,F0,p,p1,dv,w,S,S0;
static float smp(const float*a,float x,float y){ if(x<0)x=0;if(y<0)y=0;if(x>NX-1.001f)x=NX-1.001f;if(y>NY-1.001f)y=NY-1.001f;int i=x,j=y;float s=x-i,t=y-j;const float*q=a+I(i,j);return (q[0]*(1-s)+q[1]*s)*(1-t)+(q[NX]*(1-s)+q[NX+1]*s)*t;}
static void adv(float*d,const float*s,float dt,float k){ for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=I(x,y);float mx=x-.5f*dt*u0[i],my=y-.5f*dt*v0[i];float px=x-dt*smp(u0,mx,my),py=y-dt*smp(v0,mx,my);d[i]=smp(s,px,py)*k;}}
static unsigned sd=7; static float rnd(){sd=sd*1664525u+1013904223u;return (sd>>8)/16777216.f;}
static float hs(int x,int y){unsigned n=x*374761393u+y*668265263u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffff)/65535.f;}
static float vn(float x,float y){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return (hs(i,j)*(1-a)+hs(i+1,j)*a)*(1-b)+(hs(i,j+1)*(1-a)+hs(i+1,j+1)*a)*b;}
int main(int c,char**av){ float width=atof(av[1]),power=atof(av[2]),cool=atof(av[3]); int warm=atoi(av[4]),frames=atoi(av[5]),sub=atoi(av[6]); float gust=atof(av[7]); FILE*f=fopen(av[8],"wb"); float dt=.9f,t=0; int n=0;
 for(int s=0;s<warm+frames*sub;s++){ t+=dt; memcpy(u0,u,sizeof u);memcpy(v0,v,sizeof v);
  for(int y=2;y<26;y++)for(int x=0;x<NX;x++){float q=(x-NX/2)/(width*NX*.5f);float e=1-q*q;if(e<=0)continue;float nn=vn(x*.055f+3,t*.034f)*.65f+vn(x*.14f,t*.075f+9)*.45f;float a=powf(e,.55f)*(nn>.42f?(nn-.42f)*2.6f:0)*(1-fabsf(y-12)/14.f);if(a>0){int i=I(x,y);F[i]=fminf(1.25f,F[i]+a*.55f*power);T[i]=fmaxf(T[i],a*.8f);}}
  adv(u,u0,dt,.9985f);adv(v,v0,dt,.9985f);memcpy(T0,T,sizeof T);memcpy(F0,F,sizeof F);memcpy(S0,S,sizeof S);adv(T,T0,dt,1);adv(F,F0,dt,1);adv(S,S0,dt,.992f);
  for(int i=0;i<NX*NY;i++){float b=F[i]>.0f?fminf(F[i],.036f+.05f*F[i]):0;F[i]-=b;T[i]+=b*2.35f;float q=T[i];T[i]-=cool*(.012f*q+.03f*q*q*q);if(T[i]<0)T[i]=0;S[i]+=b*.25f;v[i]+=dt*(T[i]*.13f);}
  for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++)w[I(x,y)]=.5f*(v[I(x+1,y)]-v[I(x-1,y)]-u[I(x,y+1)]+u[I(x,y-1)]);
  for(int y=2;y<NY-2;y++)for(int x=2;x<NX-2;x++){int i=I(x,y);float gx=.5f*(fabsf(w[i+1])-fabsf(w[i-1])),gy=.5f*(fabsf(w[i+NX])-fabsf(w[i-NX])),l=sqrtf(gx*gx+gy*gy)+1e-5f;gx/=l;gy/=l;float k=.085f;u[i]+=dt*k*gy*w[i];v[i]-=dt*k*gx*w[i];u[i]+=dt*gust*(vn(t*.02f,y*.012f)-.5f)*.16f*(y/(float)NY);}
  for(int y=0;y<NY;y++)for(int k=0;k<18;k++){float q=1-.10f*(1-k/18.f);int a=I(k,y),b=I(NX-1-k,y);u[a]*=q;u[b]*=q;T[a]*=q;T[b]*=q;v[a]=v[a]*q+1.6f*(1-q);v[b]=v[b]*q+1.6f*(1-q);}
  for(int k=0;k<NX*NY;k++)p[k]*=.8f; for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){int i=I(x,y);dv[i]=.5f*(u[i+1]-u[i-1]+v[i+NX]-v[i-NX])-(F[i]>.02f?.022f:0);}
  for(int k=0;k<34;k++)for(int rb=0;rb<2;rb++)for(int y=1;y<NY-1;y++)for(int x=1+((y+rb)&1);x<NX-1;x+=2){int i=I(x,y);float q=(p[i-1]+p[i+1]+p[i-NX]+p[i+NX]-dv[i])*.25f;p[i]+=1.72f*(q-p[i]);}
  for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){int i=I(x,y);u[i]-=.5f*(p[i+1]-p[i-1]);v[i]-=.5f*(p[i+NX]-p[i-NX]);if(v[i]>10)v[i]=10;if(v[i]<-5)v[i]=-5;if(u[i]>5)u[i]=5;if(u[i]<-5)u[i]=-5;} for(int x=0;x<NX;x++){v[I(x,0)]=1.6f;v[I(x,1)]=v[I(x,1)]*.9f+.16f;u[I(x,0)]=0;p[I(x,NY-1)]=0;}
  if(s>=warm&&(s-warm)%sub==0){fwrite(T,4,NX*NY,f);fwrite(S,4,NX*NY,f);n++;} }
 fclose(f);return 0;}

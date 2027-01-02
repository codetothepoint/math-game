// The galaxy of the star chart, in two layers (specs TS-67): the arms behind the worlds, and a nearer layer of the same arms,
// the fog, that passes in front of every world that is out of reach.
//
// Both follow one spiral, the route's own. Nothing in them knows where the worlds are. Their strands are noise stretched
// along the spiral: `across` counts round from arm to arm, and `along` is the length of the arm so far, so every strand,
// break and lane runs the way the arm does. All of it is drawn once into a texture when the chart is made; each picture after
// that only reads it, and cuts it into flat bands.
import * as THREE from 'three'
import { ARM, HOP } from './galaxy.js'

export const REACH = 5.4 // how far out the texture goes, in the galaxy's own units
const SIZE = 2048,
  CODE = [0.3, 0.3],
  num = (v) => v.toFixed(4)

const NOISE = `
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}`

const FIELD = `precision highp float;varying vec2 v;uniform vec2 code;${NOISE}
// noise that comes round again after N steps across
float pn(vec2 p,float N){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=floor(mod(i.x+.25,N)),b=floor(mod(i.x+1.25,N));return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}
float ridge(float x){return 1.-abs(2.*x-1.);}
void main(){vec2 g=v*${num(REACH)};float R=length(g),a=atan(-g.y,g.x),m=n(g*1.7+3.)*.6+n(g*4.3)*.4;
  float spiral=a-(${(2 * HOP).toFixed(1)}*R+${num(ARM.bend)}/max(R,.35)+${num(ARM.from)});
  // the arms wander a little, and swell and thin out along their length
  float sway=(n(g*1.1+31.)-.5)*1.5+(n(g*3.1+5.)-.5)*.7,phase=spiral+sway,swell=.55+.75*n(g*1.35+61.);
  // the arm with the worlds is the great one; the one across from it is fainter, and splits into branches further out
  float main_=pow(.5+.5*cos(phase),1.5),other=pow(.5+.5*cos(phase+3.14+(n(g*.8+90.)-.5)*1.6),3.),branch=pow(.5+.5*cos(3.*spiral+4.2*R+sway),4.)*smoothstep(1.3,2.6,R);
  float arm=clamp(main_*(.72+.5*swell)+other*.58*swell+branch*.28*swell,0.,1.25);
  float out_=R+(m-.5)*1.5,fade=1.-smoothstep(2.3,4.9,out_);
  float c=(spiral+(n(g*2.3+40.)-.5)*1.1+(n(g*6.+9.)-.5)*.35)/6.2831853,l=2.*R*R; // across, along
  // strands at four sizes
  float s1=pn(vec2(c*9.,l*.42),9.),s2=pn(vec2(c*20.+.5,l*.75+20.),20.),s3=pn(vec2(c*44.,l*1.3+50.),44.),s4=n(g*19.);
  float strands=s1*.40+s2*.32+s3*.18+s4*.10;
  // spurs leave an arm at a steeper angle and fray out
  float spur=smoothstep(.70,1.,ridge(pn(vec2(c*14.+l*.55+(n(g*3.)-.5)*.8,l*.35+80.),14.)))*smoothstep(.25,.7,arm)*(1.-smoothstep(.8,1.1,arm));
  // thin dark lanes along the inner side of each arm
  float lane=smoothstep(.70,1.,ridge(pn(vec2(c*13.+.3,l*.26+130.),13.)))*smoothstep(.2,.7,arm)*(.5+.5*n(g*2.+17.))*smoothstep(.75,1.5,R);
  float D=arm*1.0*fade+.02*fade+(strands-.5)*1.2*fade*(.28+.8*arm)+spur*.22*fade-lane*.38*fade;
  // the light of the middle reaches out along the arms
  D+=exp(-R*1.25)*.75*(.75+.5*strands);
  D=max(D,mix(.80,0.,smoothstep(.7,1.25,R))+(strands-.5)*.3); // no gaps in the light round the middle
  // the nearer layer: the same arms, their own strands, longer and more broken
  float c2=(spiral+(n(g*1.9+70.)-.5)*1.3+(n(g*5.+19.)-.5)*.4)/6.2831853;
  float f1=pn(vec2(c2*8.+.37,l*.30+200.),8.),f2=pn(vec2(c2*19.,l*.55+240.),19.),f3=pn(vec2(c2*42.,l*1.1+280.),42.);
  float f4=pn(vec2(c2*90.,l*1.9+310.),90.),wide=smoothstep(1.4,2.8,R); // further out a strand would be wider: finer ones take over
  // its great arm runs a little outside the worlds' own, and it comes and goes along its length
  float front=pow(.5+.5*cos(phase-.45),1.5)*(.62+.6*n(g*1.25+140.));
  float F=(mix(f1,f3,wide)*.38+f2*.34+mix(f3,f4,wide)*.28-.5)*2.7+.16+min(front,1.)*.56;
  F-=lane*.35+smoothstep(.72,1.,ridge(pn(vec2(c2*23.+.4,l*.5+350.),23.)))*.42*wide;
  F*=(1.-smoothstep(2.9,4.5,out_))*smoothstep(.75,1.15,R);
  gl_FragColor=vec4(vec2(D,F)*code.x+code.y,0.,1.);}`

/** Draws the two layers once. Gives their uniforms for the shaders here, draw() for after the context was lost, and dispose(). */
export function makeField(gl) {
  // Where half floats can't be drawn into, the layers are squeezed into plain bytes: from CODE[1] on, 1 / CODE[0] of them.
  const fine = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some((e) =>
      gl.extensions.has(e),
    ),
    code = fine ? [1, 0] : CODE,
    to = new THREE.WebGLRenderTarget(SIZE, SIZE, {
      type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType,
      format: fine ? THREE.RGFormat : THREE.RGBAFormat,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
    }),
    scene = new THREE.Scene(),
    g = new THREE.PlaneGeometry(2, 2),
    m = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      uniforms: { code: { value: new THREE.Vector2(...code) } },
      fragmentShader: FIELD,
    }),
    q = new THREE.Mesh(g, m)
  q.frustumCulled = false
  scene.add(q)
  const draw = () => {
    gl.setRenderTarget(to)
    gl.render(scene, new THREE.Camera())
    gl.setRenderTarget(null)
  }
  draw()
  return {
    uniforms: { field: { value: to.texture }, code: { value: new THREE.Vector2(...code) } },
    draw,
    dispose() {
      g.dispose()
      m.dispose()
      to.dispose()
    },
  }
}

const COMMON = `
uniform vec2 res,off,mid,unit;uniform float t,px,turn,near;uniform sampler2D field;uniform vec2 code;${NOISE}
vec3 stars(vec2 p,float cell,float size,float k){vec2 q=p/cell,i=floor(q),f=fract(q)-.5;float r=h(i);if(r>k)return vec3(0.);vec2 o=(vec2(h(i+7.1),h(i+3.7))-.5)*.7;vec2 d=(f-o)*cell;float s=size*(.55+.9*h(i+1.3));float tw=.72+.28*sin(t*(1.+2.*h(i+5.))+r*60.);
  float a=smoothstep(s+.6,s-.6,length(d));if(h(i+9.)>.86){vec2 e=abs(d);float w=s*2.6;a=max(a,smoothstep(.6,-.4,e.x*e.y*1.1/s+(e.x+e.y)-w));}
  vec3 c=mix(vec3(1.,.95,.8),mix(vec3(.72,.88,1.),vec3(1.,.78,.6),step(.5,h(i+2.2))),.55);return c*a*tw;}
vec2 read(vec2 g){float C=cos(turn),S=sin(turn);g.y=-g.y;g=vec2(C*g.x+S*g.y,C*g.y-S*g.x);g.y=-g.y;return (texture2D(field,g/${num(2 * REACH)}+.5).rg-code.y)/code.x;}
float cut(float at,float D,float e){return smoothstep(at-e,at+e,D);}
// the bands of the arms, warmer toward the middle
vec3 glow(vec3 c,float D,float e,float warm){vec3 w=warm*vec3(.30,.10,.02);
  c=mix(c,vec3(.125,.140,.310),cut(.14,D,e));c=mix(c,vec3(.160,.160,.365),cut(.28,D,e));c=mix(c,vec3(.205,.185,.435),cut(.42,D,e));
  c=mix(c,vec3(.250,.210,.495)+w*.5,cut(.56,D,e));c=mix(c,vec3(.305,.240,.555)+w*.7,cut(.70,D,e));c=mix(c,vec3(.375,.275,.610)+w*.85,cut(.84,D,e));
  c=mix(c,vec3(.455,.335,.675)+w,cut(.99,D,e));return mix(c,vec3(.560,.420,.745)+w,cut(1.16,D,e));}`

export const SKY = `${COMMON}
void main(){vec2 p=gl_FragCoord.xy/px;vec2 q=(p+off*.12)/420.;q=mat2(.82,.57,-.57,.82)*q;q+=(vec2(n(q*2.3+4.),n(q*2.3+14.))-.5)*.55;float v=n(q*1.3)*.62+n(q*2.9+7.)*.38;float w=fwidth(v)+.001;
  vec3 c=vec3(.075,.10,.205);c=mix(c,vec3(.098,.13,.262),cut(.42,v,w));c=mix(c,vec3(.135,.165,.33),cut(.60,v,w));c=mix(c,vec3(.185,.19,.39),cut(.74,v,w));
  vec2 g=(p-mid)/unit;float R=length(g);
  if(R<${num(REACH - 0.05)}){float D=read(g).r,e=fwidth(D)*.8+.002;
    float warm=exp(-R*.9);c=glow(c,D,e,warm);
    // the bright middle, its edge as frayed as the arms that leave it
    float q0=R+(.62-D*.5)*mix(.12,.55,smoothstep(.25,.62,R))+(n(g*1.7+3.)*.6+n(g*4.3)*.4-.5)*.10,w0=fwidth(q0)+.001;
    c=mix(c,vec3(.52,.35,.66),smoothstep(.74+w0,.74-w0,q0));c=mix(c,vec3(.72,.47,.66),smoothstep(.58+w0,.58-w0,q0));c=mix(c,vec3(.93,.64,.58),smoothstep(.43+w0,.43-w0,q0));c=mix(c,vec3(1.,.78,.60),smoothstep(.33+w0,.33-w0,q0));c=mix(c,vec3(1.,.88,.68),smoothstep(.23+w0,.23-w0,q0));c=mix(c,vec3(1.,.97,.86),smoothstep(.12+w0,.12-w0,q0));
    // dust of small stars, thick in the arms
    vec2 d=(p-mid)/near;c+=stars(d+90.,5.,.42/near,D*D*.55)*.5;c+=stars(d,9.,.62/near,D*.5)*.8;c+=stars(d+50.,23.,1.05/near,D*.4)*.9;}
  c+=stars(p+off*.16,46.,.85,.42)*.75;c+=stars(p+off*.3+31.,92.,1.35,.42);c+=stars(p+off*.5+77.,190.,2.1,.45);gl_FragColor=vec4(min(c,1.),1.);}`

/** The fog: the nearer layer, over the whole view. z: what stands before it is clear of it. */
export function makeFog(skyU, z) {
  const g = new THREE.PlaneGeometry(400, 400),
    m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: skyU,
        vertexShader:
          'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `${COMMON}
void main(){vec2 p=gl_FragCoord.xy/px,g=(p-mid)/unit;if(length(g)>${num(REACH - 0.05)})discard;float F=read(g).g,e=fwidth(F)*.8+.002;
  float a=cut(.30,F,e)*.34;vec3 c=vec3(.215,.19,.45);
  float b=cut(.46,F,e);a=mix(a,.58,b);c=mix(c,vec3(.240,.205,.480),b);b=cut(.60,F,e);a=mix(a,.76,b);c=mix(c,vec3(.290,.232,.540),b);
  b=cut(.74,F,e);a=mix(a,.86,b);c=mix(c,vec3(.350,.262,.592),b);b=cut(.90,F,e);a=mix(a,.90,b);c=mix(c,vec3(.425,.315,.650),b);
  if(a<.01)discard;vec2 d=(p-mid)/near+17.;vec3 s=stars(d+30.,5.,.42/near,(F-.25)*.5)*.55+stars(d,10.,.62/near,(F-.25)*.7)*.85+stars(d+70.,25.,1.05/near,(F-.25)*.55);
  gl_FragColor=vec4(min(c+s,1.),max(a,min(1.,s.r*1.2)));}`,
      }),
    )
  m.frustumCulled = false
  m.position.z = z
  m.renderOrder = -4
  return m
}

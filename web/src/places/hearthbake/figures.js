import * as THREE from 'three'
import { People } from './people.js'
// A drawn person standing in the 3D town: a picture on an upright card that always faces the camera's side, redrawn as they step and turn.
export const PITCH = 0.56,
  CAM_FAR = 260
const DRAWN = 0.0186 // camera pitch in radians; one drawing unit in town units
/** people: whose drawing they are. Each world's people have a look of their own (AD-07). tall: how tall they stand beside Tessera's. */
export function makeFigures(people = People, { tall = 1 } = {}) {
  const UNIT = DRAWN * tall,
    CW = 132,
    CH = 152,
    FOOT = 13
  const blend = {
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  }
  const shadowMat = new THREE.ShaderMaterial({
    ...blend,
    depthWrite: false,
    vertexShader:
      'varying vec2 vU;void main(){vU=uv*2.-1.;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.05;gl_Position=projectionMatrix*p;}',
    fragmentShader:
      'varying vec2 vU;void main(){float r=length(vU);float a=(1.-smoothstep(.93,1.,r))*.27;gl_FragColor=vec4(vec3(.30,.16,.16)*a,a);}',
  })
  const disc = new THREE.PlaneGeometry(1, 1)
  disc.rotateX(-Math.PI / 2)
  const shadow = (w, d = w) => {
    const m = new THREE.Mesh(disc, shadowMat)
    m.scale.set(w, 1, d)
    m.position.y = 0.012
    m.renderOrder = 1
    return m
  }
  function person(spec, { res = 2 } = {}) {
    const cv = document.createElement('canvas')
    cv.width = CW * res
    cv.height = CH * res
    const c = cv.getContext('2d'),
      tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.NoColorSpace
    tex.premultiplyAlpha = true
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    const g = new THREE.PlaneGeometry(CW * UNIT, (CH * UNIT) / Math.cos(PITCH))
    g.translate(0, ((CH / 2 - FOOT) * UNIT) / Math.cos(PITCH), 0)
    const mt = new THREE.ShaderMaterial({
      ...blend,
      uniforms: {
        map: { value: tex },
        bias: { value: 0.2 },
        shade: { value: 1 },
        door: { value: [0, 0, 0, 0] },
        dn: { value: [0, 0, 0, 0] },
      },
      vertexShader:
        'uniform float bias;varying vec2 vU;varying vec3 vW;varying vec3 vC;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vC=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);vec4 p=viewMatrix*w;p.z+=bias;gl_Position=projectionMatrix*p;}',
      // in a doorway: whatever of them is past the wall shows only through the opening, and gets darker further in. At a window
      // nothing of them shows below its sill either
      fragmentShader: `uniform sampler2D map;uniform float shade;uniform vec4 door,dn;varying vec2 vU;varying vec3 vW;varying vec3 vC;void main(){vec4 t=texture2D(map,vU);if(t.a<.35)discard;vec3 c=t.rgb*mix(vec3(.875,.835,.89),vec3(1.),shade);gl_FragDepth=gl_FragCoord.z;
        if(dn.z>0.){vec3 q=vW-door.xyz;if(door.w>0.&&q.y<0.)discard;vec2 n=dn.xy;float b=.125-dot(q.xz,n);if(b>0.){if(dot(vC.xz,n)<.05)discard;float k=b/dot(vC.xz,n);vec3 h=q+vC*k;float u=abs(dot(h.xz,vec2(n.y,-n.x))),r=dn.z*.5,top=dn.w-r;if(u>r||h.y>top&&length(vec2(u,h.y-top))>r)discard;c*=mix(vec3(1.),vec3(.42,.3,.28),smoothstep(0.,.8,b));gl_FragDepth=gl_FragCoord.z-(k+.02)/${(CAM_FAR - 1).toFixed(1)};}}
        gl_FragColor=vec4(c,t.a);}`,
    })
    const root = new THREE.Group(),
      card = new THREE.Mesh(g, mt)
    card.renderOrder = 3
    root.add(shadow(0.92 * (spec.size || 1), 0.92 * (spec.size || 1)), card)
    let last = ''
    root.spec = spec
    root.tris = 2
    // st: {phi, step, blink, mood, wave, carry, t}
    root.show = (st, yaw, ok = true) => {
      card.rotation.y = yaw - root.rotation.y
      if (!ok && last) return false
      const key = [
        Math.round((((st.phi % 6.2832) + 6.2832) % 6.2832) / 0.7854) % 8,
        st.step == null ? 'i' + (Math.round((st.t || 0) * 2) % 12) : Math.round(st.step * 14) % 14,
        st.blink ? 1 : 0,
        st.mood,
        st.carry,
        st.wave ? Math.round(st.t * 10) : 0,
      ].join()
      if (key === last) return false
      last = key
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, cv.width, cv.height)
      c.setTransform(res, 0, 0, res, (CW / 2) * res, (CH - FOOT) * res)
      people.draw(c, spec, st)
      tex.needsUpdate = true
      return true
    }
    root.setShade = (v) => {
      mt.uniforms.shade.value = v
    }
    root.setDoor = (d) => {
      if (d) {
        mt.uniforms.door.value = [d.p[0], d.y, d.p[1], d.sill ? 1 : 0]
        mt.uniforms.dn.value = [Math.sin(d.a), Math.cos(d.a), d.w, d.h]
      } else mt.uniforms.dn.value = [0, 0, 0, 0]
    }
    return root
  }
  return { person, shadow, shadowMat }
}

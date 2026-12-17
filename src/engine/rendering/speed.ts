import * as T from 'three'

// Thin, tapered streaks in the camera periphery. No per-frame allocations.
export class SpeedLines {
  private geo = new T.BufferGeometry()
  private mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { clock: { value: 0 }, intensity: { value: 0 } },
    vertexShader: `
   uniform float clock; uniform float intensity;
   varying float opacity;
   void main(){
     float phase=fract(clock*(1.3+position.z*.85)+position.z*47.);
     vec2 dir=position.xy;
     vec2 norm=vec2(-dir.y,dir.x);
     float reach=.68+phase*.6+uv.x*(.05+.14*intensity);
     vec2 pos=dir*reach+norm*(uv.y-.5)*.003;
     opacity=sin(phase*3.14159)*uv.x*intensity*.64;
     gl_Position=vec4(pos,0.,1.);
   }`,
    fragmentShader: 'varying float opacity; void main(){gl_FragColor=vec4(.86,.95,1.,opacity);}',
  })
  mesh = new T.Mesh(this.geo, this.mat)
  constructor() {
    const points = [],
      uv = []
    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? 1 : -1,
        y = 1.86 * (((i * 17) % 37) / 37) - 0.93
      for (const [x, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        points.push(side, y, i / 36)
        uv.push(x, v)
      }
    }
    this.geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    this.geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 99
  }
  update(t: number, amount: number) {
    this.mesh.visible = amount > 0
    this.mat.uniforms.clock.value = t
    this.mat.uniforms.intensity.value = amount
  }
  dispose() {
    this.geo.dispose()
    this.mat.dispose()
  }
}

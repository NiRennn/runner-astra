import * as T from 'three'

// Express every vertex relative to the tangent at the runner. Gameplay remains
// in distance/lane coordinates, including when a single car spans a bend.
const code = `
uniform vec2 trackWave;
float bendAt(float z) {
  float a=clamp(-z,0.,110.)*.036;
  return trackWave.x*(cos(a)-1.)+trackWave.y*(sin(a)-a);
}
`
export class Bend {
  private wave = { value: new T.Vector2() }
  private materials = new WeakSet<T.Material>()
  private depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  constructor() {
    this.bind(this.depth)
  }
  update(distance: number, strength: number) {
    const t = (distance * 0.036 + 0.98) % (2 * Math.PI)
    this.wave.value.set(Math.sin(t), Math.cos(t)).multiplyScalar(5.8 * strength)
  }
  bind(m: T.Material) {
    if (this.materials.has(m)) return
    this.materials.add(m)
    m.onBeforeCompile = (shader) => {
      shader.uniforms.trackWave = this.wave
      shader.vertexShader =
        code +
        shader.vertexShader
          .replace(
            '#include <project_vertex>',
            T.ShaderChunk.project_vertex.replace(
              'mvPosition = modelViewMatrix * mvPosition;',
              'mvPosition = modelMatrix * mvPosition; mvPosition.x += bendAt(mvPosition.z); mvPosition = viewMatrix * mvPosition;',
            ),
          )
          .replace(
            '#include <worldpos_vertex>',
            T.ShaderChunk.worldpos_vertex.replace(
              'worldPosition = modelMatrix * worldPosition;',
              'worldPosition = modelMatrix * worldPosition; worldPosition.x += bendAt(worldPosition.z);',
            ),
          )
    }
    m.needsUpdate = true
  }
  attach(root: T.Object3D) {
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      this.bind(o.material)
      o.customDepthMaterial = this.depth
    })
  }
  dispose() {
    this.depth.dispose()
  }
}

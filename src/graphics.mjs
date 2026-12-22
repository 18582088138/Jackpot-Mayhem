import { Scene, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial, WebGLRenderer } from 'three';

// The compositor combines premultiplied in-scattering with the opaque paper stage.
// Both graphics APIs render the same light layer without round-tripping the stage texture.
const wgsl = `
struct Frame { time:f32, pulse:f32, px:f32, py:f32 };
@group(0) @binding(0) var<uniform> u:Frame;
struct V { @builtin(position) pos:vec4f, @location(0) uv:vec2f };
@vertex fn vs(@builtin(vertex_index) i:u32)->V {
 var a=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
 var o:V; o.pos=vec4f(a[i],0,1);o.uv=vec2f(a[i].x*.5+.5,.5-a[i].y*.5);return o;
}
@fragment fn fs(v:V)->@location(0) vec4f {
 let uv=v.uv;
 // Integrate extinction through a shallow fog layer. Slats in the canopy break the sun shaft.
 let beam=pow(max(0.,cos(uv.x*16.+uv.y*9.+sin(u.time*.17)*.48)),9.);
 let travel=1.25-uv.y*.72;let transmittance=exp(-travel*(.016+.074*beam));
 let radial=max(0.,1.-distance(uv,vec2f(u.px,u.py))*4.);
 let edge=1.-.16*pow(clamp(length((uv-.5)*1.42),0.,1.),2.2);
 let glow=u.pulse*radial*.22;
 let print=fract(sin(dot(floor(v.pos.xy*.67),vec2f(12.9898,78.233)))*43758.5453)-.5;
 let alpha=clamp(1.-edge*transmittance+glow+.006,0.,1.);
 let light=vec3f(1.,.88,.62)*(1.-transmittance)+vec3f(1.,.86,.51)*glow+vec3f(.065,.09,.08)*(1.-edge)+print*.006;
 return vec4f(clamp(light,vec3f(0.),vec3f(alpha)),alpha);
}`;
const vert = 'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}';
const frag = `uniform vec4 frame; varying vec2 tex;
void main(){vec2 uv=vec2(tex.x,1.-tex.y);
float beam=pow(max(0.,cos(uv.x*16.+uv.y*9.+sin(frame.x*.17)*.48)),9.);
float travel=1.25-uv.y*.72;float transmittance=exp(-travel*(.016+.074*beam));
float radial=max(0.,1.-distance(uv,frame.zw)*4.);
float edge=1.-.16*pow(clamp(length((uv-.5)*1.42),0.,1.),2.2);
float grain=fract(sin(dot(floor(gl_FragCoord.xy*.67),vec2(12.9898,78.233)))*43758.5453)-.5;
float glow=frame.y*radial*.22;float alpha=clamp(1.-edge*transmittance+glow+.006,0.,1.);
vec3 light=vec3(1.,.88,.62)*(1.-transmittance)+vec3(1.,.86,.51)*glow+vec3(.065,.09,.08)*(1.-edge)+grain*.006;
gl_FragColor=vec4(clamp(light,vec3(0.),vec3(alpha)),alpha);}`;
async function webgpu(canvas, source, onLost) {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) return;
  const device = await adapter.requestDevice(),
    ctx = canvas.getContext('webgpu');
  if (!ctx) {
    device.destroy();
    return;
  }
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'premultiplied' });
  const module = device.createShaderModule({ code: wgsl });
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module, entryPoint: 'vs' },
    fragment: { module, entryPoint: 'fs', targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
  });
  const buffer = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer } }],
  });
  let closed = false;
  device.lost.then(() => {
    if (!closed) onLost();
  });
  device.addEventListener('uncapturederror', () => {
    if (!closed) onLost();
  });
  return {
    name: 'WebGPU / WGSL',
    render(frame) {
      const width = Math.ceil(source.width * 0.62),
        height = Math.ceil(source.height * 0.62);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      device.queue.writeBuffer(buffer, 0, frame);
      const cmd = device.createCommandEncoder();
      const pass = cmd.beginRenderPass({
        colorAttachments: [
          {
            view: ctx.getCurrentTexture().createView(),
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: [0, 0, 0, 0],
          },
        ],
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
      pass.draw(3);
      pass.end();
      device.queue.submit([cmd.finish()]);
    },
    dispose() {
      closed = true;
      buffer.destroy();
      device.destroy();
    },
  };
}
function webgl(canvas, source, onLost) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  const scene = new Scene(),
    cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const values = new Float32Array(4);
  const material = new ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: { frame: { value: values } },
    depthWrite: false,
    depthTest: false,
  });
  const geo = new PlaneGeometry(2, 2);
  scene.add(new Mesh(geo, material));
  canvas.addEventListener('webglcontextlost', onLost, { once: true });
  return {
    name: 'Three.js / GLSL',
    render(frame) {
      const w = Math.ceil(source.width * 0.62),
        h = Math.ceil(source.height * 0.62);
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
      values.set(frame);
      renderer.render(scene, cam);
    },
    dispose() {
      geo.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
window.PrintRenderer = class {
  constructor(source) {
    this.source = source;
    this.canvas = document.getElementById('gpu');
    this.frame = new Float32Array(4);
    this.name = 'Canvas 2D';
    this.init();
  }
  async init() {
    let backend;
    const lost = () => this.stop();
    const choice = new URLSearchParams(location.search).get('renderer');
    if (choice === 'canvas') return;
    try {
      if (choice !== 'webgl' && navigator.gpu) backend = await webgpu(this.canvas, this.source, lost);
    } catch (e) {
      console.info('WGSL initialization:', e.message);
    }
    if (!backend) {
      const fresh = this.canvas.cloneNode(false);
      this.canvas.replaceWith(fresh);
      this.canvas = fresh;
      try {
        backend = webgl(fresh, this.source, lost);
      } catch (e) {
        console.info('GLSL initialization:', e.message);
      }
    }
    if (backend) {
      this.backend = backend;
      this.name = backend.name;
    }
  }
  stop() {
    this.canvas.style.visibility = 'hidden';
    this.source.style.visibility = 'visible';
    const prev = this.backend;
    this.backend = null;
    this.name = 'Canvas 2D';
    prev?.dispose();
  }
  draw(time, pulse, x, y) {
    if (!this.backend) return;
    this.frame.set([time, pulse, x, y]);
    try {
      this.backend.render(this.frame);
      if (this.canvas.style.visibility !== 'visible') {
        this.canvas.style.visibility = 'visible';
        this.source.style.visibility = 'visible';
      }
    } catch (e) {
      console.info('Display recovery:', e.message);
      this.stop();
    }
  }
};

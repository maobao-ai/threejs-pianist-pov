import * as T from "three";
import { buildNoel } from "./tree.js";
const score = await fetch("assets/scene.json").then((r) => r.json());
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const variant = new URLSearchParams(location.search).get("hand") || "C";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";
const PI = Math.PI,
  { cos, sin } = Math,
  vec = (...v) => new T.Vector3(...v);
let seed = 516;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const renderer = new T.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
const W = +(new URLSearchParams(location.search).get("w") || 1600);
renderer.setSize(W, (W * 9) / 16, false);
document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.79;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 16 / 9, 0.25, 410);
camera.up.set(0, 0, 1);
scene.background = new T.Color(0x100e18);
const pm = new T.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.048).texture;
scene.environmentIntensity = 0.35;
const surf = (color, roughness = 0.45, metalness = 0, etc = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...etc });
const luxe = (color, roughness, metalness, extra = {}) =>
  new T.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 0.56,
    clearcoatRoughness: 0.19,
    ...extra,
  });
const flat = (color, etc = {}) => new T.MeshBasicMaterial({ color, ...etc });
function place(o, p, parent = scene) {
  o.position.set(...p);
  parent.add(o);
  return o;
}
function mesh(geo, m, p, parent, shadow = true) {
  const o = place(new T.Mesh(geo, m), p, parent);
  o.castShadow = shadow;
  o.receiveShadow = true;
  return o;
}
const box = (p, d, m, r = 0.06, parent) =>
  mesh(
    r ? new RoundedBoxGeometry(...d, 2, r) : new T.BoxGeometry(...d),
    m,
    p,
    parent,
  );
const plane = (p, w, h, m, parent) =>
  mesh(new T.PlaneGeometry(w, h), m, p, parent, false);
const globe = new T.SphereGeometry(1, 20, 14);
function orb(p, r, m, parent) {
  let o = mesh(globe, m, p, parent, false);
  o.scale.setScalar(r);
  return o;
}
function ring(p, r, w, m, parent) {
  return mesh(new T.TorusGeometry(r, w, 8, 72), m, p, parent, false);
}
function line(pts, r, m, parent) {
  return mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((p) => vec(...p))),
      Math.max(18, pts.length * 2),
      r,
      6,
      false,
    ),
    m,
    [0, 0, 0],
    parent,
    false,
  );
}
function texture(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  let map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
const fade = texture(128, 128, (g) => {
  let r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "#fff");
  r.addColorStop(0.27, "#ffffff99");
  r.addColorStop(0.62, "#ffffff30");
  r.addColorStop(1, "#ffffff00");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});
function halo(p, r, opacity, parent, col = 0xffac34) {
  const o = place(
    new T.Sprite(
      new T.SpriteMaterial({
        map: fade,
        color: col,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity,
        toneMapped: false,
      }),
    ),
    p,
    parent,
  );
  o.scale.setScalar(r);
  return o;
}
const ivory = luxe(0xfff4dd, 0.26, 0.02),
  black = luxe(0x121321, 0.32, 0.13),
  ebony = luxe(0x0d0e1a, 0.23, 0.36),
  wood = surf(0x281918, 0.3, 0.21),
  felt = surf(0xab1733, 0.84),
  brass = luxe(0xe3a44b, 0.245, 0.91),
  champagne = luxe(0xffd88d, 0.19, 0.8),
  dark = surf(0x090913, 0.74),
  lamp = flat(0xffefbc, { toneMapped: false });
const keyRows = {},
  xs = Object.fromEntries(score.keys.map(([n, x]) => [n, x]));
for (let [n, x, b] of score.keys) {
  let k;
  if (b) {
    k = box([x, 10.36, 0.18], [1.295, 9.38, 2.18], black, 0.12);
  } else {
    const l = -1.083,
      r = 1.083,
      L = Math.max(l, (xs[n - 1] ?? x - 3) - x + 0.76),
      R = Math.min(r, (xs[n + 1] ?? x + 3) - x - 0.76);
    let shape = new T.Shape();
    shape.moveTo(l, 0.06);
    shape.lineTo(r, 0.06);
    shape.lineTo(r, 5.44);
    if (R != r) shape.lineTo(R, 5.44);
    shape.lineTo(R, 15.1);
    shape.lineTo(L, 15.1);
    shape.lineTo(L, 5.44);
    if (L != l) shape.lineTo(l, 5.44);
    shape.closePath();
    k = mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 2,
        bevelThickness: 0.056,
        bevelSize: 0.05,
        bevelSegments: 3,
      }),
      ivory,
      [x, 0, -2.056],
    );
  }
  keyRows[n] = [k, k.position.z];
}
box([0, 7, -3.74], [144, 19, 1.6], dark);
box([0, -1.82, -4.78], [143, 2.72, 2.51], ebony, 0.28);
box([0, -3.19, -4.11], [143, 0.09, 0.087], brass, 0.018);
box([0, 6, -28], [164, 12, 44], ebony);
box([0, 23, -2], [154, 15.58, 12.6], ebony, 0.23);
box([0, 15.21, 1.29], [146, 0.39, 0.73], felt);
box([0, 15.19, 1.96], [146, 0.21, 0.105], brass, 0.02);
box([0, 22.19, 4.21], [156, 13.6, 0.89], ebony, 0.24);
box([0, 15.435, 4.094], [153, 0.12, 0.082], champagne, 0.03);
const panel = place(new T.Group(), [0, 27.1, 4.65]);
panel.rotation.x = -T.MathUtils.degToRad(2);
box([0, 2.9, 24.35], [169, 5.35, 52], ebony, 0.36, panel);
const reflection = new Reflector(new T.PlaneGeometry(153, 39), {
  color: 0x202337,
  textureWidth: 1536,
  textureHeight: 864,
  multisample: 2,
  clipBias: 0.003,
});
place(reflection, [0, 0, 19.5], panel);
reflection.rotation.x = PI / 2;
// Soften the reflected image in texture space, before the lettering and lights are drawn.
const mirrorSize = reflection.getRenderTarget();
reflection.material.uniforms.mirrorStep = {
  value: new T.Vector2(1.38 / mirrorSize.width, 1.38 / mirrorSize.height),
};
reflection.material.fragmentShader = reflection.material.fragmentShader
  .replace(
    "uniform sampler2D tDiffuse;",
    "uniform sampler2D tDiffuse; uniform vec2 mirrorStep;",
  )
  .replace(
    "vec4 base = texture2DProj( tDiffuse, vUv );",
    `
    vec2 uvMirror=vUv.xy/vUv.w;
    vec2 du=vec2(mirrorStep.x,0.), dv=vec2(0.,mirrorStep.y);
    vec4 base=.25*texture2D(tDiffuse,uvMirror)
      +.125*(texture2D(tDiffuse,uvMirror+du)+texture2D(tDiffuse,uvMirror-du)
             +texture2D(tDiffuse,uvMirror+dv)+texture2D(tDiffuse,uvMirror-dv))
      +.0625*(texture2D(tDiffuse,uvMirror+du+dv)+texture2D(tDiffuse,uvMirror-du-dv)
             +texture2D(tDiffuse,uvMirror+du-dv)+texture2D(tDiffuse,uvMirror-du+dv));`,
  )
  .replace(
    "blendOverlay( base.rgb, color )",
    "vec3(.013,.012,.022)+.156*base.rgb/(1.+.58*base.rgb)",
  );
for (let z of [5.05, 20.8, 21.09])
  box([0, -0.14, z - 4.65], [152, 0.09, 0.072], brass, 0.02, panel);
const decal = texture(1536, 512, (g, w, h) => {
  g.fillStyle = "#f5cb81";
  g.textAlign = "center";
  g.font = "98px Georgia";
  g.fillText("N O C T U R N E", w / 2, 348);
  g.font = "italic 48px Georgia";
  g.fillText("Maison de musique", w / 2, 427);
  g.lineWidth = 6;
  g.strokeStyle = "#f7d492";
  g.translate(w / 2, 163);
  for (let j = 0; j < 5; j++) {
    g.rotate((PI * 2) / 5);
    g.beginPath();
    g.moveTo(0, 19);
    g.bezierCurveTo(-80, -52, 0, -116, 0, -116);
    g.bezierCurveTo(0, -116, 80, -52, 0, 19);
    g.stroke();
  }
  for (let d of [-1, 1]) {
    g.beginPath();
    g.moveTo(d * 125, 0);
    g.lineTo(d * 390, 0);
    g.stroke();
  }
});
plane(
  [0, -0.41, 8.05],
  21,
  7,
  flat(0xffffff, { map: decal, transparent: true, depthWrite: false }),
  panel,
).rotation.x = PI / 2;
for (let x of [-11.1, 11.1])
  box([x, -22, -18], [18, 36, 14], surf(0x1e2033, 0.94), 6);
box([0, 0, -54], [330, 250, 1], dark);
const key = place(new T.DirectionalLight(0xffdcad, 2.42), [-25, -18, 57]);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
Object.assign(key.shadow.camera, {
  top: 55,
  bottom: -55,
  left: -60,
  right: 60,
  near: 0.5,
  far: 165,
});
key.shadow.bias = -0.00011;
key.shadow.normalBias = 0.019;
scene.add(new T.HemisphereLight(0xffe8d8, 0x8d8ba1, 0.32));
place(new T.DirectionalLight(0xaccbff, 0.72), [48, 0, 36]);
place(new T.DirectionalLight(0xffbc76, 0.65), [4, 26, 22]);
place(new T.PointLight(0xffac47, 96, 27, 2), [-26, 17, 18]);
seed = 1797699429;
const tree =
  score.tree &&
  buildNoel({
    place,
    mesh,
    ring,
    orb,
    line,
    luxe,
    halo,
    champagne,
    brass,
    lamp,
  });
for (let k = 0; k < 2; k++) {
  let path = [];
  for (let i = 0; i <= 164; i++) {
    let x = i * 0.8 - 66,
      z = 22.9 + 2.7 * k + 2.03 * sin(x * 0.177 + k * 1.24);
    let p = [x, 25.2 - k * 0.18, z];
    path.push(p);
    if (i % 5 === 1) {
      orb(p, 0.18 + rand() * 0.08, lamp);
      halo(p, 2.6 + rand(), 0.58);
    }
  }
  line(path, 0.041, brass);
}
const fabrics = [0xf7e6ce, 0xe8c89d].map((c) => surf(c, 0.87));
for (const m of fabrics)
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 cloth;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncloth=position;",
      );
    shader.fragmentShader =
      "varying vec3 cloth;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 float weave = sin(cloth.x*32.+cloth.z*21.+sin(cloth.y*31.)*1.2)*cos(cloth.y*33.);
 diffuseColor.rgb *= .95+.14*weave;`,
      );
  };
const bin = (name) => fetch("assets/" + name).then((r) => r.arrayBuffer());
async function articulated() {
  const [model, weights, ...poses] = await Promise.all([
    new GLTFLoader().loadAsync("assets/Pianist_Soft.glb"),
    bin("weights.bin"),
    bin("pose0.bin"),
    bin("pose1.bin"),
  ]);
  const { geometry: g, material: m } = model.scene.children[0],
    size = g.attributes.position.count * 4;
  g.setAttribute(
    "skinIndex",
    new T.BufferAttribute(new Uint8Array(weights, 0, size), 4),
  );
  g.setAttribute(
    "skinWeight",
    new T.BufferAttribute(new Float32Array(weights, size, size), 4),
  );
  if (variant === "C") {
    const blush = new Float32Array(size / 4);
    const joints = [
      [-205, 387],
      [-263, 524],
      [-100, 535],
      [-126, 783],
      [12, 550],
      [3, 802],
      [123, 526],
      [122, 758],
      [215, 483],
      [238, 669],
    ];
    for (let i = 0; i < blush.length; i++) {
      const x = g.attributes.position.getX(i) * 1000,
        y = g.attributes.position.getY(i) * 1000;
      for (const [a, b] of joints)
        blush[i] += Math.exp(-(((x - a) / 55) ** 2 + ((y - b) / 49) ** 2));
    }
    g.setAttribute("warmth", new T.BufferAttribute(blush, 1));
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        "attribute float warmth; varying float vWarmth;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvWarmth=warmth;",
        );
      s.fragmentShader =
        "varying float vWarmth;\n" +
        s.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
    #include <color_fragment>
    diffuseColor.rgb*=vec3(.99,.978,.98)+vWarmth*vec3(.008,-.102,-.084);`,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.065-.04*vWarmth,.32,.86);`,
          )
          .replace(
            "#include <opaque_fragment>",
            `
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    outgoingLight+=diffuseColor.rgb*vec3(.15,.055,.036)*(.27+rim);
    #include <opaque_fragment>`,
          );
    };
  }
  const audit = new URLSearchParams(location.search).has("audit");
  if (audit) {
    window.checkHands = [];
    window.checkTree = tree;
  }
  return poses.map((buf, h) => {
    const bones = Array.from({ length: 17 }, () => new T.Bone()),
      pose = new Float32Array(buf);
    const o = new T.SkinnedMesh(g, m);
    o.bindMode = T.DetachedBindMode;
    o.bind(new T.Skeleton(bones), new T.Matrix4());
    o.frustumCulled = false;
    o.scale.x = h ? 1 : -1;
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
    if (audit) window.checkHands.push(o);
    return (f, offset) => {
      o.position.copy(offset);
      bones.forEach((b, j) => {
        const k = (f * 17 + j) * 12;
        b.matrixWorld.set(...pose.subarray(k, k + 12), 0, 0, 0, 1);
      });
    };
  });
}
const rigs = await articulated();
const motionBins = (name) =>
  Promise.all(
    [0, 1].map(async (h) => new Float32Array(await bin(`${name}${h}.bin`))),
  );
const [wrists, pads] = await Promise.all(["wrist", "pad"].map(motionBins));
// Evaluate soft occlusion on the actual moving key surfaces, including the front bevel.
const fingerPads = Array.from({ length: 10 }, () => new T.Vector4());
for (const m of [ivory, black])
  m.onBeforeCompile = (shader) => {
    shader.uniforms.fingerPads = { value: fingerPads };
    shader.vertexShader =
      "varying vec3 keyPoint;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
   #include <project_vertex>
   keyPoint=(modelMatrix*vec4(transformed,1.)).xyz;`,
      );
    shader.fragmentShader =
      "uniform vec4 fingerPads[10]; varying vec3 keyPoint;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
   float occlusion=0.;
   for(int i=0;i<10;i++){
     vec4 pad=fingerPads[i];
     float dz=pad.z-keyPoint.z;
     float height=max(0.,dz);
     vec2 d=(keyPoint.xy-pad.xy-vec2(.15,.19)*height)*vec2(1.,.84);
     float radius=pad.w+.37*height;
     float weight=exp(-dot(d,d)/(radius*radius)) * smoothstep(-1.55,-.05,dz);
     occlusion+=weight/(1.+.7*height+.19*height*height);
   }
   outgoingLight*=exp(-vec3(.78,.84,.89)*occlusion);
   #include <opaque_fragment>`,
      );
  };
// A tapered knitted sleeve follows the centre and yaw of the wrist.
const arms = wrists.map((w, h) => {
  const group = place(new T.Group(), [0, 0, 0]);
  function tube(front, back, len, y, material) {
    const geom = new T.CylinderGeometry(front, back, len, 48);
    geom.scale(1, 1, 0.81);
    return mesh(geom, material, [0, y, 0], group);
  }
  tube(3.42, 5.8, 35, -19, fabrics[0]);
  tube(3.09, 3.54, 3.6, -0.98, fabrics[0]);
  for (let i = 0; i < 23; i++)
    tube(
      3.125 + 0.019 * i,
      3.14 + 0.019 * i,
      0.082,
      0.75 - i * 0.148,
      i === 2 || i === 4 ? fabrics[1] : fabrics[0],
    );
  return (f) => {
    group.position.fromArray(w, 3 * f);
    group.rotation.z = T.MathUtils.clamp(
      ((h ? 16 : -16) - group.position.x) * 0.013,
      -0.38,
      0.38,
    );
    group.rotation.x = 0.045;
  };
});
const src = renderer.domElement;
const frames = score.motion.length;
window.draw = (f) => {
  const t = f / score.fps,
    x = score.focus[f];
  camera.position.set(
    x + 0.18 * sin(2 * t),
    -28 + 0.2 * sin(t),
    56 + 0.17 * cos(t),
  );
  camera.lookAt(x, 9, 6.1);
  camera.setFocalLength(Math.min(25, 995 / (score.span + 12)));
  for (const [o, z] of Object.values(keyRows)) o.position.z = z;
  for (const [k, depth] of score.motion[f]) keyRows[k][0].position.z -= depth;
  rigs.forEach((apply, h) => {
    apply(f, vec(0, 0, 0));
    arms[h](f);
    for (let j = 0; j < 5; j++) {
      const i = (f * 5 + j) * 3;
      fingerPads[5 * h + j].set(
        ...pads[h].subarray(i, i + 3),
        j === 0 ? 0.81 : j === 4 ? 0.56 : 0.65,
      );
    }
  });
  if (tree && score.stop > 0) {
    const u = Math.min(1, f / score.stop);
    tree.rotation.z =
      ((2 * PI * 0.65 * score.stop) / score.fps) * (1 - (1 - u) ** 2);
  }
  renderer.render(scene, camera);
  return src;
};
window.draw(0);
if (!new URLSearchParams(location.search).has("film")) {
  let elapsed = 0,
    started = 0,
    request = 0,
    last = 0;
  function tick(now) {
    const f = Math.min(
      frames - 1,
      Math.floor((Math.max(0, now - started) * score.fps) / 1000),
    );
    if (f !== last) window.draw(f);
    last = f;
    request = f === frames - 1 ? 0 : requestAnimationFrame(tick);
    if (!request) elapsed = 0;
  }
  function toggle() {
    if (request) {
      cancelAnimationFrame(request);
      request = 0;
      elapsed = performance.now() - started;
    } else {
      started = performance.now() - elapsed;
      request = requestAnimationFrame(tick);
    }
  }
  src.onclick = toggle;
  window.onkeydown = (e) => {
    if (e.code === "Space" && !e.repeat) {
      e.preventDefault();
      toggle();
    }
  };
  toggle();
}
window.ready = true;

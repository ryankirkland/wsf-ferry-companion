import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";

const vertex =
  common +
  `
layout(location=0) in vec3 center;
layout(location=1) in vec3 size;
layout(location=2) in vec3 paint;
layout(location=3) in vec3 shape;
uniform float heave;
out vec3 pigment;
out vec3 localPoint;
flat out float windowPane;
out vec3 world;
const int order[6]=int[6](0,1,2,2,1,3);
void main(){
 int face=gl_VertexID/6;
 int i=order[gl_VertexID%6];
 float signFace=face%2==0?1.:-1.;
 vec3 corner=vec3(float(i%2)*2.-1.,float(i/2)*2.-1.,signFace);
 vec3 norm=vec3(0.,0.,signFace);
 if(face>=4){corner=corner.zxy;norm=norm.zxy;}
 else if(face>=2){corner=corner.yzx;norm=norm.yzx;}
 vec3 p=corner*.5*size;
 p.x*=1.-shape.y*max(0.,corner.z);
 p.xz*=1.-shape.z*max(0.,corner.y);
 float c=cos(shape.x),s=sin(shape.x);
 mat2 local=mat2(c,s,-s,c);
 p.xz=local*p.xz;
 p+=center;
 localPoint=p;
 windowPane=length(paint-vec3(38,61,71)/255.)<.001?1.:0.;
 mat2 basis=mat2(-boat.w,boat.z,boat.z,boat.w);
 world=vec3(boat.x,p.y+heave,boat.y);
 world.xz+=basis*p.xz;
 norm.xz=basis*local*norm.xz;
 float light=.72+.16*norm.y+.21*dot(norm,sun);
 if(p.y>2.9&&p.y<8.2)light*=.55+.45*smoothstep(29.,40.,abs(p.z));
 if(p.y>9.1&&p.y<11.8)light*=.88;
 pigment=paint*light*(.72+.28*smoothstep(0.,5.,p.y));
 gl_Position=project(world);
}`;
const fragment =
  common +
  `
in vec3 pigment;
in vec3 localPoint;
flat in float windowPane;
in vec3 world;
out vec4 color;
void main(){
 if(world.y<-.08)discard;
 vec3 c=pigment;
 float z=abs(localPoint.z),x=abs(localPoint.x),y=localPoint.y;
 if(y<3.){
   c*=.81+.19*smoothstep(36.,42.,z);
   c*=.9+.16*n(vec2(localPoint.x+localPoint.z,y)*vec2(5.,.57));
 }else if(windowPane>.5){
   float glint=n(floor(localPoint.xz*.54));
   c+=vec3(.11,.145,.18)*glint*(.56+.44*fract(y));
 }else if(y>9.&&y<10.2){
   c*=.9+.13*smoothstep(9.1,10.2,y);
 }else if(y>12.3&&y<12.51){
   c*=.65+.35*smoothstep(6.,9.,x);
 }
 color=vec4(fog(c,length(world-eye)),1.);
}`;

export function boxes() {
  const data: number[] = [];
  function add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    hex: number,
    angle = 0,
    taper = 0,
    roof = 0,
  ) {
    data.push(
      x,
      y,
      z,
      w,
      h,
      d,
      (hex >> 16) / 255,
      ((hex >> 8) & 255) / 255,
      (hex & 255) / 255,
      angle,
      taper,
      roof,
    );
  }
  return { add, data };
}
export function upload(
  gl: WebGL2RenderingContext,
  device: Gpu,
  data: number[],
) {
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  for (let i = 0; i < 4; i++) {
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  device.cleanup.push(() => {
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(buffer);
  });
  return () => {
    gl.bindVertexArray(vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, data.length / 12);
    gl.bindVertexArray(null);
  };
}

// MV Kitsap, Issaquah 130. Local +Z is the active bow.
export function ferry(gl: WebGL2RenderingContext, device: Gpu) {
  const { add, data } = boxes();
  const green = 0x095346,
    white = 0xecece5,
    rail = 0xd5dfdd,
    glass = 0x263d47,
    dark = 0x18242a;
  add(0, 0.7, 0, 23.6, 3.4, 70, dark);
  add(0, 1.95, 0, 24, 1.45, 70, green);
  add(0, 2.76, 0, 23.8, 0.18, 70, 0x666d69);
  add(0, 5.3, 0, 5, 5, 58, glass);
  // Painted lane lines, safety gates, rubbing strips and recessed side galleries.
  for (let j = -3; j <= 3; j++)
    add(j * 2.68, 2.86, 0, 0.098, 0.025, 93, 0xd8c49b);
  for (const end of [-1, 1]) {
    for (let j = -4; j <= 4; j++)
      add(j * 1.69, 3.51, end * 48.9, 0.11, 1.33, 0.11, 0xe9ab42);
    for (let j = 0; j < 3; j++)
      add(0, 3.21 + j * 0.39, end * 48.9, 14, 0.057, 0.08, 0xedbe51);
    add(end * 11.93, 1, 0, 0.22, 0.35, 69, dark);
    add(end * 11.6, 3.29, 0, 0.3, 1.12, 69, green);
    add(end * 11.6, 4.03, 0, 0.12, 0.12, 69, white);
    for (let j = -6; j <= 6; j++)
      add(end * 11.64, 3.67, j * 5.64, 0.12, 0.79, 0.13, white);
    for (let j = -3; j <= 3; j++)
      add(end * 10.81, 6.5, j * 8, 1.45, 1.36, 7.54, 0xadafa9);
    for (let j = -3; j <= 3; j++)
      add(end * 10.75, 12.56, j * 8, 0.12, 0.66, 0.13, rail);
    add(end * 10.75, 12.9, 0, 0.082, 0.08, 49, rail);
    for (const wheel of [-26, 26])
      for (let j = -2; j <= 2; j++)
        add(end * 5.21, 16.96, wheel + j * 1.39, 0.21, 1.72, 0.11, white);
  }
  add(0, 8.22, 0, 24, 0.95, 78, white);
  add(0, 8.91, 0, 23.8, 0.47, 78, green);
  add(0, 10.3, 0, 21, 2.9, 62, white);
  add(0, 11.98, 0, 23.7, 0.46, 68, white);
  add(0, 12.25, 0, 23.8, 0.22, 68, green);
  add(0, 12.38, 0, 21, 0.12, 65, 0x818b87);
  add(0, 13.51, 0, 15, 2.6, 42, white);
  for (const a of [-1, 1]) {
    const angle = a > 0 ? 0 : Math.PI;
    add(0, 0.74, a * 42.5, 23.6, 3.35, 15, dark, angle, 0.39);
    add(0, 2, a * 42.5, 24, 1.44, 15, green, angle, 0.39);
    add(0, 2.76, a * 42.5, 23.8, 0.16, 15, 0x686b67, angle, 0.39);
    for (let j = -3; j <= 3; j++)
      add(j * 2, 0.95, a * 50, 0.92, 3.25, 0.28, dark);
    add(a * 11, 5.4, 0, 1.8, 5.1, 25, white);
    add(a * 11.95, 5.34, 0, 0.14, 4.9, 18, green);
    for (let j = -4; j <= 4; j++) {
      add(a * 11.25, 5.35, j * 8, 0.65, 5.3, 0.59, white);
      add(a * 11.72, 7.45, j * 8, 0.3, 0.67, 6, white);
    }
    for (let j = -14; j <= 14; j++)
      add(a * 10.55, 10.5, j * 2.08, 0.12, 1.52, 1.79, glass);
    for (let j = -9; j <= 9; j++)
      add(a * 7.53, 13.65, j * 2.08, 0.1, 1.27, 1.77, glass);
    for (let j = -5; j <= 5; j++)
      add(j * 1.85, 10.5, a * 31.03, 1.55, 1.61, 0.1, glass);
    for (let j = -6; j <= 6; j++)
      add(j * 1.8, 9.6, a * 38.87, 0.073, 1.12, 0.073, rail);
    for (let j = -21; j <= 21; j++)
      add(a * 11.75, 9.6, j * 1.8, 0.065, 1.12, 0.065, rail);
    for (let j = 0; j < 5; j++) {
      const y = 9.14 + j * 0.25;
      add(0, y, a * 38.87, 23.55, 0.055, 0.069, j === 4 ? green : rail);
      add(a * 11.75, y, 0, 0.069, 0.055, 77.8, j === 4 ? green : rail);
    }
    add(0, 13.55, a * 26, 9, 3, 10, white);
    add(0, 15.16, a * 26, 12, 0.43, 9, green);
    add(0, 16.54, a * 26, 10, 2.5, 7, white);
    add(0, 16.85, a * 26, 10.35, 1.53, 7.38, glass);
    for (let j = -3; j <= 3; j++)
      add(j * 1.66, 16.85, a * 29.71, 0.11, 1.61, 0.13, white);
    add(0, 17.98, a * 26, 11.7, 0.43, 8.4, white);
    add(0, 18.29, a * 26, 11.9, 0.2, 8.6, green);
    // Pilothouse instruments, antennas, ventilators and running lights.
    for (const side of [-1, 1]) {
      add(side * 4.4, 19.6, a * 24, 0.075, 2.8, 0.075, dark);
      add(side * 3.6, 18.72, a * 27, 0.39, 0.73, 0.39, white);
      add(
        side * 5.8,
        15.6,
        a * 26,
        0.16,
        0.33,
        0.73,
        side < 0 ? 0xcb4738 : 0x168f51,
      );
      for (let j = 0; j < 3; j++)
        add(side * 3.5, 14.94, a * (8 + j * 3), 1.7, 0.55, 1.9, rail);
      add(side * 4.75, 13.66, a * 26, 0.7, 1.47, 1.12, glass);
      add(side * 11.7, 8.16, a * 32, 0.3, 0.45, 4.2, 0x313a3c);
      for (let j = 0; j < 12; j++) {
        const phase = (j * Math.PI) / 6;
        add(
          side * 11.85,
          9.75 + 0.37 * Math.cos(phase),
          a * 28 + 0.37 * Math.sin(phase),
          0.16,
          0.22,
          0.22,
          j % 3 ? 0xd7562b : white,
        );
      }
    }
    add(0, 21, a * 24, 0.23, 6, 0.23, rail);
    add(0, 20.4, a * 24, 4, 0.19, 0.21, rail);
    add(0, 21.2, a * 24, 2.38, 0.4, 0.38, white);
    add(a * 4.6, 16.85, 0, 3.45, 4.35, 6, green);
    add(a * 4.6, 19.2, 0, 3.53, 0.69, 6.1, dark);
    for (let j = -2; j <= 2; j++)
      add(a * 6.36, 17.14, j * 0.95, 0.13, 2, 0.52, dark);
    for (let j = -2; j <= 2; j++)
      add(a * 9.45, 12.97, j * 3.5, 1.41, 1.05, 2.93, 0xebebe5);
    for (let j = -2; j <= 2; j++)
      add(a * 11.97, 6.64, j * 3.1, 0.16, 0.59, 2.28, glass);
    for (const end of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const x = a * (3.7 + j * 2.06);
        add(
          x,
          3.56,
          end * 30,
          1.81,
          1.31,
          4.7,
          [white, glass, 0x924538, rail][j]!,
        );
        add(x, 4.25, end * 30, 1.65, 0.72, 3, glass, 0, 0, 0.16);
      }
  }
  const draw = upload(gl, device, data),
    use = device.program(vertex, fragment);
  return (apply: Apply, heave: number) => {
    const u = apply(use);
    gl.uniform1f(u.heave ?? null, heave);
    draw();
  };
}

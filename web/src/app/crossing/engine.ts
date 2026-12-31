import { boardingPose, bremertonLanding, colmanLandings } from "./walkOn";
import { olympicRidges } from "./olympicRidges";
import type { Model } from "./passengerRoutes";
import { kitsapModel } from "@/lib/data/ferry-models";
import { profileFor } from "./passengerProfile";
import type { Mode } from "@/lib/time/sound-time";
import { jointFloats, solveGait } from "./gait";
import { apronFloats, apronPose, bowStep, patrolFloats } from "./patrol";
import { clouds } from "./clouds";
import { ripples } from "./ripples";
import type { geography } from "./geography";
import { spray } from "./spray";
import { lens } from "./lens";
import { brakingWash } from "./brakingWash";
import { breaker } from "./breaker";
import { shadows } from "./sunlight";
import type { Rotation } from "./orbit";
import { city } from "./city";
import { camera, nearPlane } from "./camera";
import { wake } from "./wake";
import { ferry } from "./hull";
import { forest, type Apply } from "./forest";
import { course, type Motion } from "./course";
import { gpu, random } from "./gpu";
import { plane, ocean } from "./ocean";

export function engine(
  canvas: HTMLCanvasElement,
  data: Awaited<ReturnType<typeof geography>>,
  gl: WebGL2RenderingContext,
  watchStart = 0,
) {
  const bremerton = data.line.terminal === 4;
  const device = gpu(
    gl,
    data.line.terminal === 3,
    (bremerton ? "\n#define BREMERTON_RIDGES" : "") +
      (data.ports?.defines ??
        (data.passenger
          ? "\n#define PASSENGER" +
            (data.line.fast === "kingston" ? "\n#define NORTH_SOUND" : "") +
            (data.western?.defines ?? "")
          : "")),
  );
  try {
    return createScene(canvas, gl, device, data, watchStart);
  } catch (error) {
    device.dispose();
    throw error;
  }
}
function createScene(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  device: ReturnType<typeof gpu>,
  data: Awaited<ReturnType<typeof geography>>,
  watchStart: number,
) {
  const track = course(
    data.points,
    data.line.seconds,
    data.line.westbound,
    data.ports || data.passenger ? data.land : undefined,
    data.line.fast === "kingston",
    data.line.fast === "southworth",
  );
  const joints = new Float32Array(jointFloats);
  let previousTime = 0;
  let inboard: number | undefined;
  const patrol = new Float32Array(apronFloats);
  const patrolUniforms = patrol.subarray(0, patrolFloats);
  const rand = random(23);
  device.texture(
    0,
    256,
    256,
    Uint8Array.from({ length: 65536 }, () => rand() * 256),
  );
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const sky = clouds(gl, device);
  let lastLight: Mode | undefined;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  device.texture(
    9,
    data.ports ? 1024 : 4096,
    data.ports ? 2048 : 4096,
    data.streets,
  );
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  if (data.western) device.texture(14, 1024, 1024, data.western.streets);
  device.coast(data.land);
  const overflow = data.blocks.find(
    ([x, z, , , , pier]) => pier && x === 21606 && z === -4239,
  );
  const selectShip = ferry(
      gl,
      device,
      overflow?.[6],
      data.passenger,
      data.line.fast,
    ),
    foam = wake(gl, device, track);
  const plantings: number[] = [];
  const towns = city(
    gl,
    device,
    data.blocks,
    data.sections,
    plantings,
    data.harborScene,
    data.ports?.build,
    data.western?.build,
    !!data.passenger,
    data.line.terminal === 4,
  );
  const terrain = forest(
    gl,
    device,
    data.blocks,
    plantings,
    data.land,
    !!data.ports,
    data.line.fast === "kingston",
    data.western?.blocks,
  );
  const mirror = device.texture(2, 800, 450, null);
  // Four reductions cover a 16-pixel footprint in the reflection pass.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const target = gl.createFramebuffer();
  const depth = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    mirror,
    0,
  );
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, 800, 450);
  gl.framebufferRenderbuffer(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.RENDERBUFFER,
    depth,
  );
  device.cleanup.push(() => {
    gl.deleteFramebuffer(target);
    gl.deleteRenderbuffer(depth);
  });

  const waves = ripples(gl, device);
  const shadowPass = shadows(gl, device);
  const droplets = spray(gl, device);
  const braking = brakingWash(gl, device);
  const bowWave = breaker(gl, device, !!data.passenger);
  const expose = lens(gl, device);
  const water = device.program(plane, ocean);
  if (data.line.terminal === 4) {
    device.texture(
      15,
      1536,
      5,
      Uint8Array.from(atob(olympicRidges), (c) => c.charCodeAt(0)),
    );
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  let pierOffset = watchStart - 12;
  const boarding = new Float32Array(4);
  let lastSailing = -1;
  function draw(
    seconds: number,
    time: number,
    scale: number,
    view: number,
    rotation: Rotation,
    density: number,
    seeking = false,
    light: Mode = "day",
    motion?: Motion,
    model: Model = kitsapModel,
  ) {
    // Keep footsteps at real cadence during accelerated playback.
    // Rebase only on an explicit seek or simulated route restart.
    if (!motion && (seeking || seconds < lastSailing))
      pierOffset = seconds - time;
    lastSailing = seconds;
    if (light !== lastLight) {
      device.setLight(light);
      sky();
      lastLight = light;
    }
    const ship = selectShip(model);
    const profile = profileFor(model);
    track.orient(
      motion,
      profile.longitudinal,
      "design" in model ? model.beamM : undefined,
      data.line.fast && "design" in model
        ? { port: data.line.fast, design: model.design }
        : undefined,
    );
    const w = Math.round(canvas.clientWidth * scale),
      h = Math.round(canvas.clientHeight * scale);
    // Change the internal viewport under load. Resizing the display
    // buffer can stall presentation and renegotiate a capture stream.
    const outputWidth = Math.round(canvas.clientWidth * density);
    const outputHeight = Math.round(canvas.clientHeight * density);
    if (canvas.width !== outputWidth) canvas.width = outputWidth;
    if (canvas.height !== outputHeight) canvas.height = outputHeight;
    const {
      x,
      z,
      headingX: dx,
      headingZ: dz,
      speed,
      propulsion,
      s: distance,
    } = track.at(seconds);
    const {
      x: ex,
      z: ez,
      height,
      pitch,
      yaw,
      fov,
      heave,
    } = camera(
      track,
      data.land,
      seconds,
      time,
      view,
      rotation,
      w / h,
      profile,
      data.line.region,
      data.line.fast === "kingston",
    );
    if (!data.ports && !data.passenger) {
      const west = x < 13000;
      const berth = west
        ? bremertonLanding
        : colmanLandings[data.line.terminal === 3 ? 2 : 0];
      boardingPose(
        boarding,
        berth,
        x,
        z,
        dx,
        dz,
        profile.longitudinal,
        profile.transverse,
        speed,
        Math.min(distance, track.length - distance),
        heave,
      );
    }
    const clip = nearPlane(view, rotation.yaw, pitch, fov, w / h);
    const ax = Math.cos(yaw),
      az = Math.sin(yaw),
      c = Math.cos(pitch),
      s = Math.sin(pitch);
    const reduced = scale < 0.75 || w * h < 210000;
    const frustum = {
      x: ex,
      z: ez,
      height,
      forwardX: ax * c,
      forwardZ: az * c,
      tilt: s,
      lensX: (fov * w) / h,
      lensY: fov,
    };
    if (time !== previousTime) waves(time);
    // Deep links start at different points in the patrol. Keep its
    // cadence independent of playback speed after the scene loads.
    inboard = bowStep(
      speed,
      seeking ? undefined : inboard,
      time - previousTime,
    );
    previousTime = time;
    apronPose(time + watchStart, inboard, patrol);
    solveGait(patrol, joints);
    for (const sign of [0, -1, 1]) {
      if (!sign) shadowPass();
      else {
        gl.bindFramebuffer(gl.FRAMEBUFFER, sign < 0 ? target : null);
        gl.viewport(0, 0, sign < 0 ? 800 : w, sign < 0 ? 450 : h);
        gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      }
      const apply: Apply = (activate) => {
        const u = activate();
        gl.uniform3f(u.eye ?? null, ex, sign * height, ez);
        gl.uniform3f(u.forward ?? null, ax * c, s * sign, az * c);
        gl.uniform3f(u.right ?? null, -az, 0, ax);
        gl.uniform3f(u.up ?? null, -ax * s, c * sign, -az * s);
        gl.uniform1f(u.qualityStep ?? null, reduced ? 4 : 1);
        gl.uniform1f(u.clipNear ?? null, clip);
        gl.uniform2f(u.lens ?? null, (fov * w) / h, fov);
        if (u.hullScale)
          gl.uniform2f(u.hullScale, profile.transverse, profile.longitudinal);
        gl.uniform4f(u.boat ?? null, x, z, dx, dz);
        // Subtract in double precision before uploading the close deck.
        if (u.hullOffset) gl.uniform2f(u.hullOffset, x - ex, z - ez);
        gl.uniform1f(u.time ?? null, time);
        if (u["joints[0]"]) gl.uniform4fv(u["joints[0]"], joints);
        if (u["patrol[0]"]) gl.uniform4fv(u["patrol[0]"], patrolUniforms);
        gl.uniform1f(u.speed ?? null, speed);
        if (u.pierTime) gl.uniform1f(u.pierTime, time + pierOffset);
        if (u.liveQueue)
          gl.uniform1i(u.liveQueue, motion === undefined ? 0 : 1);
        if (u.boarding) gl.uniform4fv(u.boarding, boarding);
        if (u.quayHeave) gl.uniform1f(u.quayHeave, heave);
        gl.uniform1i(u.streets ?? null, 9);
        if (u.westernRoads) gl.uniform1i(u.westernRoads, 14);
        gl.uniform1i(u.coast ?? null, 1);
        gl.uniform1i(u.mirror ?? null, 2);
        gl.uniform1i(u.lightCamera ?? null, sign === 0 ? 1 : 0);
        gl.uniform1i(u.skyTexture ?? null, 11);
        gl.uniform1i(u.sunDepth ?? null, 3);
        return u;
      };
      if (!sign) {
        terrain.shadow(apply, x, z, reduced);
        towns(apply, frustum, { x, z });
        ship.draw(apply, heave, true, data.ports ? undefined : x);
        continue;
      }
      terrain.draw(apply, frustum, reduced);
      towns(apply, frustum);
      ship.draw(apply, heave, false, data.ports ? undefined : x);
      if (sign < 0) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, mirror);
        gl.generateMipmap(gl.TEXTURE_2D);
      } else {
        const waterUniforms = apply(water);
        if (waterUniforms.ridges) gl.uniform1i(waterUniforms.ridges, 15);
        gl.uniform1i(waterUniforms.ripples!, 10);

        gl.uniform1i(waterUniforms.roofDepth!, 8);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        foam(apply, seconds, profile.longitudinal);
        if (!data.passenger && speed > 0.025 && speed < 4.2) braking(apply);
        if (propulsion === 1 && speed > 0.7) bowWave(apply, speed, distance);
        const hullSpray = speed * propulsion > 1 && scale >= 0.75;
        const parkSpray = x < 1100;
        if (hullSpray || parkSpray)
          droplets(apply, h / (2 * fov), hullSpray, parkSpray);
        ship.screen(apply, heave);
        const grade = scale / density >= 0.75 && w * h >= 210000;
        if (grade || w !== outputWidth || h !== outputHeight)
          expose(w, h, grade);
      }
    }
  }
  return { draw, dispose: device.dispose };
}

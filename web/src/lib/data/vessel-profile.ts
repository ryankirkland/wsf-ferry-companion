// The roster's drawing slug distinguishes Issaquah and Issaquah 130 even
// when their public class names match. Never fetch the legacy PNG itself.
const sizes = new Map<string, [number, number]>([
  ["evergreen-state", [550, 131]],
  ["issaquah", [550, 120]],
  ["issaquah-130", [550, 120]],
  ["jumbo", [550, 94]],
  ["jumbo-mark-ii", [550, 109]],
  ["kwa-di-tabil", [550, 155]],
  ["olympic", [548, 130]],
  ["super", [550, 101]],
]);

export function vesselProfile(drawing: string | null) {
  const slug = drawing && /^\/assets\/vessels\/([a-z0-9-]+)\.png$/.exec(drawing)?.[1];
  if (!slug) return null;
  const size = sizes.get(slug);
  if (!size) return null;
  return { src: `/fleet-art/${slug}.svg`, width: size[0], height: size[1] };
}

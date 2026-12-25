// The shaders of the web's ribbon.ts. The mesh is made here from the vertex number, so there is no buffer to fill.
#include <metal_stdlib>
using namespace metal;

struct Silk {
  float4 tone; // rgb of one app's colour; w is 1 when it is worn
  float clock, aspect, shown, dark, rush, head;
};

struct Thread {
  float4 position [[position]];
  float2 at; // x: along the ribbon 0..1, y: across it -1..1
  float turn;
};

constant uint LONG = 150;
constant uint WIDE = 24;

static float2 path(float u, float w, float t) {
  float2 p0 = float2(-1.3 * w, -0.62), p1 = float2(-0.45 * w, -1.5), p2 = float2(0.2 * w, 1.35), p3 = float2(1.35 * w, 0.5);
  float k = 1.0 - u;
  float2 p = k * k * k * p0 + 3.0 * k * k * u * p1 + 3.0 * k * u * u * p2 + u * u * u * p3;
  return p + float2(0.0, 0.05 * sin(u * 5.0 + t * 0.32));
}

vertex Thread aapmRibbonVertex(uint id [[vertex_id]], constant Silk &silk [[buffer(0)]]) {
  // Two triangles per square of the mesh.
  const uint2 corners[6] = { uint2(0, 0), uint2(1, 0), uint2(0, 1), uint2(0, 1), uint2(1, 0), uint2(1, 1) };
  uint square = id / 6;
  uint2 corner = uint2(square / WIDE, square % WIDE) + corners[id % 6];
  float u = float(corner.x) / float(LONG);
  float v = float(corner.y) / float(WIDE) * 2.0 - 1.0;
  float t = silk.clock;

  float w = max(silk.aspect, 1.5);
  float2 d = normalize(path(u + 0.004, w, t) - path(u - 0.004, w, t));
  float2 n = float2(-d.y, d.x);
  float turn = -0.75 + 3.5 * u + 0.34 * sin(u * 4.2 - t * 0.26) + 0.3 * v * sin(u * 3.4 + t * 0.19);
  float width = (0.50 + 0.16 * sin(u * 3.6 + 0.7 + t * 0.15)) * mix(0.72, 1.0, smoothstep(0.5, 1.6, silk.aspect));
  float2 p = path(u, w, t) + n * v * width * cos(turn) + d * v * width * 0.32 * sin(turn) + n * 0.035 * sin(v * 2.6 + u * 7.0 + t * 0.4);

  Thread out;
  out.position = float4(p.x / w, p.y, 0.0, 1.0);
  out.at = float2(u, v);
  out.turn = turn;
  return out;
}

static float hash(float2 p) {
  float3 q = fract(float3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

static float noise(float2 p) {
  float2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1, 0)), f.x), mix(hash(i + float2(0, 1)), hash(i + float2(1, 1)), f.x), f.y);
}

static float3 brand(float s) {
  float3 c = mix(float3(0.80, 0.94, 0.82), float3(0.36, 0.73, 0.42), smoothstep(0.02, 0.3, s));
  c = mix(c, float3(0.12, 0.46, 0.22), smoothstep(0.28, 0.52, s));
  c = mix(c, float3(0.62, 0.80, 0.36), smoothstep(0.55, 0.74, s));
  c = mix(c, float3(0.98, 0.79, 0.36), smoothstep(0.72, 0.87, s));
  return mix(c, float3(0.93, 0.52, 0.27), smoothstep(0.88, 1.02, s));
}

static float3 single(float3 tone, float s) {
  float3 c = mix(mix(tone, float3(1.0), 0.72), tone, smoothstep(0.02, 0.36, s));
  c = mix(c, tone * 0.56, smoothstep(0.3, 0.56, s));
  c = mix(c, tone, smoothstep(0.58, 0.78, s));
  return mix(c, mix(tone, float3(1.0), 0.5), smoothstep(0.8, 1.02, s));
}

fragment float4 aapmRibbonFragment(Thread in [[stage_in]], constant Silk &silk [[buffer(0)]]) {
  float u = in.at.x, v = in.at.y, turn = in.turn;
  float s = v * 0.5 + 0.5 + 0.13 * sin(u * 5.2 + silk.clock * 0.21) - 0.06;
  // Silk: fibres along the length, in two sizes.
  float fibre = noise(float2(v * 26.0 + u * 3.0, u * 2.2)) * 0.6 + noise(float2(v * 95.0 + u * 6.0, u * 4.0)) * 0.4;
  float place = s + (fibre - 0.5) * 0.10;
  float3 c = mix(brand(place), single(silk.tone.rgb, place), silk.tone.w);
  c = mix(c * 0.80, c, smoothstep(-0.35, 0.45, abs(cos(turn + v * 0.55))));
  c = mix(c, float3(1.0), pow(max(0.0, cos(turn - 0.55 + v * 0.8)), 18.0) * 0.34);
  // The wait: light with a clear front and a long tail, carried by the fibres.
  float ahead = u - silk.head + (fibre - 0.5) * 0.05;
  c = mix(c, float3(1.0), exp(-ahead * ahead * (ahead > 0.0 ? 420.0 : 26.0)) * silk.rush * (0.34 + 0.3 * fibre));
  c += (fibre - 0.5) * 0.07;
  c += (hash(in.position.xy) - 0.5) * 0.035;
  c = mix(c, c * float3(0.62, 0.74, 0.66), silk.dark);
  float alpha = smoothstep(-1.0, -0.35, v) * (1.0 - smoothstep(0.965, 1.0, v));
  alpha *= (1.0 - smoothstep(silk.shown - 0.22, silk.shown, u)) * mix(0.96, 0.82, silk.dark);
  return float4(clamp(c, 0.0, 1.0) * alpha, alpha);
}

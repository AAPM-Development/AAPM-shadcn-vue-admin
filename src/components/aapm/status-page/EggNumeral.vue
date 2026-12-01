<script setup lang="ts">
/**
 * The "0" of a status code laid as an egg (aapm-static-pages build.mjs `egg0`): a hairline crack drawn
 * by stroke-dashoffset (clipped to the shell) and fine flakes; the engine toggles .cracked / .fading.
 */
const id = useId()

const EGG
  = 'M0,-23C11,-23 17,-6 17,6C17,17 9,23 0,23C-9,23 -17,17 -17,6C-17,-6 -11,-23 0,-23Z'
const CRACKS: [string, string][] = [
  [
    'm',
    'M10.5,-9.5L8.6,-8.2L7.9,-6.4L6.1,-5.9L4.8,-4.1L3,-4.4L1.7,-2.6L.2,-2.9L-1.4,-1.3L-3.1,-1.8L-4.6,-.2L-6.4,-.6L-7.8,1.1L-9.9,.8L-11.6,2.4L-13.8,2.2',
  ],
  ['b1', 'M4.8,-4.1L5.6,-2.4L5.1,-.9L6,.9L5.7,2.4'],
  ['b2', 'M-4.6,-.2L-5.2,-2L-4.6,-3.6L-5.5,-5'],
  ['b3', 'M8.6,-8.2L9.9,-6.8L11.2,-6.9'],
]
/** [x, y, size, colour, drift x, fall, spin, delay] */
const FLAKES: [
  number,
  number,
  number,
  string,
  number,
  number,
  number,
  number,
][] = [
  [6.1, -5.9, 1.1, '#E9C9A3', 2.6, 27, 160, 0.06],
  [1.7, -2.6, 0.9, '#F4E8D6', -1.4, 29, -120, 0.1],
  [-3.1, -1.8, 1.2, '#D29A6A', -2.2, 28, 200, 0.14],
  [-7.8, 1.1, 0.8, '#F4E8D6', -3.2, 25, -180, 0.18],
  [-11.6, 2.4, 1, '#E2B48A', -2.6, 24, 140, 0.22],
  [4.8, -4.1, 0.7, '#F4E8D6', 1.6, 30, -90, 0.12],
]
/** [x, y, r, drift x, fall, delay] */
const DUST: [number, number, number, number, number, number][] = [
  [3, -4, 0.32, -0.8, 30, 0.08],
  [-1.4, -1.3, 0.28, 0.6, 31, 0.13],
  [-6.4, -0.6, 0.3, -1.2, 29, 0.2],
  [8.6, -8.2, 0.26, 1.4, 33, 0.05],
]

const flakes = FLAKES.map(([x, y, r, fill, dx, fall, rot, delay]) => ({
  points: `${x - r},${y + r * 0.4} ${x + r * 0.2},${y - r * 0.7} ${x + r},${y + r * 0.5}`,
  fill,
  style: `--dx:${dx}px;--fall:${fall}px;--r:${rot}deg;animation-delay:${delay}s`,
}))
const dust = DUST.map(([cx, cy, r, dx, fall, delay]) => ({
  cx,
  cy,
  r,
  style: `--dx:${dx}px;--fall:${fall}px;--r:0deg;animation-delay:${delay}s`,
}))
</script>

<template>
  <svg class="sp-egg" viewBox="-18 -24 36 48" aria-hidden="true">
    <defs>
      <radialGradient :id="`${id}-g`" cx=".38" cy=".3" r=".78">
        <stop offset="0" stop-color="#EBBC90" />
        <stop offset=".55" stop-color="#C98B5B" />
        <stop offset="1" stop-color="#8E5129" />
      </radialGradient>
      <clipPath :id="`${id}-c`"><path :d="EGG" /></clipPath>
    </defs>
    <path :d="EGG" :fill="`url(#${id}-g)`" />
    <ellipse
      cx="-6"
      cy="-9"
      rx="4.2"
      ry="7.5"
      fill="rgba(255,255,255,.34)"
      transform="rotate(-18 -6 -9)"
    />
    <g class="cracks" :clip-path="`url(#${id}-c)`">
      <template v-for="[cls, d] in CRACKS" :key="cls">
        <path class="ck h" :class="[cls]" :d="d" pathLength="1" />
        <path class="ck s" :class="[cls]" :d="d" pathLength="1" />
      </template>
    </g>
    <g class="flakes">
      <polygon
        v-for="(f, i) in flakes"
        :key="`f${i}`"
        class="fl"
        :points="f.points"
        :fill="f.fill"
        :style="f.style"
      />
      <circle
        v-for="(d, i) in dust"
        :key="`d${i}`"
        class="fl dust"
        :cx="d.cx"
        :cy="d.cy"
        :r="d.r"
        fill="#EAD6BC"
        :style="d.style"
      />
    </g>
  </svg>
</template>

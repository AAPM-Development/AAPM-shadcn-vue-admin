<script setup lang="ts">
import './status-page.css'
import {
  ArrowLeftIcon,
  HouseIcon,
  InfoIcon,
  LayoutGridIcon,
  LogInIcon,
  RotateCwIcon,
} from '@lucide/vue'
import { RouterLink, useRouter } from 'vue-router'

import AnimatedBrandMark from '@/components/aapm/animated-brand-mark.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import type { StatusAction } from './pages'

import EggNumeral from './EggNumeral.vue'
import { prefersStill, startStatusEngine, tokenRgb } from './engine'
import { createParticleLogo } from './particle-logo'

/**
 * AAPM status page: the signature of D:\SA\ASSET\aapm-static-pages (egg field, the status code with
 * every 0 laid as a cracking egg, the particle icon, load choreography, a heading sheen that follows the
 * pointer) on the V2 design system: Button / Badge / Alert, the ERP lockup, app type and semantic
 * colour tokens (natural green shades, no orange). `embedded` fills the app's content viewport.
 */
type Icon = 'home' | 'back' | 'reload' | 'login' | 'grid'
export interface StatusButton {
  label: string
  kind: 'primary' | 'ghost'
  icon: Icon
  href?: string
  run?: 'back' | 'reload'
}

const props = withDefaults(
  defineProps<{
    mark: 'code' | 'logo' | 'particles'
    code?: number | null
    markLabel: string
    eyebrow: string
    heading: string
    sub?: string | null
    detail?: string | null
    actions?: (StatusAction | StatusButton)[]
    meta?: string[]
    showPath?: boolean
    embedded?: boolean
    homeHref?: string
  }>(),
  {
    code: null,
    sub: null,
    detail: null,
    actions: () => [],
    meta: () => [],
    showPath: false,
    embedded: false,
    homeHref: '/',
  },
)

const ICONS = {
  home: HouseIcon,
  back: ArrowLeftIcon,
  reload: RotateCwIcon,
  login: LogInIcon,
  grid: LayoutGridIcon,
} as const

const PRESETS = computed<Record<StatusAction, StatusButton>>(() => ({
  home: {
    label: 'Kembali ke beranda',
    kind: 'primary',
    icon: 'home',
    href: props.homeHref,
  },
  homeGhost: {
    label: 'Ke beranda',
    kind: 'ghost',
    icon: 'home',
    href: props.homeHref,
  },
  back: {
    label: 'Halaman sebelumnya',
    kind: 'ghost',
    icon: 'back',
    run: 'back',
  },
  reload: {
    label: 'Muat ulang',
    kind: 'primary',
    icon: 'reload',
    run: 'reload',
  },
  retry: {
    label: 'Coba lagi',
    kind: 'primary',
    icon: 'reload',
    run: 'reload',
  },
  login: { label: 'Masuk', kind: 'primary', icon: 'login', href: '/auth/sign-in' },
}))
const buttons = computed(() =>
  props.actions.map(a => (typeof a === 'string' ? PRESETS.value[a] : a)),
)
const digits = computed(() => [...String(props.code ?? '')])
const headingId = useId()

const router = useRouter()
function run(kind: 'back' | 'reload' = 'reload') {
  if (kind === 'reload')
    window.location.reload()
  else if (window.history.length > 1)
    window.history.back()
  else router.push(props.homeHref)
}

const path = shallowRef('/')
const clock = shallowRef('--:--:--')
const fmt = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})
function tick() {
  clock.value = fmt.format(new Date()).replace(/\./g, ':')
}

const root = useTemplateRef<HTMLElement>('root')
const particles = useTemplateRef<HTMLCanvasElement>('particles')
let stop: (() => void) | null = null
let clockTimer = 0
onMounted(() => {
  path.value = decodeURI(window.location.pathname) || '/'
  if (!props.embedded) {
    tick()
    clockTimer = window.setInterval(tick, 1000)
  }
  const el = root.value
  if (!el)
    return
  const logo = particles.value
    ? createParticleLogo(particles.value, prefersStill(), () => ({
        green: tokenRgb(el, 'var(--brand)', [49, 129, 57]),
        orange: tokenRgb(el, 'var(--brand-accent)', [212, 69, 26]),
        sheen: tokenRgb(el, 'var(--sp-sheen-core)', [61, 166, 84]),
      }))
    : null
  stop = startStatusEngine(el, logo)
})
onBeforeUnmount(() => {
  clearInterval(clockTimer)
  stop?.()
})
</script>

<template>
  <component
    :is="embedded ? 'section' : 'main'"
    ref="root"
    data-aapm-status
    :data-embedded="embedded || undefined"
    :aria-labelledby="headingId"
    class="js"
  >
    <canvas class="sp-field" aria-hidden="true" />

    <template v-if="!embedded">
      <div class="sp-corner l">
        <RouterLink
          :to="homeHref"
          aria-label="AAPM Cloud ERP: beranda"
          class="block rounded-md aapm-focus"
        >
          <AnimatedBrandMark
            variant="erp"
            class="w-36 sm:w-40"
            label="AAPM Cloud ERP"
          />
        </RouterLink>
      </div>
      <div
        class="sp-corner r font-mono text-xs text-muted-foreground tabular-nums"
        aria-label="Waktu Jakarta"
      >
        {{ clock }} WIB
      </div>
    </template>

    <div class="sp-stack">
      <div
        class="sp-mark text-foreground"
        role="img"
        :aria-label="markLabel"
      >
        <span v-if="mark === 'code'"><template v-for="(ch, k) in digits" :key="k"><EggNumeral v-if="ch === '0'" /><template v-else>{{
          ch
        }}</template></template></span>
        <AnimatedBrandMark
          v-else-if="mark === 'logo'"
          variant="erp-stacked"
          class="w-[min(18rem,64vw)]"
          label="AAPM Cloud ERP"
        />
        <canvas
          v-else
          ref="particles"
          class="sp-particles rounded-md aapm-focus"
          width="260"
          height="260"
          tabindex="0"
        />
      </div>
      <div class="flex max-w-full min-w-0 flex-col items-center gap-3.5">
        <Badge
          variant="outline"
          class="sp-eyebrow max-w-full gap-2 rounded-full bg-background/70 px-3 py-1 font-mono text-xs tracking-[0.14em] wrap-anywhere whitespace-normal text-muted-foreground uppercase"
        >
          <i class="sp-pulse" aria-hidden="true" />{{
            eyebrow
          }}
        </Badge>
        <div class="sp-mask">
          <h1
            :id="headingId"
            class="sp-heading max-w-[16ch] font-display text-[clamp(2.375rem,5.4vw,4rem)] leading-[1.04] font-extrabold tracking-[-0.045em] text-balance wrap-anywhere"
          >
            {{ heading }}
          </h1>
        </div>
        <p
          v-if="sub"
          class="sp-sub max-w-[40ch] text-base leading-relaxed font-medium text-pretty text-muted-foreground sm:text-[17px]"
        >
          {{ sub }}
        </p>
        <Alert v-if="detail" class="sp-detail max-w-[54ch] text-left">
          <InfoIcon />
          <AlertDescription class="wrap-anywhere">
            {{
              detail
            }}
          </AlertDescription>
        </Alert>
        <div
          v-if="buttons.length"
          class="sp-actions mt-3.5 flex flex-wrap justify-center gap-3"
        >
          <template v-for="b in buttons" :key="b.label">
            <Button
              v-if="b.href"
              size="lg"
              :variant="
                b.kind === 'primary' ? 'default' : 'outline'
              "
              as-child
            >
              <RouterLink :to="b.href">
                <component :is="ICONS[b.icon]" />{{
                  b.label
                }}
              </RouterLink>
            </Button>
            <Button
              v-else
              size="lg"
              :variant="
                b.kind === 'primary' ? 'default' : 'outline'
              "
              @click="run(b.run)"
            >
              <component :is="ICONS[b.icon]" />{{
                b.label
              }}
            </Button>
          </template>
        </div>
      </div>
    </div>

    <p
      v-if="!embedded && (meta.length || showPath)"
      class="sp-meta m-0 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase"
    >
      <template v-for="(item, i) in meta" :key="item">
        <span
          v-if="i > 0"
          class="size-[3px] rounded-full bg-current opacity-50"
          aria-hidden="true"
        /><span>{{ item }}</span>
      </template><template v-if="showPath">
        <span
          v-if="meta.length"
          class="size-[3px] rounded-full bg-current opacity-50"
          aria-hidden="true"
        /><code
          class="rounded-full bg-muted px-2 py-0.5 tracking-normal wrap-anywhere text-foreground normal-case"
        >{{ path }}</code>
      </template>
    </p>
  </component>
</template>

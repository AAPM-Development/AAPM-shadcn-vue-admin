<script setup lang="ts">
import { toast } from 'vue-sonner'

import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker'
import { Message, MessageAvatar, MessageContent, MessageFooter } from '@/components/ui/message'

import type { IMessage, TalkMode } from './types'

import ReplyCopy from './components/reply-copy.vue'
import ReplyRefresh from './components/reply-refresh.vue'
import RobotAvatar from './components/robot-avatar.vue'
import TalkFooter from './components/talk-footer.vue'
import ThumbDown from './components/thumb-down.vue'
import ThumbUp from './components/thumb-up.vue'
import { exampleTalks, TALK_MODES } from './data/talks'

const talks = shallowRef<IMessage[]>([...exampleTalks])
const isWaitingReply = shallowRef(false)

function pickReply(userContent: string): string {
  const lower = userContent.toLowerCase()

  if (lower.includes('你好') || lower.includes('hello') || lower.includes('hi'))
    return 'Halo! Ini demo antarmuka chat. Asisten AI belum terhubung ke layanan model, jadi balasan di sini adalah contoh.'

  if (lower.includes('功能') || lower.includes('能力') || lower.includes('what can you do'))
    return 'Ini demo antarmuka, jadi kemampuan asisten belum aktif. Setelah layanan AI dihubungkan, jawaban dibuat dari pertanyaan Anda.'

  if (lower.includes('优点') || lower.includes('优势') || lower.includes('缺点') || lower.includes('不足') || lower.includes('劣势'))
    return 'Ini balasan contoh tetap. Asisten AI belum aktif di aplikasi ini.'

  if (lower.includes('weather') || lower.includes('天气'))
    return 'Ini demo. Data cuaca real-time belum tersedia di aplikasi ini.'

  const defaults = [
    'Ini balasan contoh dari demo antarmuka. Asisten AI belum terhubung ke layanan model.',
    'Pesan Anda sudah diterima. Ini hanya demo tampilan chat, belum ada pemrosesan AI.',
    'Ini balasan tetap untuk demo. Setelah layanan AI dihubungkan, jawaban akan dibuat dari pertanyaan Anda.',
    'Demo ini hanya menampilkan alur chat. Jawaban sungguhan belum tersedia di aplikasi ini.',
  ]

  return defaults[Math.floor(Math.random() * defaults.length)]
}

async function handleSubmit(content: string) {
  talks.value = [
    ...talks.value,
    { role: 'user', content },
  ]

  isWaitingReply.value = true
  const delay = 1000 + Math.random() * 2000
  await new Promise(resolve => setTimeout(resolve, delay))
  isWaitingReply.value = false

  const reply = pickReply(content)
  talks.value = [
    ...talks.value,
    { role: 'system', content: reply },
  ]
}

function handleTypeChange(type: TalkMode) {
  toast(`Cara menjawab: ${TALK_MODES[type]}`)
}
</script>

<template>
  <!-- Fills the page, so it keeps clear of the phone navigation itself -->
  <div class="absolute inset-0 flex flex-col overflow-hidden pb-(--shell-clearance) md:pb-0">
    <h1 class="sr-only">
      Asisten AI
    </h1>
    <div v-auto-animate="{ duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }" class="flex-1 overflow-y-auto px-4 py-4 space-y-4">
      <div
        v-for="(talk, index) in talks"
        :key="index"
      >
        <Message :align="talk.role === 'user' ? 'end' : 'start'">
          <MessageAvatar>
            <RobotAvatar v-if="talk.role !== 'user'" />
            <Avatar v-else>
              <AvatarFallback>U</AvatarFallback>
            </Avatar>
          </MessageAvatar>
          <MessageContent>
            <Bubble :variant="talk.role === 'user' ? 'default' : 'secondary'">
              <BubbleContent>
                {{ talk.content }}
              </BubbleContent>
            </Bubble>
            <MessageFooter v-if="talk.role !== 'user'">
              <div class="flex items-center gap-1">
                <ReplyCopy :content="talk.content" />
                <ReplyRefresh />
                <ThumbUp />
                <ThumbDown />
              </div>
            </MessageFooter>
          </MessageContent>
        </Message>
      </div>

      <div v-if="isWaitingReply">
        <Message align="start">
          <MessageAvatar>
            <RobotAvatar />
          </MessageAvatar>
          <MessageContent>
            <Marker role="status">
              <MarkerIcon>
                <WaitRing kind="pure" class="size-5" />
              </MarkerIcon>
              <MarkerContent class="mw-think">
                Menyiapkan jawaban…
              </MarkerContent>
            </Marker>
          </MessageContent>
        </Message>
      </div>
    </div>

    <div class="mw-beam mx-2 mb-2 rounded-xl" :data-active="isWaitingReply || undefined">
      <TalkFooter
        class="sticky bottom-2 bg-background"
        @submit="handleSubmit"
        @type-change="handleTypeChange"
      />
    </div>
  </div>
</template>

<route lang="yaml">
meta:
  title: 'Asisten AI'
  icon: 'ai'
  permission: 'ai.use'
  bottomNav: true
</route>

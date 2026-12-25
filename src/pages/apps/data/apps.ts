import { Icon } from '@iconify/vue'

import type { IApp } from '../type'

const apps: IApp[] = [
  {
    name: 'Telegram',
    logo: h(Icon, { icon: 'simple-icons:telegram' }),
    connected: false,
    desc: 'Kirim pemberitahuan ke Telegram.',
  },
  {
    name: 'Notion',
    logo: h(Icon, { icon: 'simple-icons:notion' }),
    connected: true,
    desc: 'Sinkronkan halaman Notion.',
  },
  {
    name: 'Figma',
    logo: h(Icon, { icon: 'simple-icons:figma' }),
    connected: true,
    desc: 'Lihat desain Figma di satu tempat.',
  },
  {
    name: 'Trello',
    logo: h(Icon, { icon: 'simple-icons:trello' }),
    connected: false,
    desc: 'Sinkronkan kartu Trello ke daftar tugas.',
  },
  {
    name: 'Slack',
    logo: h(Icon, { icon: 'simple-icons:slack' }),
    connected: false,
    desc: 'Kirim pemberitahuan ke kanal Slack.',
  },
  {
    name: 'Zoom',
    logo: h(Icon, { icon: 'simple-icons:zoom' }),
    connected: true,
    desc: 'Buat rapat Zoom dari dasbor.',
  },
  {
    name: 'Stripe',
    logo: h(Icon, { icon: 'simple-icons:stripe' }),
    connected: false,
    desc: 'Lihat transaksi dan pembayaran Stripe.',
  },
  {
    name: 'Gmail',
    logo: h(Icon, { icon: 'simple-icons:gmail' }),
    connected: true,
    desc: 'Baca dan kirim email Gmail.',
  },
  {
    name: 'Medium',
    logo: h(Icon, { icon: 'simple-icons:medium' }),
    connected: false,
    desc: 'Terbitkan tulisan ke Medium.',
  },
  {
    name: 'Skype',
    logo: h(Icon, { icon: 'simple-icons:skype' }),
    connected: false,
    desc: 'Hubungi kontak Skype.',
  },
  {
    name: 'Docker',
    logo: h(Icon, { icon: 'simple-icons:docker' }),
    connected: false,
    desc: 'Pantau kontainer Docker.',
  },
  {
    name: 'GitHub',
    logo: h(Icon, { icon: 'simple-icons:github' }),
    connected: false,
    desc: 'Hubungkan repositori GitHub.',
  },
  {
    name: 'GitLab',
    logo: h(Icon, { icon: 'simple-icons:gitlab' }),
    connected: false,
    desc: 'Hubungkan proyek GitLab.',
  },
  {
    name: 'Discord',
    logo: h(Icon, { icon: 'simple-icons:discord' }),
    connected: false,
    desc: 'Kirim pemberitahuan ke Discord.',
  },
  {
    name: 'WhatsApp',
    logo: h(Icon, { icon: 'simple-icons:whatsapp' }),
    connected: false,
    desc: 'Kirim pesan lewat WhatsApp.',
  },
]

export default apps

import { storeToRefs } from 'pinia'

import { useAuthStore } from '@/stores/auth'

/** Shared: the form disables its button and the auth shell shows the wait on its ribbon. */
const loading = shallowRef(false)

export function useAuth() {
  const router = useRouter()

  const authStore = useAuthStore()
  const { isLogin } = storeToRefs(authStore)

  function logout() {
    isLogin.value = false

    router.push({ path: '/auth/sign-in' })
  }

  function toHome() {
    router.push({ path: '/dashboard' })
  }

  async function login() {
    loading.value = true
    // mock login: about as long as a real one, so the wait can be seen and designed
    await new Promise(resolve => setTimeout(resolve, 900))
    isLogin.value = true
    loading.value = false

    const redirect = router.currentRoute.value.query.redirect
    if (typeof redirect !== 'string' || !redirect.startsWith('/') || redirect.startsWith('//')) {
      toHome()
    }
    else {
      router.push(redirect)
    }
  }

  return {
    loading,
    logout,
    login,
  }
}

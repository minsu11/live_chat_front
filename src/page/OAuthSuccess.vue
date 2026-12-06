<template>
  <AuthLayout title="로그인 처리 중">
    <div class="oauth-success">
      <p>소셜 로그인 처리 중입니다...</p>
    </div>
  </AuthLayout>
</template>

<script>
import { connectWebSocket } from '@/services/ws-client.js'
import AuthLayout from '@/components/layout/AuthLayout.vue'

export default {
  name: 'OAuthSuccess',
  components: {
    AuthLayout
  },
  async mounted() {
    try {
      await new Promise(resolve => setTimeout(resolve, 50))

      this.$cookies.set('loginDummy', 'test', 'test')

      connectWebSocket()

      this.$router.replace('/home')
    } catch (e) {
      console.log('oauth success handling error', e)
      this.$router.replace('/login')
    }
  }
}
</script>

<style scoped>
.oauth-success {
  text-align: center;
  padding: 24px 0;
  color: #555;
}
</style>
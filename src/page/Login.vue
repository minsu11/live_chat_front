<template>
  <AuthLayout title="로그인">
    <div class="login-page">
      <div class="login-intro">
        <p class="login-heading">계정으로 바로 시작하세요</p>
        <p class="login-subheading">
          일반 로그인 또는 소셜 로그인으로 Chatalk에 접속할 수 있습니다.
        </p>
      </div>

      <form class="login-form" @submit.prevent="login">
        <div class="field-group">
          <label for="userId" class="field-label">아이디</label>
          <input
              id="userId"
              v-model.trim="userId"
              type="text"
              class="login-input"
              placeholder="아이디를 입력해주세요"
              autocomplete="username"
          />
        </div>

        <div class="field-group">
          <label for="password" class="field-label">비밀번호</label>
          <input
              id="password"
              v-model="password"
              type="password"
              class="login-input"
              placeholder="비밀번호를 입력해주세요"
              autocomplete="current-password"
          />
        </div>

        <p v-if="errorMessage" class="form-error">
          {{ errorMessage }}
        </p>

        <button
            type="submit"
            class="primary-login-btn"
            :disabled="loading"
        >
          {{ loading ? '로그인 중...' : '로그인' }}
        </button>
      </form>

      <div class="divider">
        <span>또는</span>
      </div>

      <div class="social-buttons">
        <button
            type="button"
            class="social-btn social-btn-google"
            @click="loginWithGoogle"
        >
          <img
              src="https://developers.google.com/identity/images/g-logo.png"
              alt="Google Logo"
              width="18"
              height="18"
          />
          <span>Google로 시작하기</span>
        </button>

        <button
            type="button"
            class="social-btn social-btn-kakao"
            @click="loginWithKakao"
        >
          <img
              src="@/assets/kakao.png"
              alt="Kakao Logo"
              width="18"
              height="18"
          />
          <span>Kakao로 시작하기</span>
        </button>
      </div>

      <p class="signup">
        계정이 없으신가요?
        <router-link to="/sign-up">회원가입 →</router-link>
      </p>
    </div>
  </AuthLayout>
</template>

<script>
import api from '@/plugins/axios.js'
import { connectWebSocket } from '@/services/ws-client.js'
import AuthLayout from '@/components/layout/AuthLayout.vue'

const AUTH_BASE_URL = import.meta.env.VITE_AUTH_BASE_URL

export default {
  name: 'ChatLogin',
  components: {
    AuthLayout
  },
  data() {
    return {
      userId: '',
      password: '',
      loading: false,
      errorMessage: ''
    }
  },
  methods: {
    loginWithGoogle() {
      window.location.href = `${AUTH_BASE_URL}/oauth2/authorization/google`
    },

    loginWithKakao() {
      window.location.href = `${AUTH_BASE_URL}/oauth2/authorization/kakao`
    },

    validateLoginForm() {
      if (!this.userId) {
        this.errorMessage = '아이디를 입력해주세요.'
        return false
      }

      if (!this.password) {
        this.errorMessage = '비밀번호를 입력해주세요.'
        return false
      }

      return true
    },

    async login() {
      if (this.loading) return

      this.errorMessage = ''

      if (!this.validateLoginForm()) {
        return
      }

      this.loading = true

      try {
        await api.post('/v1/users/login', {
          userId: this.userId,
          password: this.password
        })

        await new Promise(resolve => setTimeout(resolve, 50))
        this.$cookies.set('loginDummy', 'test', 'test')

        connectWebSocket()
        this.$router.push('/home')
      } catch (e) {
        console.log('login catch', e)

        this.errorMessage =
            e?.response?.data?.message ||
            e?.response?.data?.msg ||
            '로그인에 실패했습니다. 아이디와 비밀번호를 확인해주세요.'
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style scoped src="@/assets/css/auth-login.css"></style>
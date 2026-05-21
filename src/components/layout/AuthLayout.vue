<template>
  <v-app>
    <div class="auth-wrapper">
      <div class="left-panel">
        <div class="hero-badge">Real-time Chat Service</div>

        <h1 class="title">Chatalk</h1>

        <p class="subtitle">
          실시간으로 연결되고<br />
          자연스럽게 이어지는 대화
        </p>

        <p class="description">
          빠른 메시지 전달, 소셜 로그인, 파일 전송까지<br />
          하나의 서비스 흐름으로 경험할 수 있는 채팅 플랫폼입니다.
        </p>

        <div class="feature-list">
          <span class="feature-chip">실시간 메시지</span>
          <span class="feature-chip">소셜 로그인</span>
          <span class="feature-chip">파일 공유</span>
          <span class="feature-chip">브라우저 알림</span>
        </div>

        <div class="bubbles">
          <div class="bubble bubble-1"></div>
          <div class="bubble bubble-2"></div>
          <div class="bubble bubble-3"></div>
        </div>
      </div>

      <div class="right-panel">
        <div :class="['form-box', boxClass]">
          <h2>{{ title }}</h2>
          <slot />
        </div>
      </div>
    </div>
  </v-app>
</template>

<script>
export default {
  name: 'AuthLayout',
  props: {
    title: {
      type: String,
      default: ''
    },
    boxClass: {
      type: String,
      default: ''
    }
  }
}
</script>

<style scoped src="@/assets/css/auth-common.css"></style>
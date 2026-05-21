<template>
  <transition name="settings-fade">
    <div v-if="modelValue" class="settings-overlay" @click.self="close">
      <div class="settings-modal">
        <header class="settings-header">
          <div>
            <p class="settings-kicker">Chatalk Settings</p>
            <h2>환경설정</h2>
            <p class="settings-desc">전체 채팅 사용 환경을 설정할 수 있어요.</p>
          </div>

          <button class="close-btn" @click="close">✕</button>
        </header>

        <section class="settings-section">
          <div class="section-title-row">
            <div>
              <h3>알림</h3>
              <p>전체 채팅 알림 표시 여부를 설정합니다.</p>
            </div>
          </div>

          <div class="setting-card">
            <button
                class="setting-icon"
                :class="{ active: notificationEnabled }"
                @click="$emit('toggle-notification')"
            >
              <v-icon>
                {{ notificationEnabled ? 'mdi-bell-ring' : 'mdi-bell-off-outline' }}
              </v-icon>
            </button>

            <div class="setting-info">
              <div class="setting-name">전체 알림</div>
              <div class="setting-help">
                {{ notificationText }}
              </div>
            </div>

            <button
                class="toggle-pill"
                :class="{ active: notificationEnabled }"
                @click="$emit('toggle-notification')"
            >
              {{ notificationEnabled ? 'ON' : 'OFF' }}
            </button>
          </div>
        </section>

        <section class="settings-section">
          <div class="section-title-row">
            <div>
              <h3>채팅</h3>
              <p>메시지 입력과 채팅 화면 동작을 설정합니다.</p>
            </div>
          </div>

          <div class="setting-list">
            <label class="setting-row">
              <div>
                <div class="setting-name">Enter로 메시지 전송</div>
                <div class="setting-help">Shift + Enter는 줄바꿈으로 사용합니다.</div>
              </div>
              <input type="checkbox" checked disabled />
            </label>

            <label class="setting-row">
              <div>
                <div class="setting-name">새 메시지 토스트 표시</div>
                <div class="setting-help">활성 탭에서 새 메시지 미리보기를 표시합니다.</div>
              </div>
              <input type="checkbox" checked disabled />
            </label>

            <label class="setting-row">
              <div>
                <div class="setting-name">이미지 미리보기</div>
                <div class="setting-help">이미지 메시지를 채팅방에서 바로 표시합니다.</div>
              </div>
              <input type="checkbox" checked disabled />
            </label>
          </div>
        </section>

        <section class="settings-section">
          <div class="section-title-row">
            <div>
              <h3>계정</h3>
              <p>프로필과 계정 관련 설정입니다. API 연동은 추후 추가 예정입니다.</p>
            </div>
          </div>

          <div class="account-grid">
            <button class="account-action" disabled>
              <v-icon size="18">mdi-account-edit-outline</v-icon>
              닉네임 변경
            </button>

            <button class="account-action" disabled>
              <v-icon size="18">mdi-message-text-outline</v-icon>
              상태 메시지 변경
            </button>

            <button class="account-action" disabled>
              <v-icon size="18">mdi-lock-reset</v-icon>
              비밀번호 변경
            </button>

            <button class="account-action danger" disabled>
              <v-icon size="18">mdi-account-remove-outline</v-icon>
              회원 탈퇴
            </button>
          </div>
        </section>

        <footer class="settings-footer">
          <button class="confirm-btn" @click="close">확인</button>
        </footer>
      </div>
    </div>
  </transition>
</template>

<script>
export default {
  name: 'AppSettingsModal',
  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    notificationEnabled: {
      type: Boolean,
      default: true
    },
    notificationPermission: {
      type: String,
      default: 'unsupported'
    }
  },
  emits: ['update:modelValue', 'toggle-notification'],
  computed: {
    notificationText() {
      if (!this.notificationEnabled) {
        return '전체 알림이 꺼져 있습니다.';
      }

      switch (this.notificationPermission) {
        case 'granted':
          return '브라우저 알림과 채팅 토스트를 표시합니다.';
        case 'denied':
          return '브라우저 권한이 차단되어 알림을 표시할 수 없습니다.';
        case 'default':
          return '알림을 켜면 브라우저 권한을 요청합니다.';
        default:
          return '현재 브라우저에서는 알림을 지원하지 않습니다.';
      }
    }
  },
  methods: {
    close() {
      this.$emit('update:modelValue', false);
    }
  }
};
</script>

<style scoped>
.settings-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 4000;
}

.settings-modal {
  width: 520px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid #e6eef8;
  border-radius: 28px;
  box-shadow: 0 24px 70px rgba(38, 78, 126, 0.18);
}

.settings-header {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 28px 28px 20px;
  background: linear-gradient(135deg, #f3f8ff 0%, #ffffff 100%);
  border-bottom: 1px solid #eef2f7;
}

.settings-kicker {
  margin: 0 0 8px;
  color: #4a90e2;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.04em;
}

.settings-header h2 {
  margin: 0;
  font-size: 28px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.05em;
}

.settings-desc {
  margin: 8px 0 0;
  color: #64748b;
  font-size: 14px;
}

.close-btn {
  width: 38px;
  height: 38px;
  border: none;
  border-radius: 14px;
  background: #ffffff;
  color: #64748b;
  cursor: pointer;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
}

.settings-section {
  padding: 22px 28px 0;
}

.section-title-row h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 900;
  color: #1e293b;
}

.section-title-row p {
  margin: 5px 0 12px;
  color: #94a3b8;
  font-size: 13px;
}

.setting-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid #e6eef8;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.04);
}

.setting-icon {
  width: 48px;
  height: 48px;
  border: none;
  border-radius: 17px;
  background: #eef2f7;
  color: #94a3b8;
  cursor: pointer;
}

.setting-icon.active {
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%);
  color: #ffffff;
  box-shadow: 0 10px 20px rgba(74, 144, 226, 0.22);
}

.setting-info {
  flex: 1;
  min-width: 0;
}

.setting-name {
  font-size: 14px;
  font-weight: 900;
  color: #1e293b;
}

.setting-help {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.45;
}

.toggle-pill {
  min-width: 58px;
  height: 34px;
  border: none;
  border-radius: 999px;
  background: #e2e8f0;
  color: #64748b;
  font-size: 12px;
  font-weight: 900;
  cursor: pointer;
}

.toggle-pill.active {
  background: #4a90e2;
  color: #ffffff;
}

.setting-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.setting-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  padding: 14px;
  border: 1px solid #eef2f7;
  border-radius: 18px;
  background: #ffffff;
}

.setting-row input {
  width: 18px;
  height: 18px;
  accent-color: #4a90e2;
}

.account-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.account-action {
  height: 46px;
  border: 1px solid #e6eef8;
  border-radius: 16px;
  background: #ffffff;
  color: #334155;
  font-size: 13px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  opacity: 0.72;
}

.account-action.danger {
  color: #ef4444;
}

.settings-footer {
  padding: 24px 28px 28px;
}

.confirm-btn {
  width: 100%;
  height: 50px;
  border: none;
  border-radius: 16px;
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%);
  color: #ffffff;
  font-size: 15px;
  font-weight: 900;
  cursor: pointer;
  box-shadow: 0 14px 26px rgba(74, 144, 226, 0.24);
}

.settings-fade-enter-active,
.settings-fade-leave-active {
  transition: opacity 0.16s ease;
}

.settings-fade-enter-from,
.settings-fade-leave-to {
  opacity: 0;
}

@media (max-width: 600px) {
  .settings-modal {
    border-radius: 22px;
  }

  .settings-header,
  .settings-section,
  .settings-footer {
    padding-left: 20px;
    padding-right: 20px;
  }

  .account-grid {
    grid-template-columns: 1fr;
  }
}
</style>
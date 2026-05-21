<template>
  <div class="profile-overlay" @click.self="close" @keyup.esc="close" tabindex="0">
    <div class="profile-modal">
      <button class="close-btn" @click="close">✕</button>

      <!-- 프로필 보기 모드 -->
      <div v-if="!isEditing" class="profile-view">
        <div class="profile-hero">
          <img :src="user.profileUrl || defaultProfile" class="avatar-large" />

          <div class="profile-main">
            <h3>{{ user.nickName || '이름 없음' }}</h3>

            <p class="status">
              {{
                user.message && user.message.trim() !== ''
                    ? user.message
                    : '상태 메시지가 없습니다.'
              }}
            </p>
          </div>
        </div>

        <div v-if="isMe" class="friend-code-card">
          <div class="friend-code-info">
            <span class="friend-code-label">내 친구코드</span>
            <strong>{{ user.friendCode || '친구코드 없음' }}</strong>
          </div>

          <button
              class="copy-btn"
              :disabled="!user.friendCode"
              @click="copyFriendCode"
          >
            복사
          </button>
        </div>

        <div v-else-if="user.friendCode" class="friend-code-card">
          <div class="friend-code-info">
            <span class="friend-code-label">친구코드</span>
            <strong>{{ user.friendCode }}</strong>
          </div>
        </div>

        <div class="actions" v-if="isMe">
          <button class="btn-primary" @click="isEditing = true">
            프로필 수정
          </button>

          <button class="btn-secondary" @click="goToSettings">
            환경설정
          </button>
        </div>

        <div class="actions" v-else>
          <button
              class="btn-primary"
              :disabled="chatLoading"
              @click="startChat"
          >
            {{ chatLoading ? '연결 중...' : '대화하기' }}
          </button>
        </div>
      </div>

      <!-- 프로필 수정 모드 -->
      <div v-else class="profile-edit">
        <div class="edit-header">
          <h3>프로필 수정</h3>
          <p>채팅방에서 표시될 이름과 상태 메시지를 수정합니다.</p>
        </div>

        <div class="edit-avatar">
          <img
              :src="previewUrl || user.profileUrl || defaultProfile"
              class="avatar-large clickable"
              @click="triggerFileSelect"
          />

          <button class="image-change-btn" @click="triggerFileSelect">
            이미지 변경
          </button>

          <input
              ref="fileInput"
              type="file"
              accept="image/*"
              hidden
              @change="onFileChange"
          />
        </div>

        <div class="form-group">
          <label>닉네임</label>
          <input
              v-model="editName"
              class="form-input"
              type="text"
              maxlength="30"
              placeholder="닉네임을 입력해주세요"
          />
        </div>

        <div class="form-group">
          <label>상태 메시지</label>
          <textarea
              v-model="editMessage"
              class="form-input"
              maxlength="100"
              placeholder="상태 메시지를 입력해주세요"
          />
        </div>

        <div class="edit-notice">
          <span class="notice-dot"></span>
          친구코드는 계정 식별용으로 자동 생성되며 직접 수정할 수 없습니다.
        </div>

        <div class="actions">
          <button class="btn-primary" @click="saveProfile">
            저장
          </button>

          <button class="btn-secondary" @click="cancelEdit">
            취소
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import defaultProfile from '@/assets/default_image.png';
import {startDirectChat} from '@/assets/js/chat-navigation.js';

export default {
  name: 'ProfileModal',
  props: {
    user: {
      type: Object,
      required: true
    },
    isMe: {
      type: Boolean,
      default: false
    }
  },
  emits: ['close', 'update-profile', 'open-settings', 'toast'],
  data() {
    return {
      defaultProfile,
      isEditing: false,
      editName: '',
      editMessage: '',
      selectedFile: null,
      previewUrl: null,
      chatLoading: false
    };
  },
  mounted() {
    this.$el.focus();
    this.editName = this.user.nickName || '';
    this.editMessage = this.user.message || '';
  },
  beforeUnmount() {
    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
    }
  },
  methods: {
    close() {
      this.$emit('close');
    },

    goToSettings() {
      this.$emit('open-settings');
      this.close();
    },

    async copyFriendCode() {
      if (!this.user.friendCode) {
        return;
      }

      try {
        await navigator.clipboard.writeText(this.user.friendCode);
        this.$emit('toast', '친구코드를 복사했어요.');
      } catch (e) {
        console.error('친구코드 복사 실패', e);
        alert('친구코드를 복사하지 못했습니다.');
      }
    },

    triggerFileSelect() {
      this.$refs.fileInput?.click();
    },

    onFileChange(e) {
      const file = e.target.files?.[0];

      if (!file) {
        return;
      }

      if (this.previewUrl) {
        URL.revokeObjectURL(this.previewUrl);
      }

      this.previewUrl = URL.createObjectURL(file);
      this.selectedFile = file;
    },

    cancelEdit() {
      this.isEditing = false;
      this.editName = this.user.nickName || '';
      this.editMessage = this.user.message || '';
      this.selectedFile = null;

      if (this.previewUrl) {
        URL.revokeObjectURL(this.previewUrl);
        this.previewUrl = null;
      }
    },

    saveProfile() {
      const name = this.editName.trim();

      if (!name) {
        alert('닉네임을 입력해주세요.');
        return;
      }

      this.$emit('update-profile', {
        name,
        message: this.editMessage,
        file: this.selectedFile
      });

      this.isEditing = false;
    },

    async startChat() {
      const friendUuid = this.user?.uuid;

      if (!friendUuid) {
        alert('상대 식별자를 찾을 수 없습니다.');
        return;
      }

      try {
        this.chatLoading = true;
        await startDirectChat(this.$router, friendUuid);
        this.close();
      } catch (e) {
        console.error(e);
        alert('채팅방을 여는 중 오류가 발생했습니다.');
      } finally {
        this.chatLoading = false;
      }
    }
  }
};
</script>

<style scoped>
.profile-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.42);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 3200;
}

.profile-modal {
  width: 380px;
  max-width: calc(100vw - 32px);
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid #e6eef8;
  border-radius: 28px;
  box-shadow: 0 24px 70px rgba(38, 78, 126, 0.18);
  padding: 28px;
  position: relative;
  color: #1e293b;
}

.close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 12px;
  background: #f8fafc;
  color: #64748b;
  cursor: pointer;
  font-size: 15px;
}

.close-btn:hover {
  background: #eef6ff;
  color: #2f80ed;
}

.profile-view,
.profile-edit {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.profile-hero {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px;
  border-radius: 22px;
  background: linear-gradient(135deg, #f3f8ff, #ffffff);
  border: 1px solid #e4efff;
  box-shadow: 0 10px 28px rgba(74, 144, 226, 0.08);
}

.avatar-large {
  width: 76px;
  height: 76px;
  border-radius: 24px;
  object-fit: cover;
  border: 3px solid #ffffff;
  box-shadow: 0 12px 26px rgba(74, 144, 226, 0.22);
  flex-shrink: 0;
}

.profile-main {
  min-width: 0;
}

.profile-main h3 {
  margin: 0;
  font-size: 21px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.04em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status {
  margin: 7px 0 0;
  font-size: 13px;
  color: #64748b;
  line-height: 1.5;
  word-break: break-word;
}

.friend-code-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px;
  border: 1px solid #d9e6f5;
  border-radius: 18px;
  background: #ffffff;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.04);
}

.friend-code-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.friend-code-label {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 800;
}

.friend-code-info strong {
  font-size: 15px;
  color: #2f80ed;
  letter-spacing: 0.02em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.copy-btn {
  height: 34px;
  padding: 0 13px;
  border: none;
  border-radius: 12px;
  background: #eef6ff;
  color: #2f80ed;
  font-size: 12px;
  font-weight: 900;
  cursor: pointer;
}

.copy-btn:hover:not(:disabled) {
  background: #dceeff;
}

.copy-btn:disabled {
  opacity: 0.5;
  cursor: default;
}


.actions {
  display: flex;
  gap: 10px;
}

.btn-primary,
.btn-secondary {
  flex: 1;
  height: 46px;
  border: none;
  border-radius: 16px;
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%);
  color: #ffffff;
  box-shadow: 0 12px 24px rgba(74, 144, 226, 0.24);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: default;
  box-shadow: none;
}

.btn-secondary {
  background: #f1f5f9;
  color: #334155;
}

.btn-secondary:hover {
  background: #e2e8f0;
}

.edit-header h3 {
  margin: 0;
  font-size: 22px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.04em;
}

.edit-header p {
  margin: 7px 0 0;
  color: #64748b;
  font-size: 13px;
}

.edit-avatar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 11px;
  padding: 18px;
  border-radius: 22px;
  background: linear-gradient(135deg, #f3f8ff, #ffffff);
  border: 1px solid #e4efff;
}

.clickable {
  cursor: pointer;
}

.image-change-btn {
  height: 34px;
  padding: 0 13px;
  border: none;
  border-radius: 12px;
  background: #eef6ff;
  color: #2f80ed;
  font-size: 12px;
  font-weight: 900;
  cursor: pointer;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.form-group label {
  font-size: 13px;
  font-weight: 900;
  color: #334155;
}

.form-input {
  width: 100%;
  border: 1px solid #d9e6f5;
  border-radius: 16px;
  background: #ffffff;
  color: #1e293b;
  font-size: 14px;
  outline: none;
  padding: 0 15px;
  box-sizing: border-box;
  box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.03);
}

input.form-input {
  height: 48px;
}

textarea.form-input {
  min-height: 84px;
  padding-top: 13px;
  resize: none;
  line-height: 1.5;
}

.form-input:focus {
  border-color: #7fb2f4;
  box-shadow: 0 0 0 4px rgba(127, 178, 244, 0.16);
}

.edit-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 13px;
  border-radius: 16px;
  background: #f8fbff;
  color: #64748b;
  font-size: 12px;
  line-height: 1.4;
}

.notice-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #4a90e2;
  flex-shrink: 0;
}

@media (max-width: 520px) {
  .profile-modal {
    padding: 24px 20px;
    border-radius: 24px;
  }

  .profile-hero {
    flex-direction: column;
    text-align: center;
  }

  .profile-meta {
    grid-template-columns: 1fr;
  }

  .actions {
    flex-direction: column;
  }
}
</style>
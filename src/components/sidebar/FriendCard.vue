<template>
  <div class="friend-card" @click="$emit('open-profile', friend)">
    <img :src="friend.profileUrl || defaultProfile" class="avatar" alt="profile" />

    <div class="info">
      <div class="name">{{ friend.nickName || friend.name || '이름 없음' }}</div>
      <div class="message">
        {{ friend.message || friend.statusMessage || '상태 메시지가 없습니다.' }}
      </div>
    </div>

    <button
        class="chat-btn"
        :disabled="chatLoading"
        title="대화하기"
        @click.stop="startChat"
    >
      <v-icon size="18">
        {{ chatLoading ? 'mdi-loading' : 'mdi-message-text-outline' }}
      </v-icon>
    </button>
  </div>
</template>

<script>
import defaultProfile from '@/assets/default_image.png';
import { startDirectChat } from '@/assets/js/chat-navigation.js';

export default {
  name: 'FriendCard',
  props: {
    friend: {
      type: Object,
      required: true
    }
  },
  emits: ['remove', 'open-profile'],
  data() {
    return {
      defaultProfile,
      chatLoading: false
    };
  },
  methods: {
    async startChat() {
      const friendUuid = this.friend?.uuid;

      if (!friendUuid) {
        alert('상대 식별자를 찾을 수 없습니다.');
        return;
      }

      try {
        this.chatLoading = true;
        await startDirectChat(this.$router, friendUuid);
      } catch (e) {
        console.error('친구 카드에서 채팅방 이동 실패:', e);
        alert(e?.message || '채팅방을 여는 중 오류가 발생했습니다.');
      } finally {
        this.chatLoading = false;
      }
    }
  }
};
</script>

<style scoped>
.friend-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px;
  border: 1px solid #eef2f7;
  border-radius: 19px;
  background: #ffffff;
  cursor: pointer;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.035);
  transition: all 0.18s ease;
}

.friend-card:hover {
  transform: translateY(-1px);
  border-color: #d9e6f5;
  box-shadow: 0 12px 28px rgba(74, 144, 226, 0.10);
}

.avatar {
  width: 46px;
  height: 46px;
  border-radius: 16px;
  object-fit: cover;
  border: 2px solid #ffffff;
  box-shadow: 0 8px 18px rgba(74, 144, 226, 0.12);
  flex-shrink: 0;
}

.info {
  flex: 1;
  min-width: 0;
}

.name {
  font-size: 14px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.03em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.message {
  margin-top: 4px;
  font-size: 12px;
  color: #94a3b8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-btn {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 14px;
  background: #eef6ff;
  color: #2f80ed;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.chat-btn:hover:not(:disabled) {
  background: #dceeff;
}

.chat-btn:disabled {
  opacity: 0.6;
  cursor: default;
}
</style>
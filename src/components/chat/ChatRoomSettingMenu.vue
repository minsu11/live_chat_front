<template>
  <div>
    <button class="room-settings-trigger" @click="toggleMenu">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#495057" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="3" y1="12" x2="21" y2="12"></line>
        <line x1="3" y1="6" x2="21" y2="6"></line>
        <line x1="3" y1="18" x2="21" y2="18"></line>
      </svg>
    </button>

    <transition name="fade">
      <div v-if="open" class="drawer-backdrop" @click="toggleMenu"></div>
    </transition>

    <div class="settings-drawer" :class="{ 'is-open': open }">
      <div class="drawer-header">
        <h3>채팅방 설정</h3>
        <button class="close-btn" @click="toggleMenu">✕</button>
      </div>

      <div class="drawer-content">
        <div class="menu-section">
          <button class="menu-item" @click="emitEditRoomName">
            <span class="icon">✏️</span>
            <span class="text">채팅방 이름 변경</span>
          </button>
          <button class="menu-item" @click="emitToggleNotification">
            <span class="icon">{{ notificationEnabled ? '🔕' : '🔔' }}</span>
            <span class="text">{{ notificationEnabled ? '알림 끄기' : '알림 켜기' }}</span>
          </button>
        </div>

        <hr class="divider" />

        <div class="members-section">
          <div class="section-header">
            <h4>대화 상대 ({{ members.length }})</h4>
            <button class="invite-btn-small" @click="openInviteModal">➕ 초대</button>
          </div>

          <div class="member-list">
            <div v-for="member in members" :key="member.uuid" class="member-item">
              <img :src="member.profileUrl || defaultProfile" class="member-avatar" alt="profile" />
              <span class="member-name">{{ member.nickname }}</span>
              <span v-if="member.isMe" class="me-badge">나</span>
            </div>
          </div>
        </div>

      </div>

      <div class="drawer-footer">
        <button class="leave-btn" @click="emitLeaveRoom">
          <span class="icon">🚪</span> <span>채팅방 나가기</span>
        </button>
      </div>
      <GroupChatCreateModal
      v-if="showInviteModal"
      :friends="inviteableFriends"
      :is-invite-mode="true"
      @close="showInviteModal = false"
      @submit="handleInviteSubmit"
      />
    </div>
  </div>
</template>

<script>
import GroupChatCreateModal from "@/components/sidebar/GroupChatCreateModal.vue";
import api from "@/plugins/axios.js"
import DefaultImage from "@/assets/default_image.png"

export default {
  name: 'ChatRoomSettingsMenu',
  components:{GroupChatCreateModal}
  ,
  props: {
    roomId: {
      type: [Number, String],
      required: true,
    },
    notificationEnabled: {
      type: Boolean,
      default: true,
    },
  },
  data() {
    return {
      open: false,
      members: [], // 💡 멤버 목록을 담을 배열
      showInviteModal: false,
      inviteableFriends: [],
      defaultProfile: DefaultImage,
    };
  },
  watch: {
    // 💡 서랍이 열릴 때마다 최신 멤버 목록을 가져옵니다.
    async open(isOpen) {
      if (isOpen) {
        await this.fetchMembers();
      }
    }
  },
  methods: {
    toggleMenu() {
      this.open = !this.open;
    },
    emitEditRoomName() {
      this.open = false;
      this.$emit('edit-room-name');
    },
    emitToggleNotification() {
      this.open = false;
      this.$emit('toggle-notification');
    },
    emitLeaveRoom() {
      this.open = false;
      this.$emit('leave-room');
    },

    async openInviteModal() {
      try {
        // 1. 현재 방에 있는 멤버 목록을 가져옵니다. (백엔드에 GET /v1/chat-room/{roomId}/members API가 있다고 가정)
        const members = await api.get(`/v1/chat-room/${this.roomId}/settings/members`);
        const memberUuids = members.map(m => m.uuid);

        // 2. 내 친구 목록을 가져옵니다.
        const friendsRes = await api.get('/v1/friends', { params: { limit: 100 } });
        const allFriends = friendsRes.items || [];

        // 3. 내 친구 중 '이미 방에 있는 사람'은 제외합니다.
        this.inviteableFriends = allFriends.filter(f => !memberUuids.includes(f.uuid));

        if (this.inviteableFriends.length === 0) {
          alert('초대할 수 있는 친구가 없습니다. (모두 이미 방에 있습니다)');
          return;
        }

        // 4. 모달을 엽니다.
        this.showInviteModal = true;
      } catch (e) {
        console.error('초대 목록을 불러오는데 실패했습니다.', e);
      }
    },

    // 💡 추가: 모달에서 '생성/초대' 버튼을 눌렀을 때
    async handleInviteSubmit({ memberUuids }) {
      if (!memberUuids || memberUuids.length === 0) return;

      try {
        // 백엔드 초대 API 호출
        await api.post(`/v1/chat-room/${this.roomId}/settings/invite`, {
          memberUuids: memberUuids
        });

        this.showInviteModal = false;
        this.open = false; // 설정 서랍 닫기
        alert('성공적으로 초대했습니다!');
        // (필요하다면 this.$emit('toast', ...) 로 교체)

      } catch (e) {
        console.error('초대 실패:', e);
        alert('초대에 실패했습니다.');
      }
    },

    async fetchMembers() {
      try {
        // 백엔드의 getChatroomMembers API 호출
        const res = await api.get(`/v1/chat-room/${this.roomId}/settings/members`);
        // axios 응답 구조에 맞춰서 꺼냅니다 (res.data 혹은 res.data.data 등)
        console.log('member: ', res);
        this.members = res.data?.data || res.data || res;
      } catch (e) {
        console.error('대화 상대 목록을 불러오지 못했습니다.', e);
      }
    },
  },
};
</script>

<style scoped>
.room-settings-trigger {
  width: 36px;
  height: 36px;
  background: #f1f5f9;
  border: none;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  transition: background-color 0.18s ease;
}

.room-settings-trigger:hover {
  background: #e2e8f0;
}

.room-settings-trigger svg {
  stroke: #64748b;
  width: 20px;
  height: 20px;
}

.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.42);
  z-index: 9998;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.22s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.settings-drawer {
  position: fixed;
  top: 0;
  right: -360px;
  width: 340px;
  height: 100vh;
  background: #ffffff;
  z-index: 9999;
  box-shadow: -18px 0 50px rgba(38, 78, 126, 0.16);
  display: flex;
  flex-direction: column;
  transition: right 0.26s cubic-bezier(0.4, 0, 0.2, 1);
  border-left: 1px solid #e6eef8;
}

.settings-drawer.is-open {
  right: 0;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 26px 24px 20px;
  background: linear-gradient(135deg, #f3f8ff 0%, #ffffff 100%);
  border-bottom: 1px solid #eef2f7;
}

.drawer-header h3 {
  margin: 0;
  font-size: 22px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.05em;
}

.close-btn {
  width: 36px;
  height: 36px;
  background: #ffffff;
  border: none;
  border-radius: 14px;
  font-size: 16px;
  cursor: pointer;
  color: #64748b;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
}

.drawer-content {
  flex: 1;
  padding: 18px 18px 0;
  overflow-y: auto;
}

.drawer-content::-webkit-scrollbar {
  width: 7px;
}

.drawer-content::-webkit-scrollbar-thumb {
  background: rgba(88, 119, 163, 0.22);
  border-radius: 999px;
}

.menu-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  padding: 14px;
  background: #ffffff;
  border: 1px solid #eef2f7;
  border-radius: 18px;
  cursor: pointer;
  text-align: left;
  transition: all 0.18s ease;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.035);
}

.menu-item:hover {
  transform: translateY(-1px);
  border-color: #d9e6f5;
  box-shadow: 0 12px 28px rgba(74, 144, 226, 0.10);
}

.menu-item .icon {
  width: 38px;
  height: 38px;
  margin-right: 12px;
  border-radius: 14px;
  background: #eef6ff;
  color: #2f80ed;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.menu-item .text {
  font-size: 14px;
  color: #1e293b;
  font-weight: 900;
}

.divider {
  height: 1px;
  border: none;
  background: #eef2f7;
  margin: 18px 0;
}

.members-section {
  padding: 0 0 18px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 13px;
}

.section-header h4 {
  margin: 0;
  font-size: 15px;
  font-weight: 900;
  color: #1e293b;
}

.invite-btn-small {
  height: 32px;
  padding: 0 10px;
  background: #eef6ff;
  border: none;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 900;
  color: #2f80ed;
  cursor: pointer;
}

.invite-btn-small:hover {
  background: #dceeff;
}

.member-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.member-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px;
  border: 1px solid #eef2f7;
  border-radius: 17px;
  background: #ffffff;
}

.member-avatar {
  width: 38px;
  height: 38px;
  border-radius: 14px;
  object-fit: cover;
  background-color: #f1f5f9;
  border: 2px solid #ffffff;
  box-shadow: 0 6px 14px rgba(15, 23, 42, 0.08);
}

.member-name {
  font-size: 14px;
  color: #1e293b;
  font-weight: 900;
}

.me-badge {
  background: #eef6ff;
  color: #2f80ed;
  font-size: 11px;
  font-weight: 900;
  padding: 3px 7px;
  border-radius: 999px;
  margin-left: auto;
}

.drawer-footer {
  padding: 18px;
  border-top: 1px solid #eef2f7;
  background: #ffffff;
}

.leave-btn {
  width: 100%;
  height: 46px;
  border: none;
  border-radius: 16px;
  background: #fff1f2;
  color: #ef4444;
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.18s ease;
}

.leave-btn:hover {
  background: #ffe4e6;
}

:deep(.modal-overlay),
:deep(.modal-container) {
  z-index: 10001 !important;
}
</style>
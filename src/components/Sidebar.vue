<template>
  <aside class="sidebar">
    <div class="sidebar-top">
      <h2 class="logo">Chatalk</h2>

      <MenuDropdown @open-settings="$emit('open-settings')"/>
    </div>

    <!-- 내 프로필 -->
    <div class="my-profile" @click="openMyProfile">
      <img :src="me?.profileUrl || defaultProfile" class="avatar" alt="" />
      <div class="info">
        <div class="name">{{ me?.nickName || '나' }}</div>
        <div class="status">{{ me?.statusMessage || '' }}</div>
      </div>
    </div>

    <!-- 메뉴 버튼 -->
    <div class="menu-buttons">
      <v-btn
          small
          rounded
          :color="currentView === 'friends' ? '#4dabf7' : '#f1f3f5'"
          class="menu-btn"
          @click="$emit('changeView', 'friends')"
      >
        👥 친구
      </v-btn>

      <v-btn
          small
          rounded
          :color="currentView === 'chats' ? '#38d9a9' : '#f1f3f5'"
          class="menu-btn"
          @click="$emit('changeView', 'chats')"
      >
        💬 대화방
      </v-btn>
    </div>

    <div class="notification-box">
      <button
          class="notification-icon-btn"
          :class="{ active: globalNotificationEnabled }"
          :disabled="notificationPermission === 'unsupported'"
          :title="notificationButtonTitle"
          @click="$emit('toggle-global-notification')"
      >
        <v-icon>
          {{ globalNotificationEnabled ? 'mdi-bell-ring' : 'mdi-bell-off-outline' }}
        </v-icon>
      </button>

      <div class="notification-copy">
        <div class="notification-title">
          {{ globalNotificationEnabled ? '전체 알림 켜짐' : '전체 알림 꺼짐' }}
        </div>
        <p class="notification-status">{{ notificationStatusText }}</p>
      </div>
    </div>

    <p v-if="notificationPermission === 'denied'" class="notification-guide">
      브라우저에서 알림이 차단되어 있어요. 주소창 왼쪽 사이트 권한에서 알림을 허용해 주세요.
    </p>


    <!-- 대화방 헤더 -->
    <div v-if="currentView === 'chats'" class="chat-header">
      <div class="chat-header-title">대화방 목록</div>
      <button class="chat-create-btn" @click="openCreateGroupModal">+</button>
    </div>



    <!-- 리스트 -->
    <div class="list-container">
      <FriendList
          v-if="currentView === 'friends'"
          :friends="friends"
          @open-chat="$emit('open-chat', $event)"
          @open-profile="openProfile"
          @remove-friend="handleRemoveFriend"
      />

      <ChatList
          v-else-if="currentView === 'chats'"
          ref="chatList"
          :active-room-id="$route.params.roomId"
          @open-chat="$emit('open-chat', $event)"
      />
    </div>


    <!-- 그룹 채팅 생성 모달 -->
    <GroupChatCreateModal
        v-if="showGroupCreateModal"
        :friends="friends"
        :loading="isCreatingGroupChat"
        @close="closeCreateGroupModal"
        @submit="handleCreateGroupChat"
    />

    <!-- 프로필 모달 -->
    <ProfileModal
        v-if="selectedProfile"
        :user="selectedProfile"
        :is-me="selectedProfile?.me || selectedProfile?.isMe"
        @close="closeProfile"
        @update-profile="handleUpdateProfile"
        @open-settings="$emit('open-settings')"
    />
  </aside>
</template>

<script>
import ChatList from '@/components/sidebar/ChatList.vue';
import FriendList from '@/components/sidebar/FriendList.vue';
import ProfileModal from '@/components/sidebar/ProfileModal.vue';
import GroupChatCreateModal from '@/components/sidebar/GroupChatCreateModal.vue';
import defaultProfile from '@/assets/default_image.png';
import api from '@/plugins/axios.js';
import { getFriends } from '@/assets/js/friend.js';
import MenuDropdown from '@/components/MenuDropdown.vue';
import {getUserProfileByUuid} from "@/assets/js/profile.js";

export default {
  name: 'Sidebar',

  emits: [
    'changeView',
    'open-chat',
    'group-room-created',
    'enable-browser-notification',
    'toggle-global-notification',
    'open-settings',
    'toast'
  ],

  components: {
    ChatList,
    FriendList,
    ProfileModal,
    GroupChatCreateModal,
    MenuDropdown
  },

  props: {
    currentView: {
      type: String,
      default: 'friends'
    },
    chats: {
      type: Array,
      default: () => []
    },
    me: {
      type: Object,
      default: () => ({})
    },
    notificationPermission:{
      type: String,
      default: 'unsupported'
    },
    globalNotificationEnabled: {
      type: Boolean,
      default: true
    }
  },
  data() {
    return {
      selectedProfile: null,
      defaultProfile,

      // 친구 목록 source of truth
      friends: [],
      nextFriendCursor: null,
      hasNextFriends: false,
      loadingFriends: false,

      // 그룹 채팅 생성 모달
      showGroupCreateModal: false,
      isCreatingGroupChat: false
    };
  },
  async mounted() {
    await this.loadFriends();
  },
  computed: {
    notificationStatusText() {
      if (!this.globalNotificationEnabled) {
        return '새 메시지 알림을 받지 않습니다.';
      }

      switch (this.notificationPermission) {
        case 'granted':
          return '새 메시지가 오면 브라우저 알림을 표시합니다.';
        case 'denied':
          return '브라우저 권한이 차단되어 알림을 표시할 수 없습니다.';
        case 'default':
          return '클릭하면 브라우저 알림 권한을 요청합니다.';
        default:
          return '이 브라우저는 알림을 지원하지 않습니다.';
      }
    },

    notificationButtonTitle() {
      if (this.notificationPermission === 'unsupported') {
        return '이 브라우저는 알림을 지원하지 않습니다.';
      }

      return this.globalNotificationEnabled ? '전체 알림 끄기' : '전체 알림 켜기';
    }
  },
  methods: {
    async loadFriends() {
      try {
        this.loadingFriends = true;

        const {items, next, hasNext} = await getFriends({limit: 50});

        this.friends = items;
        this.nextFriendCursor = next;
        this.hasNextFriends = hasNext;

        console.log('friends loaded:', this.friends);
      } catch (e) {
        console.error('친구 목록 조회 실패', e);
        this.$emit('toast', '친구 목록을 불러오지 못했어요');
      } finally {
        this.loadingFriends = false;
      }
    },

    openCreateGroupModal() {
      console.log('sidebar friends:', this.friends);
      this.showGroupCreateModal = true;
    },

    closeCreateGroupModal() {
      this.showGroupCreateModal = false;
    },

    async handleCreateGroupChat({title, memberUuids}) {
      try {
        this.isCreatingGroupChat = true;

        const res = await api.post('/v1/chat-room/group', {
          title,
          memberUuids
        });

        this.showGroupCreateModal = false;

        // axios wrapper 형태 대응
        const roomId = res?.data?.roomId ?? res?.roomId;

        this.$emit('group-room-created', roomId);
        this.$emit('toast', '그룹 채팅방이 생성되었어요');
      } catch (e) {
        console.error('그룹 채팅방 생성 실패', e);
        this.$emit(
            'toast',
            e?.response?.data?.message ?? '그룹 채팅방 생성에 실패했어요'
        );
      } finally {
        this.isCreatingGroupChat = false;
      }
    },

    async addFriend(user) {
      try {
        await api.post('/v1/friends/register', {targetUserId: user.userId});
        this.$emit('toast', `${user.name} 님을 친구로 추가했어요`);
        this.searchKeyword = '';

        // 친구 추가 후 목록 재조회
        await this.loadFriends();
      } catch (e) {
        console.error(e);
        this.$emit('toast', '친구 추가에 실패했어요 🥲');
      }
    },

    async openProfile(user) {
      try {
        const userUuid = user?.uuid;

        if (!userUuid) {
          this.$emit('toast', '사용자 정보를 찾을 수 없어요');
          return;
        }

        const profile = await getUserProfileByUuid(userUuid);

        console.log('profile:', profile);

        this.selectedProfile = {
          ...profile,
          isMe: profile.me ?? false
        };
      } catch (e) {
        console.error('프로필 조회 실패', e);
        this.$emit('toast', '프로필을 불러오지 못했어요');
      }
    },

    async openMyProfile() {
      try {
        const user = await api.get('/v1/users/me/profile/detail');
        this.selectedProfile = {...user, isMe: true};
      } catch (e) {
        console.error('내 프로필 조회 실패', e);
        this.$emit('toast', '내 프로필을 불러오지 못했어요');
      }
    },

    closeProfile() {
      this.selectedProfile = null;
    },

    async handleUpdateProfile({name, message, file}) {
      try {
        if (this.me.nickName !== name || this.me.statusMessage !== message) {
          const profile = {
            name,
            message
          };

          const res = await api.post('/v1/users/me/profile', profile);

          this.me.nickName = res.nickName;
          this.me.statusMessage = res.message;

          if (this.selectedProfile) {
            this.selectedProfile.nickName = res.nickName;
            this.selectedProfile.message = res.message;
          }
        }

        if (file instanceof File) {
          const formData = new FormData();
          formData.append('file', file);

          const imageRes = await api.post('/v1/users/me/profile/image', formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          });

          this.me.profileUrl = imageRes.profileUrl;

          if (this.selectedProfile) {
            this.selectedProfile.profileUrl = imageRes.profileUrl;
          }
        }
      } catch (err) {
        console.error('프로필 수정 실패', err);
        this.$emit('toast', '프로필 수정에 실패했어요');
      }
    },

    updateSidebarRoomTitle(payload) {
      if (this.$refs.chatList) {
        this.$refs.chatList.updateRoomTitleLocally(payload);
      }
    },
    updateSidebarRoomMuted(payload) {
      if (this.$refs.chatList) {
        // 자식 컴포넌트인 ChatList의 메서드를 호출합니다.
        this.$refs.chatList.updateRoomMutedLocally(payload);
      }
    },

    async handleRemoveFriend(friendId) {
      console.log('remove friend:', friendId);
      // 필요하면 여기서 친구 삭제 API 호출 후 loadFriends() 다시 호출
      // await api.delete(...)
      // await this.loadFriends();
    }
  }
};
</script>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  width: 320px;
  min-width: 320px;
  height: 100vh;
  border-right: 1px solid #e6eef8;
  background: linear-gradient(180deg, #f8fbff 0%, #ffffff 100%);
  color: #1e293b;
  overflow: hidden;
}

.sidebar-top {
  height: 72px;
  padding: 0 14px 0 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.logo {
  margin: 0;
  font-size: 27px;
  font-weight: 900;
  color: #2f80ed;
  letter-spacing: -0.06em;
}

.my-profile {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 14px 14px;
  padding: 14px;
  cursor: pointer;
  border: 1px solid #e4efff;
  border-radius: 22px;
  background: linear-gradient(135deg, #f3f8ff, #ffffff);
  box-shadow: 0 10px 28px rgba(74, 144, 226, 0.08);
  transition: all 0.18s ease;
}

.my-profile:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 32px rgba(74, 144, 226, 0.13);
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 16px;
  object-fit: cover;
  border: 3px solid #ffffff;
  box-shadow: 0 8px 18px rgba(74, 144, 226, 0.18);
  flex-shrink: 0;
}

.info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.name {
  font-size: 15px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.03em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 0 14px;
  margin-bottom: 12px;
}

.menu-btn {
  min-width: 0 !important;
  height: 42px !important;
  border-radius: 16px !important;
  font-size: 13px !important;
  font-weight: 900 !important;
  box-shadow: none !important;
}

.notification-box {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 0 14px 12px;
  padding: 12px;
  background: #ffffff;
  border: 1px solid #e6eef8;
  border-radius: 20px;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.04);
}

.notification-icon-btn {
  width: 42px;
  height: 42px;
  border: none;
  border-radius: 15px;
  background: #eef2f7;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.18s ease;
  flex-shrink: 0;
}

.notification-icon-btn.active {
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%);
  color: #ffffff;
  box-shadow: 0 10px 20px rgba(74, 144, 226, 0.22);
}

.notification-icon-btn:hover:not(:disabled) {
  transform: translateY(-1px);
}

.notification-icon-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.notification-copy {
  min-width: 0;
}

.notification-title {
  font-size: 13px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.03em;
}

.notification-status {
  margin: 4px 0 0;
  font-size: 11px;
  color: #64748b;
  line-height: 1.35;
}

.notification-guide {
  margin: -4px 16px 12px;
  padding: 9px 11px;
  border-radius: 14px;
  background: #fff7ed;
  color: #c2410c;
  font-size: 11px;
  line-height: 1.45;
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 16px 12px;
}

.chat-header-title {
  font-size: 16px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.03em;
}

.chat-create-btn {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 13px;
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%);
  color: white;
  font-size: 20px;
  font-weight: 900;
  cursor: pointer;
  line-height: 1;
  box-shadow: 0 8px 18px rgba(74, 144, 226, 0.22);
}

.list-container {
  flex: 1;
  overflow-y: auto;
  padding: 0 8px 12px;
}

.list-container::-webkit-scrollbar {
  width: 7px;
}

.list-container::-webkit-scrollbar-thumb {
  background: rgba(88, 119, 163, 0.22);
  border-radius: 999px;
}

.list-container::-webkit-scrollbar-track {
  background: transparent;
}
</style>
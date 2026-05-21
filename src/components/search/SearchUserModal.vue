<template>
  <transition name="modal-fade">
    <div v-if="modelValue" class="modal-overlay" @click.self="close">
      <div class="modal-window">
        <div class="modal-header">
          <div>
            <h3>친구 찾기</h3>
            <p>친구코드를 입력해서 사용자를 찾을 수 있어요.</p>
          </div>

          <button class="close-btn" @click="close">✕</button>
        </div>

        <div class="modal-body">
          <div class="search-guide">
            <span class="guide-dot"></span>
            <span>예: CTK-A8F3K92Q</span>
          </div>

          <div class="search-input-wrapper">
            <input
                v-model.trim="keyword"
                type="text"
                placeholder="친구코드를 입력하세요"
                @keyup.enter="handleSearch"
            />

            <button class="search-btn" :disabled="loading" @click="handleSearch">
              {{ loading ? '검색 중' : '검색' }}
            </button>
          </div>

          <div class="search-results">
            <div v-if="loading" class="status-text">검색 중...</div>

            <div v-else-if="hasSearched && results.length === 0" class="status-text">
              검색 결과가 없습니다.
            </div>

            <div v-else class="result-list">
              <div v-for="user in normalizedResults" :key="user.uuid" class="user-card">
                <img :src="user.profileUrl || defaultProfile" class="avatar" alt="profile" />

                <div class="user-info">
                  <div class="name-row">
                    <span class="name">{{ user.name || '이름 없음' }}</span>
                    <span v-if="user.isMe" class="me-badge">나</span>
                  </div>

                  <div class="friend-code">
                    {{ user.friendCode || '친구코드 없음' }}
                  </div>
                </div>

                <button
                    class="add-btn"
                    :disabled="isAddDisabled(user)"
                    @click="handleAddFriend(user.uuid)"
                >
                  {{ addButtonText(user) }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import defaultProfile from '@/assets/default_image.png';
import { searchUserByKeyword } from '@/assets/js/search.js';
import { requestFriend } from '@/assets/js/friend.js';

export default {
  name: 'SearchUserModal',
  props: {
    modelValue: Boolean
  },
  emits: ['update:modelValue', 'toast', 'friend-added'],
  data() {
    return {
      defaultProfile,
      keyword: '',
      results: [],
      loading: false,
      hasSearched: false,
      requestingId: null,
      addedUserUuids: []
    };
  },
  computed: {
    normalizedResults() {
      return this.results.map((user) => {
        const isFriend = user.isFriend ?? user.friend ?? false;
        const isMe = user.isMe ?? user.me ?? false;

        return {
          uuid: user.uuid,
          name: user.name ?? user.nickName ?? user.nickname ?? '',
          friendCode: user.friendCode ?? user.friend_code ?? '',
          profileUrl:
              user.profileUrl ??
              user.profileImageUrl ??
              user.imageUrl ??
              null,
          isFriend,
          isMe
        };
      });
    }
  },
  methods: {
    close() {
      this.$emit('update:modelValue', false);
      this.keyword = '';
      this.results = [];
      this.hasSearched = false;
      this.addedUserUuids = [];
      this.requestingId = null;
    },

    async handleSearch() {
      const keyword = this.keyword.trim();

      if (!keyword) {
        alert('친구코드를 입력해주세요.');
        return;
      }

      this.loading = true;
      this.hasSearched = true;

      try {
        this.results = await searchUserByKeyword({ keyword });
      } catch (error) {
        console.error('검색 실패:', error);

        const message =
            error?.response?.data?.message ||
            error?.message ||
            '사용자를 검색하는 데 실패했습니다.';

        this.results = [];
        this.$emit('toast', { title: '오류', preview: message });
      } finally {
        this.loading = false;
      }
    },

    isAddDisabled(user) {
      return (
          this.requestingId === user.uuid ||
          this.addedUserUuids.includes(user.uuid) ||
          user.isFriend ||
          user.isMe
      );
    },

    addButtonText(user) {
      if (user.isMe) {
        return '본인';
      }

      if (this.addedUserUuids.includes(user.uuid)) {
        return '추가됨';
      }

      if (user.isFriend) {
        return '이미 친구';
      }

      if (this.requestingId === user.uuid) {
        return '처리 중';
      }

      return '추가';
    },

    async handleAddFriend(targetUserUuid) {
      if (this.requestingId) return;

      this.requestingId = targetUserUuid;

      try {
        await requestFriend({ targetUserId: targetUserUuid });

        this.addedUserUuids.push(targetUserUuid);

        this.results = this.results.map((user) => {
          if (user.uuid !== targetUserUuid) {
            return user;
          }

          return {
            ...user,
            isFriend: true,
            friend: true
          };
        });

        this.$emit('toast', {
          title: '친구 추가',
          preview: '친구로 추가했습니다.'
        });

        this.$emit('friend-added');
      } catch (error) {
        console.error('친구 추가 실패:', error);

        const message =
            error?.response?.data?.message ||
            error?.message ||
            '친구 추가에 실패했습니다.';

        this.$emit('toast', { title: '오류', preview: message });
      } finally {
        this.requestingId = null;
      }
    }
  }
};
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
}

.modal-window {
  width: 420px;
  max-width: calc(100vw - 32px);
  background: #ffffff;
  border-radius: 24px;
  overflow: hidden;
  border: 1px solid #e6eef8;
  box-shadow: 0 24px 60px rgba(38, 78, 126, 0.18);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 24px 16px;
  border-bottom: 1px solid #eef2f7;
}

.modal-header h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.04em;
}

.modal-header p {
  margin: 6px 0 0;
  font-size: 13px;
  color: #7b8794;
}

.close-btn {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 12px;
  background: #f8fafc;
  color: #64748b;
  cursor: pointer;
  font-size: 16px;
}

.close-btn:hover {
  background: #eef6ff;
  color: #2f80ed;
}

.modal-body {
  padding: 20px 24px 24px;
}

.search-guide {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  padding: 10px 12px;
  border-radius: 14px;
  background: #f8fbff;
  color: #64748b;
  font-size: 12px;
}

.guide-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #4a90e2;
}

.search-input-wrapper {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}

.search-input-wrapper input {
  flex: 1;
  height: 48px;
  padding: 0 15px;
  border: 1px solid #d9e6f5;
  border-radius: 16px;
  outline: none;
  background: #ffffff;
  color: #1e293b;
  font-size: 14px;
  box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.03);
}

.search-input-wrapper input:focus {
  border-color: #7fb2f4;
  box-shadow: 0 0 0 4px rgba(127, 178, 244, 0.16);
}

.search-btn {
  width: 78px;
  height: 48px;
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%);
  color: white;
  border: none;
  border-radius: 16px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 900;
  box-shadow: 0 10px 20px rgba(74, 144, 226, 0.22);
}

.search-btn:disabled {
  opacity: 0.6;
  cursor: default;
  box-shadow: none;
}

.search-results {
  min-height: 190px;
  max-height: 320px;
  overflow-y: auto;
}

.status-text {
  text-align: center;
  color: #94a3b8;
  padding-top: 58px;
  font-size: 14px;
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.user-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #eef2f7;
  border-radius: 18px;
  background: #ffffff;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.04);
}

.avatar {
  width: 44px;
  height: 44px;
  border-radius: 16px;
  object-fit: cover;
  flex-shrink: 0;
}

.user-info {
  flex: 1;
  min-width: 0;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.name {
  font-size: 14px;
  font-weight: 900;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.me-badge {
  padding: 2px 7px;
  border-radius: 999px;
  background: #eef6ff;
  color: #2f80ed;
  font-size: 10px;
  font-weight: 900;
}

.friend-code {
  margin-top: 4px;
  font-size: 12px;
  color: #94a3b8;
}

.add-btn {
  min-width: 64px;
  height: 34px;
  padding: 0 12px;
  border: none;
  border-radius: 12px;
  background: #eef6ff;
  color: #2f80ed;
  font-size: 12px;
  font-weight: 900;
  cursor: pointer;
}

.add-btn:hover:not(:disabled) {
  background: #dceeff;
}

.add-btn:disabled {
  background: #f1f5f9;
  color: #94a3b8;
  cursor: default;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.16s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
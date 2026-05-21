<template>
  <section class="friend-list">
    <div class="header-row">
      <div>
        <p class="section-title">친구</p>
        <span class="section-desc">{{ friends.length }}명</span>
      </div>

      <button class="add-friend-btn" @click="isSearchModalOpen = true">
        <v-icon size="17">mdi-account-search</v-icon>
        찾기
      </button>
    </div>

    <SearchUserModal
        v-model="isSearchModalOpen"
        @toast="$emit('toast', $event)"
        @friend-added="refreshFriends"
    />

    <div v-if="loading" class="loading">친구 목록을 불러오는 중...</div>

    <div v-else-if="friends.length > 0" class="friends">
      <FriendCard
          v-for="friend in friends"
          :key="friend.uuid"
          :friend="friend"
          @remove="onRemoveFriend"
          @open-profile="$emit('open-profile', $event)"
      />
    </div>

    <div v-else class="empty">
      <div class="empty-icon">👥</div>
      <p>아직 친구가 없습니다.</p>
      <span>친구코드로 친구를 찾아보세요.</span>
    </div>

    <button
        v-if="hasNext"
        class="more-btn"
        :disabled="loadingMore"
        @click="loadMore"
    >
      {{ loadingMore ? '불러오는 중...' : '더 보기' }}
    </button>
  </section>
</template>

<script>
import { getFriends } from '@/assets/js/friend.js';
import FriendCard from './FriendCard.vue';
import SearchUserModal from '@/components/search/SearchUserModal.vue';

export default {
  name: 'FriendList',
  components: { FriendCard, SearchUserModal },
  emits: ['toast', 'open-chat', 'open-profile'],
  data() {
    return {
      friends: [],
      next: null,
      hasNext: false,
      loading: false,
      loadingMore: false,
      isSearchModalOpen: false
    };
  },
  async mounted() {
    await this.loadFriends();
  },
  methods: {
    async refreshFriends() {
      this.next = null;
      await this.loadFriends();
    },

    async loadFriends() {
      this.loading = true;

      try {
        const { items, next, hasNext } = await getFriends({ limit: 50 });
        this.friends = items;
        this.next = next;
        this.hasNext = hasNext;
      } catch (e) {
        console.error(e);
        this.$emit('toast', '친구 목록을 불러오지 못했어요.');
      } finally {
        this.loading = false;
      }
    },

    async loadMore() {
      if (!this.hasNext || this.loadingMore) return;

      this.loadingMore = true;

      try {
        const { items, next, hasNext } = await getFriends({
          cursor: this.next,
          limit: 50
        });

        this.friends.push(...items);
        this.next = next;
        this.hasNext = hasNext;
      } catch (e) {
        console.error(e);
        this.$emit('toast', '친구를 더 불러오지 못했어요.');
      } finally {
        this.loadingMore = false;
      }
    },

    onRemoveFriend(id) {
      this.friends = this.friends.filter(f => f.uuid !== id);
    }
  }
};
</script>

<style scoped>
.friend-list {
  padding: 4px 6px 12px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 4px 12px;
}

.section-title {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.04em;
}

.section-desc {
  display: inline-block;
  margin-top: 3px;
  font-size: 12px;
  color: #94a3b8;
  font-weight: 700;
}

.add-friend-btn {
  height: 36px;
  padding: 0 12px;
  border: none;
  border-radius: 14px;
  background: #eef6ff;
  color: #2f80ed;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 5px;
}

.add-friend-btn:hover {
  background: #dceeff;
}

.friends {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.loading {
  padding: 32px 0;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
}

.empty {
  margin: 24px 8px;
  padding: 28px 18px;
  text-align: center;
  border: 1px dashed #d9e6f5;
  border-radius: 22px;
  background: #ffffff;
}

.empty-icon {
  font-size: 30px;
  margin-bottom: 8px;
}

.empty p {
  margin: 0;
  font-size: 14px;
  font-weight: 900;
  color: #334155;
}

.empty span {
  display: block;
  margin-top: 6px;
  font-size: 12px;
  color: #94a3b8;
}

.more-btn {
  width: calc(100% - 16px);
  height: 40px;
  margin: 12px 8px 0;
  border: none;
  border-radius: 15px;
  background: #f1f5f9;
  color: #334155;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
}

.more-btn:hover:not(:disabled) {
  background: #e2e8f0;
}
</style>
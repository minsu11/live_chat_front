<template>
  <div class="list-container">
    <p class="list-title">대화방 목록</p>

    <ul v-if="items.length > 0" class="list-ul">
      <li v-for="c in items" :key="c.id" class="list-li">
        <RoomCard
            :room="c"
            @open-chat="payload => $emit('open-chat', { item: payload, type: 'chat' })"
        />
      </li>
    </ul>

    <p v-else class="empty-text">대화방이 없습니다 🐰</p>

    <div v-if="loading" class="loading">로딩 중...</div>

    <button v-if="!loading && hasNext" class="more-btn" @click="loadMore">더 보기</button>

    <div ref="sentinel" style="height:1px;"></div>
  </div>
</template>

<script>
import RoomCard from '@/components/sidebar/RoomCard.vue';
import defaultProfile from '@/assets/default_image.png';
import { fetchChats } from '@/assets/js/chats.js';
import { connectWebSocket, registerSubscription } from '@/services/ws-client.js';

function formatTime(isoOrLocalDateTime) {
  try {
    if (!isoOrLocalDateTime) return '';
    const d = new Date(isoOrLocalDateTime);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString();
  } catch {
    return '';
  }
}

function toMillis(value) {
  if (!value) return 0;
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export default {
  name: 'ChatList',
  components: { RoomCard },
  emits: ['open-chat'],
  props: {
    pageSize: { type: Number, default: 2 },
    activeRoomId: { type: [Number, String], default: null },
  },
  data() {
    return {
      defaultProfile,
      items: [],
      cursor: null,
      loading: false,
      observer: null,
      error: null,

      summarySubscription: null,
      chatListUpsertSubscription: null,
      refreshTimer: null,
    };
  },
  computed: {
    hasNext() {
      return !!this.cursor;
    },
  },
  watch: {
    activeRoomId: {
      immediate: true,
      handler(newRoomId) {
        if (newRoomId == null) return;

        const normalizedRoomId = String(newRoomId);
        const index = this.items.findIndex(item => String(item.id) === normalizedRoomId);

        if (index === -1) return;

        const target = this.items[index];

        if ((target.unreadCount ?? 0) === 0) return;

        this.upsertRoom({
          ...target,
          unreadCount: 0,
        });
      }
    }
  },
  async mounted() {
    this.observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && this.hasNext && !this.loading) {
        this.loadMore();
      }
    });

    this.observer.observe(this.$refs.sentinel);

    await this.loadInitial();
    await this.subscribeChatListEvents();
  },
  beforeUnmount() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    this.unsubscribeSafe(this.summarySubscription);
    this.summarySubscription = null;

    this.unsubscribeSafe(this.chatListUpsertSubscription);
    this.chatListUpsertSubscription = null;

    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  },
  methods: {
    unsubscribeSafe(subscription) {
      if (!subscription) return;

      if (typeof subscription.unsubscribe === 'function') {
        subscription.unsubscribe();
        return;
      }

      if (typeof subscription === 'function') {
        subscription();
      }
    },

    mapRoom(it) {
      return {
        id: it.roomId ?? it.chatRoomId ?? it.id,
        title: it.name ?? it.roomName ?? it.title ?? it.displayName ?? '채팅방',
        unreadCount: it.unreadCount ?? 0,
        profile: it.profileUrl ?? it.profile ?? null,
        lastMessageAt: it.lastMessageAt ?? null,
        orderAt: it.orderAt ?? it.lastMessageAt ?? null,
        lastMessageAtDisplay: formatTime(it.lastMessageAt),
        lastMessagePreview:
            it.lastMessagePreview
            ?? it.preview
            ?? it.lastPreview
            ?? it.lastMessage
            ?? null,
        raw: it,
        muted: it.muted ?? false,
      };
    },

    compareRoomsDesc(a, b) {
      const aOrder = toMillis(a.orderAt ?? a.lastMessageAt);
      const bOrder = toMillis(b.orderAt ?? b.lastMessageAt);

      if (aOrder !== bOrder) {
        return bOrder - aOrder;
      }

      return Number(b.id ?? 0) - Number(a.id ?? 0);
    },

    sortItems(items) {
      return [...items].sort(this.compareRoomsDesc);
    },

    upsertRoom(nextRoom) {
      const roomId = String(nextRoom.id);
      const index = this.items.findIndex((item) => String(item.id) === roomId);

      let merged = nextRoom;

      if (index >= 0) {
        const existing = this.items[index];
        merged = {
          ...existing,
          ...nextRoom,
          id: existing.id,
        };
      }

      const filtered = this.items.filter((item) => String(item.id) !== roomId);
      filtered.push(merged);

      this.items = this.sortItems(filtered);
    },

    async loadInitial() {
      this.loading = true;
      this.error = null;

      try {
        const {items, next} = await fetchChats({
          limit: this.pageSize,
          cursor: null,
        });

        this.items = this.sortItems(items.map(this.mapRoom));
        this.cursor = next;

        if (!this.hasNext && this.observer) {
          this.observer.unobserve(this.$refs.sentinel);
        }
      } catch (e) {
        this.error = e;
        console.error(e);
      } finally {
        this.loading = false;
      }
    },

    async loadMore() {
      if (!this.hasNext || this.loading) return;

      this.loading = true;
      this.error = null;

      try {
        const {items, next} = await fetchChats({
          limit: this.pageSize,
          cursor: this.cursor,
        });

        const mapped = items.map(this.mapRoom);

        const mergedMap = new Map(this.items.map(item => [String(item.id), item]));
        mapped.forEach(item => {
          mergedMap.set(String(item.id), {
            ...(mergedMap.get(String(item.id)) ?? {}),
            ...item,
          });
        });

        this.items = this.sortItems([...mergedMap.values()]);
        this.cursor = next;

        if (!this.hasNext && this.observer) {
          this.observer.unobserve(this.$refs.sentinel);
        }
      } catch (e) {
        this.error = e;
        console.error(e);
      } finally {
        this.loading = false;
      }
    },

    async subscribeChatListEvents() {
      try {
        await connectWebSocket();

        if (!this.chatListUpsertSubscription) {
          const chatListDestination = `/user/api/sub/chat-list`;
          this.chatListUpsertSubscription = await registerSubscription(
              chatListDestination,
              (event) => {
            this.applyChatListUpsertEvent(event);
          },
              {key: 'chat-list', replace: true },
          );

          if (this.chatListUpsertSubscription) {
            console.log('chat-list upsert 구독 완료:', chatListDestination);
          }
        }
      } catch (e) {
        console.error('chat list 이벤트 구독 실패', e);
      }
    },

    applyChatListUpsertEvent(event) {
      if (!event?.roomId) return;
      const normalizedRoomId = String(event.roomId);
      const existing = this.items.find(item => String(item.id) === normalizedRoomId);

      const isActiveRoom =
          this.activeRoomId != null && String(this.activeRoomId) === normalizedRoomId;

      const updated = {
        id: event.roomId,
        title: event.displayName ?? existing?.title ?? '채팅방',
        unreadCount: isActiveRoom ? 0 : (event.unreadCount ?? existing?.unreadCount ?? 0),
        profile: event.profileUrl ?? existing?.profile ?? null,
        lastMessageAt: event.lastMessageAt ?? existing?.lastMessageAt ?? null,
        orderAt: event.orderAt ?? event.lastMessageAt ?? existing?.orderAt ?? existing?.lastMessageAt ?? null,
        lastMessageAtDisplay: formatTime(event.lastMessageAt ?? existing?.lastMessageAt),
        lastMessagePreview:
            event.lastMessagePreview
            ?? event.preview
            ?? existing?.lastMessagePreview
            ?? null,
        raw: {
          ...(existing?.raw ?? {}),
          ...event,
        },
      };

      this.upsertRoom(updated);
    },

    // 🎯 부모로부터 호출받아 목록의 방 이름을 즉시 변경하는 메서드
    updateRoomTitleLocally({ roomId, newTitle }) {
      // 현재 가지고 있는 대화방 목록(items)에서 해당 방을 찾습니다.
      const targetIndex = this.items.findIndex(r => String(r.id) === String(roomId));

      if (targetIndex !== -1) {
        // Vue가 확실하게 변화를 감지하도록 배열 요소를 통째로 교체합니다.
        this.items[targetIndex] = {
          ...this.items[targetIndex],
          title: newTitle
        };

        console.log(`사이드바 방 이름 변경 완료: ${newTitle}`); // 💡 콘솔에 이게 찍히면 성공!
      }
    },

    updateRoomMutedLocally({ roomId, isMuted }) {
      const targetIndex = this.items.findIndex(r => String(r.id) === String(roomId));

      if (targetIndex !== -1) {
        // Vue 반응성을 위해 통째로 교체
        this.items[targetIndex] = {
          ...this.items[targetIndex],
          muted: isMuted
        };
        console.log(`[ChatList] ${roomId}번 방 알림 상태 ${isMuted}로 동기화 완료!`);
      }
    },


  },
};
</script>

<style scoped>
.list-container {
  padding: 4px 6px 12px;
}

.list-title {
  margin: 0;
  padding: 4px 4px 12px;
  font-size: 18px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.04em;
}

.list-ul {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.list-li {
  padding: 0;
  margin: 0;
}

.empty-text {
  margin: 24px 8px;
  padding: 28px 18px;
  text-align: center;
  border: 1px dashed #d9e6f5;
  border-radius: 22px;
  background: #ffffff;
  color: #94a3b8;
  font-size: 13px;
}

.loading {
  padding: 18px 0;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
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

.more-btn:hover {
  background: #e2e8f0;
}
</style>
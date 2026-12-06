<template>
  <div class="room-card" @click="$emit('open-chat', room)">
    <img :src="room.profile || defaultProfile" class="avatar" />

    <div class="info">
      <div class="top">
        <span class="title">{{ room.title }}</span>
        <span v-if="room.muted" class="mute-icon">
          <v-icon size="14">mdi-bell-off-outline</v-icon>
        </span>
      </div>

      <div class="bottom">
        <span class="preview">
          {{ room.lastMessagePreview || '아직 메시지가 없습니다.' }}
        </span>
        <span class="time" v-if="room.lastMessageAtDisplay">
          {{ shortTime(room.lastMessageAtDisplay) }}
        </span>
      </div>
    </div>

    <div v-if="room.unreadCount > 0" class="unread-count">
      {{ room.unreadCount }}
    </div>
  </div>
</template>

<script>
import defaultProfile from '@/assets/default_image.png';

export default {
  name: 'RoomCard',
  props: {
    room: { type: Object, required: true }
  },
  emits: ['open-chat'],
  data() {
    return { defaultProfile };
  },
  methods: {
    shortTime(value) {
      if (!value) return '';

      if (String(value).includes('오전') || String(value).includes('오후')) {
        return String(value).split(' ').slice(-1)[0];
      }

      return String(value);
    }
  }
};
</script>

<style scoped>
.room-card {
  position: relative;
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

.room-card:hover {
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

.top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.title {
  font-size: 14px;
  font-weight: 900;
  color: #1e293b;
  letter-spacing: -0.03em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mute-icon {
  display: inline-flex;
  color: #94a3b8;
  flex-shrink: 0;
}

.bottom {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  min-width: 0;
}

.preview {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: #94a3b8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.time {
  font-size: 11px;
  color: #b0bac8;
  flex-shrink: 0;
}

.unread-count {
  min-width: 22px;
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  background: #ef4444;
  color: #ffffff;
  font-size: 11px;
  font-weight: 900;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 7px 14px rgba(239, 68, 68, 0.22);
}
</style>
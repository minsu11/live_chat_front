<template>
  <div class="menu-button">
    <v-menu offset-y>
      <template #activator="{ props }">
        <button class="menu-trigger" v-bind="props">
          <v-icon size="21">mdi-dots-vertical</v-icon>
        </button>
      </template>

      <v-list class="menu-list">
        <v-list-item @click="$emit('open-settings')">
          <template #prepend>
            <v-icon size="18">mdi-cog-outline</v-icon>
          </template>
          <v-list-item-title>환경설정</v-list-item-title>
        </v-list-item>

        <v-list-item @click="logout">
          <template #prepend>
            <v-icon size="18">mdi-logout</v-icon>
          </template>
          <v-list-item-title>로그아웃</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-menu>
  </div>
</template>

<script>
export default {
  name: 'MenuDropdown',
  emits: ['open-settings'],
  methods: {
    logout() {
      alert('로그아웃되었습니다.');
      this.$router.push('/login');
    }
  }
};
</script>

<style scoped>
.menu-button {
  position: relative;
  flex-shrink: 0;
}

.menu-trigger {
  width: 38px;
  height: 38px;
  border: 1px solid #e6eef8;
  border-radius: 15px;
  background: #ffffff;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
  transition: all 0.18s ease;
}

.menu-trigger:hover {
  background: #eef6ff;
  color: #2f80ed;
  transform: translateY(-1px);
}

.menu-list {
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid #e6eef8;
  box-shadow: 0 16px 36px rgba(15, 23, 42, 0.12);
}
</style>
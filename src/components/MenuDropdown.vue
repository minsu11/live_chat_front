<template>
  <div class="menu-button">
    <v-menu offset-y>
      <template #activator="{ props }">
        <v-btn icon v-bind="props" class="menu-trigger">
          <v-icon>mdi-dots-vertical</v-icon>
        </v-btn>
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
  position: absolute;
  top: 10px;
  right: 20px;
  z-index: 50;
}

.menu-trigger {
  margin: 10px;
  background: #ffffff !important;
  border: 1px solid #e6eef8;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
}

.menu-list {
  border-radius: 16px;
  overflow: hidden;
}
</style>
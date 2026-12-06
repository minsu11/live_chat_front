<template>
  <div class="panel">
    <header class="header chat-header-fixed">
      <div class="header-left-content">
        <div class="title">{{ roomTitle }}</div>

        <ChatRoomSettingsMenu
            v-if="roomId"
            :room-id="roomId"
            :notification-enabled="roomNotificationEnabled"
            @edit-room-name="openEditRoomNameModal"
            @toggle-notification="toggleRoomNotification"
            @leave-room="openLeaveRoomModal"
        />

        <button
            v-if="roomId"
            type="button"
            class="message-search-open"
            @click="openMessageSearch"
        >
          검색
        </button>
      </div>

      <div class="header-right-content">
        <button class="icon close-room-btn" @click="$router.push({ name: 'homeEmpty' })">
          ✕
        </button>
      </div>
    </header>

    <EditRoomNameModal
        v-model="editRoomNameModalOpen"
        :room-id="roomId"
        :initial-room-name="roomTitle"
        @saved="handleRoomNameSaved"
    />

    <LeaveRoomConfirmModal
        v-model="leaveRoomModalOpen"
        :room-id="roomId"
        @confirmed="handleRoomLeft"
    />

    <!-- ✅ 메시지 검색 기능 추가
         검색창 / 결과 이동 / 더보기 / 닫기 영역.
         카카오톡처럼 검색어 입력 후 가장 최근 결과로 이동하고,
         ▲ ▼ 버튼으로 결과 간 이동한다. -->
    <section v-if="searchMode" class="message-search-bar">
      <input
          ref="messageSearchInput"
          v-model="searchKeyword"
          type="text"
          class="message-search-input"
          placeholder="메시지 검색"
          @input="onSearchInput"
          @keyup.enter="searchMessages"
          @keyup.esc="closeMessageSearch"
      />

      <span class="message-search-count">
        <template v-if="searchLoading">검색 중...</template>
        <template v-else-if="searchResults.length > 0">
          {{ searchSelectedIndex + 1 }} / {{ searchResults.length }}{{ searchHasNext ? '+' : '' }}
        </template>
        <template v-else-if="searched">0 / 0</template>
      </span>

      <button
          type="button"
          class="message-search-nav"
          :disabled="!canMoveOlderSearchResult"
          title="더 이전 검색 결과"
          @click="moveOlderSearchResult"
      >
        ▲
      </button>

      <button
          type="button"
          class="message-search-nav"
          :disabled="!canMoveNewerSearchResult"
          title="더 최근 검색 결과"
          @click="moveNewerSearchResult"
      >
        ▼
      </button>

      <button
          v-if="searchHasNext"
          type="button"
          class="message-search-more"
          :disabled="searchLoading"
          @click="loadMoreSearchResults"
      >
        더보기
      </button>

      <button
          type="button"
          class="message-search-close"
          @click="closeMessageSearch"
      >
        닫기
      </button>
    </section>


    <section class="messages" ref="list" @scroll="handleScroll">
      <div v-if="loading" class="empty">불러오는 중...</div>
      <div v-else-if="messages.length === 0" class="empty">아직 메시지가 없습니다.</div>

      <div v-for="m in decoratedMessages"
           :key="m.id"
           :ref="el => setMessageRef(m.id, el)"
           :data-message-id="String(m.id)"

           :class="{ 'search-target-message': Number(m.id) === Number(searchTargetMessageId) }"

      >

        <div v-if="m.type === 'SYSTEM_LEAVE'" class="system-message-wrapper">
          <span class="system-message">{{ m.content || m.text }}</span>
        </div>

        <div v-else-if="m.type === 'SYSTEM_INVITE'" class="system-message-wrapper">
          <span class="system-message">{{ parseInviteMessage(m.content) }}</span>
        </div>

        <div v-else class="msg" :class="{ mine: m.mine, compact: m.groupedTop }">

          <div v-if="!m.mine" class="avatar-slot">
            <div
                class="avatar"
                v-if="m.showAvatar"
                :class="{ clickable: !m.mine }"
                @click.stop="openSenderProfile(m)"
            >
              <img :src="m.profileImageUrl || defaultProfile" />
            </div>
          </div>

          <div class="msg-body" :class="{ mine: m.mine }">
            <div v-if="m.showName" class="name">{{ m.name }}</div>

            <div class="message-row" :class="{ mine: m.mine }">

              <template v-if="m.mine && m.showMeta">
                <transition name="unread-pop">
                  <div v-if="m.unreadCount > 0" class="unread-mark left">{{ m.unreadCount }}</div>
                </transition>
                <div class="meta">{{ format(m.at) }}</div>
              </template>

              <div class="bubble" :class="{ mine: m.mine, groupedTop: m.groupedTop, groupedBottom: m.groupedBottom }">
                <div v-if="m.type === 'EMOJI'" class="emoji-text">{{ m.text }}</div>

                <img
                    v-else-if="m.type === 'IMAGE'"
                    :src="m.text"
                    alt="chat-image"
                    class="chat-image"
                    @click.stop="openImageViewer(m.text)"
                />
                <div v-else-if="m.type === 'FILE'" class="file-message">
                  <a :href="getFileDownloadUrl(m.text)" class="file-link" target="_blank">
                    📎 {{ getFileDisplay(m.text).fileName }}
                  </a>
                  <div v-if="getFileDisplay(m.text).fileSize != null" class="file-size">
                    {{ formatFileSize(getFileDisplay(m.text).fileSize) }}
                  </div>
                </div>

                <div v-else class="text">
                  <template v-if="searchMode && searchKeyword.trim()">
                    <template
                        v-for="(part, index) in getHighlightedParts(m.text)"
                        :key="index"
                    >
                      <mark v-if="part.matched" class="message-search-highlight">
                        {{ part.text }}
                      </mark>
                      <span v-else>{{ part.text }}</span>
                    </template>
                  </template>

                  <template v-else>
                    {{ m.text }}
                  </template>
                </div>
              </div>

              <template v-if="!m.mine && m.showMeta">
                <div class="meta">{{ format(m.at) }}</div>
                <transition name="unread-pop">
                  <div v-if="m.unreadCount > 0" class="unread-mark right">{{ m.unreadCount }}</div>
                </transition>
              </template>

            </div>
          </div>
        </div>

      </div>
    </section>

    <footer class="composer-wrap">
      <div v-if="showEmojiPicker" class="emoji-picker">
        <button
            v-for="emoji in emojiList"
            :key="emoji"
            type="button"
            class="emoji-btn"
            @click="pickEmoji(emoji)"
        >
          {{ emoji }}
        </button>
      </div>

      <div class="composer">
        <button type="button" class="emoji-toggle" @click="toggleEmojiPicker">😊</button>
        <button type="button" class="image-toggle" @click="openImagePicker">🖼️</button>
        <button type="button" class="file-toggle" @click="openFilePicker">📎</button>

        <input
            ref="fileInput"
            type="file"
            style="display: none"
            @change="handleFileSelected"
        />

        <textarea
            ref="composerInput"
            v-model="draft"
            class="input message-textarea"
            rows="1"
            placeholder="메시지를 입력하세요"
            @input="autoResizeDraft"
            @keydown.enter.exact.prevent="send"
            @keydown.shift.enter.stop
        />

        <input
            ref="imageInput"
            type="file"
            accept="image/*"
            style="display: none"
            @change="handleImageSelected"
        />

        <button class="send"
                :disabled="!draft.trim() || (searchMode && contextMode)"
                @click="send">
          전송
        </button>
      </div>
    </footer>

    <div
        v-if="pendingFile"
        class="file-confirm-overlay"
        @click.self="cancelPendingFile"
    >
      <div class="file-confirm-modal">
        <div class="file-confirm-title">파일을 보내시겠습니까?</div>

        <div class="file-confirm-card">
          <div class="file-confirm-icon">📎</div>

          <div class="file-confirm-info">
            <div class="file-confirm-name">{{ pendingFile.name }}</div>
            <div class="file-confirm-size">
              {{ formatFileSize(pendingFile.size) }}
            </div>
          </div>
        </div>

        <div v-if="fileValidationError || fileError" class="file-confirm-error">
          {{ fileValidationError || fileError }}
        </div>

        <div class="file-confirm-help">
          업로드 가능한 파일만 전송할 수 있습니다.
        </div>

        <div class="file-confirm-actions">
          <button
              type="button"
              class="file-confirm-cancel"
              @click="cancelPendingFile"
              :disabled="uploadingFile"
          >
            취소
          </button>

          <button
              type="button"
              class="file-confirm-submit"
              @click="confirmSendFile"
              :disabled="uploadingFile || !!fileValidationError"
          >
            {{ uploadingFile ? '전송 중...' : '확인' }}
          </button>
        </div>
      </div>
    </div>

    <div
        v-if="imageViewerOpen"
        class="image-viewer-overlay"
        @click.self="closeImageViewer"
    >
      <div class="image-viewer">
        <button class="image-viewer-close" @click="closeImageViewer">✕</button>

        <img
            :src="imageViewerUrl"
            alt="preview"
            class="image-viewer-img"
        />

        <div class="image-viewer-actions">
          <a
              :href="imageViewerUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="image-viewer-link"
          >
            새 탭에서 열기
          </a>
        </div>
      </div>
    </div>

  </div>

  <ProfileModal
      v-if="selectedProfile"
      :user="selectedProfile"
      :is-me="selectedProfile?.me || selectedProfile?.isMe"
      @close="selectedProfile = null"
      @open-settings="$emit('open-settings')"
  />
</template>

<script>
import Api from '@/plugins/axios.js';
import {addReconnectListener, sendMessage, registerSubscription} from '@/services/ws-client.js';
import emojiRegex from 'emoji-regex';
import DefaultImage from '@/assets/default_image.png';
import { uploadChatImage, uploadChatFile } from '@/assets/js/chat-file.js';
import ChatRoomSettingsMenu from "@/components/chat/ChatRoomSettingMenu.vue";
import EditRoomNameModal from "@/components/chat/EditRoomNameModal.vue";
import LeaveRoomConfirmModal from "@/components/chat/LeaveRoomConfrimModal.vue";
import ProfileModal from '@/components/sidebar/ProfileModal.vue';
import { getUserProfileByUuid } from '@/assets/js/profile.js';
export default {
  name: 'ChatPanel',
  components: {LeaveRoomConfirmModal,
    EditRoomNameModal,
    ChatRoomSettingsMenu,
    ProfileModal,
  },

  data() {
    return {
      roomTitle: '',
      messages: [],
      draft: '',
      unsub: null,
      readUnsub: null,
      roomId: '',
      loading: false,
      me: null,
      readTimer: null,
      pendingReadMessageId: null,
      pendingVisibleReadMessageId: null,
      lastSentReadMessageId: null,
      lastReceivedMessageId: null,
      removeReconnectListener: null,
      defaultImage: DefaultImage,
      showEmojiPicker: false,
      emojiList: ['😀', '😂', '👍', '❤️', '😭', '🎉', '🔥', '🥹'],
      pendingFile: null,
      uploadingFile: false,
      fileError: '',
      fileValidationError: '',
      editRoomNameModalOpen: false,
      leaveRoomModalOpen: false,
      roomNotificationEnabled: false,
      loadingMore: false,
      hasMorePast: true,
      currentCursor: null,
// 검색창 표시 여부
      searchMode: false,

      // 검색어
      searchKeyword: '',

      // 검색 결과 목록
      searchResults: [],

      // 현재 선택된 검색 결과 index
      searchSelectedIndex: -1,

      // 검색 API 호출 중 여부
      searchLoading: false,

      // 검색을 한 번이라도 실행했는지 여부
      searched: false,

      // 다음 검색 페이지 cursor
      searchCursor: null,

      // 다음 검색 페이지 존재 여부
      searchHasNext: false,

      // 검색 결과 페이지 크기
      searchLimit: 30,

      // 현재 검색 결과로 선택된 메시지 ID
      searchTargetMessageId: null,

      // 현재 messages가 최신 대화 목록이 아니라 검색 context 목록인지 여부
      contextMode: false,

      // messageId -> DOM element 저장용
      messageRefs: new Map(),

      // 검색 입력 debounce timer
      searchTimer: null,

      // ✅ 검색 스크롤 안정화
// 같은 메시지나 같은 context 안에서 다시 이동할 때도 강조 애니메이션/스크롤을 다시 실행하기 위한 값
      searchFocusSeq: 0,

// ✅ 검색 스크롤 안정화
// 스크롤 재시도 타이머
      searchScrollTimer: null,

      imageViewerOpen: false,
      imageViewerUrl: '',
      selectedProfile: null,
    };
  },

  async mounted() {
    await this.loadMe();
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.removeReconnectListener = addReconnectListener(async ()=>{
      console.log('[RECONNECT] listener fired');
      if(!this.roomId) return;

      console.log('🔁 reconnect 후 catch-up 시작. roomId=', this.roomId);
      await this.catchUpMessages();
    })

    await this.loadRoom(this.$route.params.roomId);
  },

  beforeUnmount() {
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('keydown', this.handleKeydown);

    if (this.readTimer) {
      clearTimeout(this.readTimer);
      this.readTimer = null;
    }

    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }

    if (this.searchScrollTimer) {
      clearTimeout(this.searchScrollTimer);
      this.searchScrollTimer = null;
    }

    this.removeReconnectListener?.();
    this.cleanupSubscription();

  },

  computed: {
    currentRoomId() {
      return this.$route.params.roomId;
    },

    decoratedMessages() {
      return this.messages.map((m, index, arr) => {
        const prev = arr[index - 1];
        const next = arr[index + 1];

        const samePrev = this.isSameVisualGroup(prev, m);
        const sameNext = this.isSameVisualGroup(m, next);

        return {
          ...m,
          groupedTop: samePrev,
          groupedBottom: sameNext,
          showName: !m.mine && !samePrev,
          showAvatar: !m.mine && !sameNext,
          showMeta: !sameNext,
        };
      });
    },

    canMoveNewerSearchResult() {
      return this.searchResults.length > 0 && this.searchSelectedIndex > 0;
    },

    // ✅ 메시지 검색 기능 추가
    // 더 오래된 결과는 index + 1 방향이다.
    // 현재 로딩된 결과 끝에 도달했어도 searchHasNext=true면 이동 버튼을 활성화한다.
    canMoveOlderSearchResult() {
      if (this.searchResults.length === 0) {
        return false;
      }

      if (this.searchSelectedIndex < this.searchResults.length - 1) {
        return true;
      }

      return this.searchHasNext;
    },

  },

  watch: {
    async currentRoomId(newRoomId, oldRoomId) {
      if (String(newRoomId) === String(oldRoomId)) {
        return;
      }

      this.resetSearchState(false);

      await this.loadRoom(newRoomId);
    }
  },

  methods: {
    async loadMe() {
      try {
        const res = await Api.get('/v1/users/me/profile/summary');
        this.me = res?.data ?? res;
      } catch (e) {
        console.error('내 정보 조회 실패', e);
      }
    },

    async loadPastMessages() {
      if (this.searchMode && this.contextMode) {
        return;
      }

      if (!this.roomId || !this.currentCursor) return;

      try {
        this.loadingMore = true;
        const oldestMessage = this.messages[0];
        const cursorId = oldestMessage.id;
        const cursorMillis = new Date(oldestMessage.at).getTime(); // 밀리초(ms) 변환

        const res = await Api.get(`/v1/chat-room/${this.roomId}/messages`, {
          params: {
            cursor: this.currentCursor,
            limit: 50
          }
        });

        const data = res.data?.data || res.data || res;
        const pastArray = data.content || data.messages || [];
        const pastMessages = pastArray.map(this.mapMessage);

        this.currentCursor = data.nextCursor;

        if (pastMessages.length === 0 || !this.currentCursor) {
          this.hasMorePast = false;
          if(pastMessages.length === 0) return;
        }

        // 💡 스크롤 튕김 방지 (Scroll Position Retention)
        const el = this.$refs.list;
        const oldScrollHeight = el.scrollHeight; // 데이터 넣기 전 전체 높이

        // 과거 메시지 배열 앞에 붙이기 (백엔드 정렬 순서에 따라 reverse가 필요 없을 수도 있습니다)
        this.messages = [...pastMessages.reverse(), ...this.messages];

        await this.$nextTick(); // Vue가 화면을 다시 그릴 때까지 대기

        // 데이터 넣은 후 늘어난 만큼 스크롤 위치 강제 조정!
        const newScrollHeight = el.scrollHeight;
        el.scrollTop = newScrollHeight - oldScrollHeight;

      } catch (e) {
        console.error('과거 메시지 불러오기 실패:', e);
      } finally {
        this.loadingMore = false;
      }
    },

    handleScroll(e) {
      if (this.searchMode && this.contextMode) {
        return;
      }

      const { scrollTop } = e.target;
      if (scrollTop <= 50 && this.hasMorePast && !this.loadingMore && !this.loading) {
        this.loadPastMessages();
      }
    },

    mapMessage(m) {
      const rawType = m.messageType || m.type || 'TEXT';
      return {
        id: m.id ?? m.messageId,
        type: rawType.toUpperCase(),
        name: m.senderNickname ?? m.sender?.senderNickname ?? '',
        text: m.content ?? m.text ?? '',
        at: m.createdAt ?? m.at ?? new Date().toISOString(),
        mine: m.mine ?? false,
        unreadCount: m.unreadCount ?? 0,
        senderUuid: m.sender?.senderUuid ?? m.senderUserUuid ?? null,
        profileImageUrl:
            m.profileImageUrl ??
            m.sender?.profileImageUrl ??
            this.defaultImage,
      };
    },

    isSameGroup(a, b) {
      if (!a || !b) return false;
      if (a.mine !== b.mine) return false;

      const aSender = a.senderUuid ?? a.name;
      const bSender = b.senderUuid ?? b.name;

      if (aSender !== bSender) return false;

      return this.isSameMinute(a.at, b.at);
    },

    parseFileContent(content) {
      try {
        return JSON.parse(content);
      } catch (e) {
        return null;
      }
    },

    extractFileName(url) {
      if (!url) return '';

      try {
        const clean = String(url).split('?')[0];
        const decoded = decodeURIComponent(clean);
        const name = decoded.substring(decoded.lastIndexOf('/') + 1);
        return name || '';
      } catch (e) {
        return '';
      }
    },

    getFileDisplay(content) {
      const parsed = this.parseFileContent(content);

      if (parsed) {
        return {
          attachmentId: parsed.attachmentId ?? null,
          fileName:
              parsed.fileName ??
              parsed.originalFileName ??
              '파일',
          fileSize: parsed.fileSize ?? null,
        };
      }

      return {
        attachmentId: null,
        fileName: '파일 다운로드',
        fileSize: null,
      };
    },

    isSameVisualGroup(a, b) {
      if (!this.isSameGroup(a, b)) return false;
      return Number(a.unreadCount ?? 0) === Number(b.unreadCount ?? 0);
    },

    isSameMinute(a, b) {
      const da = new Date(a);
      const db = new Date(b);

      if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) {
        return false;
      }

      return Math.abs(da.getTime() - db.getTime()) < 60 * 1000;
    },

    async loadRoom(roomId) {
      if (!roomId) {
        this.roomTitle = '';
        this.messages = [];
        this.roomId = '';
        this.lastSentReadMessageId = null;
        this.lastReceivedMessageId = null;
        this.resetSearchState(false);

        this.cleanupSubscription();
        return;
      }

      const nextRoomId = String(roomId);

      try {
        this.loading = true;
        this.lastSentReadMessageId = null;
        this.pendingReadMessageId = null;
        this.pendingVisibleReadMessageId = null;

        this.hasMorePast = true;
        this.loadingMore = false;
        this.currentCursor = null;
        this.messageRefs = new Map();

        const res = await Api.get(`/v1/chat-room/${nextRoomId}/enter`);
        const data = res;
        this.currentCursor = data.nextCursor;
        if (String(this.currentRoomId) !== nextRoomId) {
          return;
        }
        if (!this.currentCursor) {
          this.hasMorePast = false;
        }
        this.cleanupSubscription();

        this.roomId = nextRoomId;
        this.roomTitle = data?.title ?? '채팅방';
        this.messages = (data?.messages ?? []).map(this.mapMessage);
        this.roomNotificationEnabled = !(data?.muted ?? false);


        this.refreshLastReceivedMessageId();

        await this.$nextTick();
        this.scrollToBottom();

        this.unsub = await registerSubscription(
            `/user/api/sub/chat/rooms/${nextRoomId}`,
            (msg) => {
              if (String(this.roomId) !== nextRoomId) return;

              const messageId = msg.messageId ?? Date.now();

              if (this.messages.some(m => String(m.id) === String(messageId))) {
                return;
              }
              const rawType = msg.messageType || msg.type ||'TEXT';
              const mine = msg.sender?.mine ?? msg.mine ?? false;

              if (this.searchMode && this.contextMode) {
                console.log('[MESSAGE_SEARCH] 검색 context 화면이므로 실시간 메시지 append 생략');
                this.updateLastReceivedMessageId(messageId);
                return;
              }

              this.messages.push({
                id: messageId,
                type: rawType.toUpperCase(),
                name: msg.sender?.senderNickname ?? '',
                text: msg.content ?? msg.text ?? '',
                at: msg.createdAt ?? new Date().toISOString(),
                mine,
                unreadCount: msg.unreadCount ?? 0,
                senderUuid: msg.sender?.senderUuid,
                profileImageUrl: msg.sender?.profileImageUrl ?? this.defaultImage,
              });
              this.updateLastReceivedMessageId(messageId);

              this.$nextTick(() => this.scrollToBottom());

              if (mine) return;

              if (document.visibilityState !== 'visible') {
                this.pendingVisibleReadMessageId = messageId;
                return;
              }

              this.sendReadDebounced(nextRoomId, messageId);
            },
            {key: 'chat-room-message', replace: true}
        );

        this.readUnsub = await registerSubscription(
            `/user/api/sub/chat/rooms/${nextRoomId}/read`,
            (event) => {
              if (String(this.roomId) !== nextRoomId) return;
              this.applyReadUpdated(event);
            },
            {key: 'chat-room-read', replace: true}
        );
      } catch (e) {
        console.error('채팅방 로드 실패', e);
      } finally {
        this.loading = false;
      }
    },

    toggleEmojiPicker() {
      this.showEmojiPicker = !this.showEmojiPicker;
    },

    pickEmoji(emoji) {
      if (!emoji) return;

      this.draft += emoji;
      this.showEmojiPicker = false;

      this.$nextTick(() => {
        this.autoResizeDraft();
        this.$refs.composerInput?.focus();
      });
    },

    send() {
      if (this.searchMode && this.contextMode) {
        return;
      }

      const text = this.draft.trim();
      if (!text || !this.roomId) return;

      const messageType = this.isEmojiOnlyMessage(text) ? 'EMOJI' : 'TEXT';

      sendMessage('/api/pub/chat/message', {
        roomId: Number(this.roomId),
        messageType,
        messageContent: text,
      });

      this.draft = '';
      this.showEmojiPicker = false;
      this.$nextTick(() => {
        this.autoResizeDraft();
        this.scrollToBottom();
      });
    },

    autoResizeDraft() {
      const textarea = this.$refs.composerInput;

      if (!textarea) {
        return;
      }

      textarea.style.height = 'auto';

      const maxHeight = 120;
      const nextHeight = Math.min(textarea.scrollHeight, maxHeight);

      textarea.style.height = `${nextHeight}px`;
      textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden';
    },

    async catchUpMessages() {
      if (!this.roomId ) {
        console.log('[CATCH_UP] skip', {
          roomId: this.roomId,
          lastReceivedMessageId: this.lastReceivedMessageId,
        });

        return;
      }


      try {
        console.log('[CATCH_UP] start', {
          roomId: this.roomId,
          afterMessageId: this.lastReceivedMessageId,
        });

        let nextAfterMessageId = this.lastReceivedMessageId ?? 0;
        let finalLastMessageId = this.lastReceivedMessageId ?? 0;
        let totalRecoveredCount = 0;
        let hasMore = true;

        while (hasMore) {
          const res = await Api.get(`/v1/chat-room/${this.roomId}/messages/after`, {
            params: {
              afterMessageId: nextAfterMessageId,
              limit: 100,
            },
          });

          const data = res;
          console.log('[CATCH_UP] response', data);

          const incomingMessages = (data?.messages ?? []).map(this.mapMessage);
          if (!(this.searchMode && this.contextMode)) {
            this.mergeMessages(incomingMessages);
          }

          totalRecoveredCount += incomingMessages.length;

          if (data?.lastMessageId != null) {
            finalLastMessageId = data.lastMessageId;
            nextAfterMessageId = data.lastMessageId;
            this.lastReceivedMessageId = data.lastMessageId;
          }

          hasMore = !!data?.hasMore;

          // 안전장치: 메시지가 없는데 hasMore=true면 무한루프 방지
          if (incomingMessages.length === 0) {
            break;
          }
        }

        // 복구된 메시지가 있고, 현재 방을 보고 있고, 탭이 visible이면 read 전송
        if (
            totalRecoveredCount > 0 &&
            String(this.roomId) === String(this.currentRoomId)) {
          if(document.visibilityState === 'visible'){
            console.log('[CATCH_UP] recovered messages exist, send read', finalLastMessageId);
            this.sendReadDebounced(this.roomId, finalLastMessageId);
          }else{
            console.log('[CATCH_UP] hidden tab, defer read', finalLastMessageId);
            this.pendingVisibleReadMessageId = finalLastMessageId;
          }

        }

      } catch (e) {
        console.error('누락 메시지 복구 실패', e);
      }
    },

    isEmojiOnlyMessage(text) {
      const normalized = text.trim();
      if (!normalized) return false;

      const noSpaces = normalized.replace(/\s/g, '');
      const regex = emojiRegex();

      const matches = noSpaces.match(regex);
      return !!matches && matches.join('') === noSpaces;
    },

    sendReadDebounced(roomId, messageId) {
      if (!messageId) return;

      if (
          this.lastSentReadMessageId != null &&
          Number(messageId) <= Number(this.lastSentReadMessageId)
      ) {
        return;
      }

      this.pendingReadMessageId = messageId;

      if (this.readTimer) {
        clearTimeout(this.readTimer);
      }

      this.readTimer = setTimeout(() => {
        const targetMessageId = this.pendingReadMessageId;

        if (!targetMessageId) {
          this.readTimer = null;
          return;
        }

        if (
            this.lastSentReadMessageId != null &&
            Number(targetMessageId) <= Number(this.lastSentReadMessageId)
        ) {
          this.readTimer = null;
          return;
        }

        sendMessage('/api/pub/chat/read', {
          roomId: Number(roomId),
          messageId: targetMessageId,
        });

        this.lastSentReadMessageId = targetMessageId;
        this.readTimer = null;
      }, 200);
    },

    applyReadUpdated(event) {
      const updatedMap = new Map(
          (event.updatedMessages ?? []).map((m) => [
            String(m.messageId),
            m.unreadCount,
          ])
      );

      this.messages = this.messages.map((m) => {
        const unreadCount = updatedMap.get(String(m.id));
        if (unreadCount == null) {
          return m;
        }

        return {
          ...m,
          unreadCount,
        };
      });
    },

    handleVisibilityChange() {
      if (document.visibilityState !== 'visible') {
        return;
      }

      if (!this.pendingVisibleReadMessageId || !this.roomId) {
        return;
      }

      this.sendReadDebounced(this.roomId, this.pendingVisibleReadMessageId);
      this.pendingVisibleReadMessageId = null;
    },

    refreshLastReceivedMessageId() {
      if (!this.messages.length) {
        this.lastReceivedMessageId = null;
        return;
      }

      const maxId = this.messages.reduce((max, message) => {
        const currentId = Number(message.id);
        return Number.isNaN(currentId) ? max : Math.max(max, currentId);
      }, 0);

      this.lastReceivedMessageId = maxId || null;
    },

    updateLastReceivedMessageId(messageId) {
      const numericId = Number(messageId);
      if (Number.isNaN(numericId)) return;

      if (this.lastReceivedMessageId == null || numericId > this.lastReceivedMessageId) {
        this.lastReceivedMessageId = numericId;
      }
    },

    mergeMessages(incomingMessages) {
      const existingIds = new Set(this.messages.map(message => String(message.id)));

      const newMessages = incomingMessages.filter(
          message => !existingIds.has(String(message.id))
      );

      if (!newMessages.length) {
        return;
      }

      this.messages = [...this.messages, ...newMessages].sort((a, b) => {
        const timeA = new Date(a.at).getTime();
        const timeB = new Date(b.at).getTime();

        if (timeA === timeB) {
          return Number(a.id) - Number(b.id);
        }

        return timeA - timeB;
      });

      this.refreshLastReceivedMessageId();
    },

    cleanupSubscription() {
      if (this.unsub) {
        if (typeof this.unsub === 'function') {
          this.unsub();
        } else if (typeof this.unsub.unsubscribe === 'function') {
          this.unsub.unsubscribe();
        }
        this.unsub = null;
      }

      if (this.readUnsub) {
        if (typeof this.readUnsub === 'function') {
          this.readUnsub();
        } else if (typeof this.readUnsub.unsubscribe === 'function') {
          this.readUnsub.unsubscribe();
        }
        this.readUnsub = null;
      }
    },

    openImagePicker() {
      this.$refs.imageInput?.click();
    },

    async handleImageSelected(event) {
      const file = event.target.files?.[0];
      if (!file || !this.roomId) return;

      try {
        const uploaded = await uploadChatImage(file);

        sendMessage('/api/pub/chat/message', {
          roomId: Number(this.roomId),
          messageType: 'IMAGE',
          messageContent: uploaded.fileUrl ?? uploaded.url,
        });
      } catch (e) {
        console.error('채팅 이미지 업로드 실패', e);
      } finally {
        if (this.$refs.imageInput) {
          this.$refs.imageInput.value = '';
        }
      }
    },

    openFilePicker() {
      this.$refs.fileInput?.click();
    },

    handleFileSelected(event) {
      const file = event.target.files?.[0];

      if (!file || !this.roomId) return;

      this.fileError = '';
      this.fileValidationError = '';
      this.pendingFile = file;

      this.fileValidationError = this.validatePendingFile(file);

      if (event.target) {
        event.target.value = '';
      }
    },

    async confirmSendFile() {
      if (!this.pendingFile || !this.roomId || this.uploadingFile) return;
      this.fileValidationError = this.validatePendingFile();
      if (this.fileValidationError) {
        return;
      }

      try {
        this.uploadingFile = true;
        this.fileError = '';

        const uploaded = await uploadChatFile(this.pendingFile, Number(this.roomId));

        const filePayload = {
          attachmentId: uploaded.attachmentId,
          fileName: uploaded.fileName ?? this.pendingFile.name,
          contentType: uploaded.contentType ?? this.pendingFile.type,
          fileSize: uploaded.fileSize ?? this.pendingFile.size,
        };

        console.log("file payload: ", filePayload);

        sendMessage('/api/pub/chat/message', {
          roomId: Number(this.roomId),
          messageType: 'FILE',
          messageContent: JSON.stringify(filePayload),
        });

        this.pendingFile = null;
        this.fileError = '';
        this.fileValidationError = '';
      } catch (e) {
        console.error('파일 전송 실패', e);
        this.fileError = this.resolveFileErrorMessage(e);
      } finally {
        this.uploadingFile = false;
      }
    },
    getFileDownloadUrl(content) {
      const parsed = this.parseFileContent(content);

      if (!parsed?.attachmentId) {
        return '#';
      }

      return `/api/v1/chat-attachments/${parsed.attachmentId}/download`;
    },
    cancelPendingFile() {
      if (this.uploadingFile) return;
      this.pendingFile = null;
      this.fileError = '';
      this.fileValidationError = '';

    },

    formatFileSize(size) {
      if (size == null || Number.isNaN(Number(size))) return '';

      const bytes = Number(size);
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    },

    scrollToBottom() {
      const el = this.$refs.list;
      if (!el) return;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.scrollTop = el.scrollHeight;
        });
      });
    },

    format(iso) {
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
    },

    resolveFileErrorMessage(error) {
      const code = error?.code;
      const status = error?.status;
      const message = error?.message || '';

      if (code === 'FILE_SIZE_EXCEEDED' || status === 413) {
        return '파일 크기가 제한을 초과했습니다.';
      }

      if (code === 'INVALID_INPUT') {
        if (message.includes('허용되지 않는 파일 형식')) {
          return '허용되지 않는 파일 형식입니다.';
        }
        return '파일 업로드 요청이 올바르지 않습니다.';
      }

      if (code === 'NO_PERMISSION' || status === 403) {
        return '이 채팅방에서는 파일을 업로드할 수 없습니다.';
      }

      if (status === 500) {
        return '파일 저장에 실패했습니다. 다시 시도해 주세요.';
      }

      if (!status && message === 'Network Error') {
        return '업로드 중 연결이 끊어졌습니다. 다시 시도해 주세요.';
      }

      return message || '파일 업로드에 실패했습니다. 다시 시도해 주세요.';
    },

    validatePendingFile(file = this.pendingFile) {
      if (!file) {
        return '파일을 선택해 주세요';
      }

      const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB
      const allowedExtensions = new Set([
        'pdf', 'txt', 'doc', 'docx',
        'xls', 'xlsx', 'ppt', 'pptx',
        'zip', 'hwp', 'hwpx',
        'jpg', 'jpeg', 'png'
      ])

      if (file.size === 0) {
        return '빈 파일은 전송할 수 없습니다.';
      }

      if (file.size > MAX_FILE_SIZE) {
        return '파일 크기가 제한을 초과했습니다.';
      }

      const fileName = file.name || '';
      const extension = fileName.includes('.')
          ? fileName.split('.').pop().toLowerCase()
          : '';

      if (!allowedExtensions.has(extension)) {
        return '허용되지 않는 파일 형식입니다.';
      }

      return '';
    },

    openEditRoomNameModal() {
      this.editRoomNameModalOpen = true;
    },

    openLeaveRoomModal() {
      this.leaveRoomModalOpen = true;
    },

    async toggleRoomNotification() {
      try {
        const nextMutedState = this.roomNotificationEnabled; // 켜져있으면 끄기(true) 요청
        const res = await Api.patch(`/v1/chat-room/${this.roomId}/settings/notification`, {
          muted: nextMutedState
        });

        const isMuted = res.data?.data?.muted ?? res.data?.muted ?? nextMutedState;
        this.roomNotificationEnabled = !isMuted;

        // 🎯 부모(ShellLayout)로 이벤트 전파
        this.$emit('room-muted-updated', { roomId: this.roomId, isMuted: isMuted });
      } catch (e) {
        console.error('알림 설정 변경 실패', e);
      }
    },

    // 🎯 방 이름 변경 모달에서 '저장' 성공 시 호출됨
    handleRoomNameSaved(result) {
      // 1. 현재 열려있는 채팅방 헤더의 타이틀을 즉시 업데이트 (로컬 패치)
      // 백엔드 응답이 { roomId: 1, displayName: "변경된 이름" } 형태로 온다고 가정
      if (result && result.displayName) {
        this.roomTitle = result.displayName;
      }

      // 2. Sidebar의 대화방 목록(ChatList)도 이름이 바뀌어야 하므로 부모로 이벤트 에밋!
      this.$emit('room-title-updated', {
        roomId: this.roomId,
        newTitle: result.displayName
      });
    },

    handleRoomLeft(roomId) {
      // 방 나가기 로직 (추후 구현)
      this.leaveRoomModalOpen = false;

      this.$emit('room-left', roomId);

      this.$router.push({ name: 'homeEmpty' });
    },
    parseInviteMessage(jsonString) {
      if (!jsonString) return "새로운 대화 상대가 초대되었습니다.";

      try {
        // 1. JSON 파싱
        const data = JSON.parse(jsonString);

        // (만약 에러나서 fallback 문자열이 온 경우)
        if (data.fallback) return data.fallback;

        // 2. 닉네임 결정 함수 (내 친구 목록에서 커스텀 닉네임 찾기)
        const resolveName = (userInfo) => {
          // 💡 주의: this.myFriends 부분은 세인님의 실제 친구 목록 변수명으로 변경해야 합니다.
          // (예: Vuex/Pinia를 쓴다면 this.$store.state.friends 등)
          // 만약 현재 컴포넌트에서 친구 목록을 모른다면, 그냥 서버가 보내준 userInfo.name을 반환하면 됩니다.
          const friendList = this.$root.friends || []; // 임시 방편 (실제 구조에 맞게 수정 필요)

          const friend = friendList.find(f => f.uuid === userInfo.uuid);

          // 친구로 등록되어 있고 커스텀 닉네임이 있다면 그걸 쓰고, 아니면 원래 이름 사용
          return friend ? (friend.nickName || friend.name) : userInfo.name;
        };

        // 3. 초대자 이름 변환
        const inviterName = resolveName(data.inviter);

        // 4. 피초대자들 이름 변환 및 콤마 연결
        const inviteeNames = data.invitees.map(resolveName).join(", ");

        // 5. 최종 문자열 조립
        return `${inviterName}님이 ${inviteeNames}님을 초대했습니다.`;

      } catch (e) {
        console.error("초대 메시지 파싱 실패 (일반 텍스트일 수도 있음):", e, jsonString);
        // 만약 예전 방식(일반 문자열)으로 저장된 데이터가 있다면 그냥 그대로 출력
        return typeof jsonString === 'string' && !jsonString.startsWith('{')
            ? jsonString
            : "새로운 대화 상대가 초대되었습니다.";
      }
    },

    openMessageSearch() {
      this.searchMode = true;

      this.$nextTick(() => {
        this.$refs.messageSearchInput?.focus?.();
      });
    },

    async closeMessageSearch() {
      const shouldReloadRoom = this.contextMode && this.roomId;

      this.resetSearchState(false);

      // 검색 context를 보고 있었다면 messages가 특정 메시지 주변 목록으로 교체된 상태다.
      // 닫을 때 최신 채팅방 상태로 다시 복구한다.
      if (shouldReloadRoom) {
        await this.loadRoom(this.roomId);
      }
    },

    resetSearchState(keepSearchMode = false) {
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
        this.searchTimer = null;
      }

      // ✅ 검색 스크롤 안정화
      if (this.searchScrollTimer) {
        clearTimeout(this.searchScrollTimer);
        this.searchScrollTimer = null;
      }

      this.searchMode = keepSearchMode;
      this.searchKeyword = '';
      this.searchResults = [];
      this.searchSelectedIndex = -1;
      this.searchLoading = false;
      this.searched = false;
      this.searchCursor = null;
      this.searchHasNext = false;
      this.searchTargetMessageId = null;
      this.contextMode = false;
      this.messageRefs = new Map();
    },

    onSearchInput() {
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }

      if (!this.searchKeyword.trim()) {
        this.searchResults = [];
        this.searchSelectedIndex = -1;
        this.searchCursor = null;
        this.searchHasNext = false;
        this.searchTargetMessageId = null;
        this.searched = false;
        return;
      }

      // 입력 후 300ms 멈추면 자동 검색
      this.searchTimer = setTimeout(() => {
        this.searchMessages();
      }, 300);
    },

    async searchMessages() {
      const keyword = this.searchKeyword.trim();

      if (!keyword || !this.roomId) {
        this.searchResults = [];
        this.searchSelectedIndex = -1;
        this.searchCursor = null;
        this.searchHasNext = false;
        this.searchTargetMessageId = null;
        this.searched = false;
        return;
      }

      this.searchLoading = true;
      this.searched = true;

      try {
        const page = await this.fetchSearchPage(null);

        this.searchResults = page.items;
        this.searchCursor = page.nextCursor;
        this.searchHasNext = page.hasNext;

        if (this.searchResults.length > 0) {
          await this.moveToSearchResult(0);
        } else {
          this.searchSelectedIndex = -1;
          this.searchTargetMessageId = null;
        }
      } catch (error) {
        console.error('[MESSAGE_SEARCH] 검색 실패', error);

        this.searchResults = [];
        this.searchSelectedIndex = -1;
        this.searchCursor = null;
        this.searchHasNext = false;
        this.searchTargetMessageId = null;
      } finally {
        this.searchLoading = false;
      }
    },

    async fetchSearchPage(cursor) {
      const keyword = this.searchKeyword.trim();

      const page = await Api.get(`/v1/chat-room/${this.roomId}/messages/search`, {
        params: {
          keyword,
          cursor,
          limit: this.searchLimit,
        },
      });
      console.log('page: ', page);
      // 서버가 아직 List 응답이면 방어 처리
      if (Array.isArray(page)) {
        return {
          items: page,
          nextCursor: null,
          hasNext: false,
        };
      }

      return {
        items: page?.items || [],
        nextCursor: page?.nextCursor || null,
        hasNext: page?.hasNext === true,
      };
    },

    async loadMoreSearchResults() {
      if (!this.searchHasNext || this.searchLoading) {
        return;
      }

      this.searchLoading = true;

      try {
        const page = await this.fetchSearchPage(this.searchCursor);

        this.searchResults = [
          ...this.searchResults,
          ...page.items,
        ];

        this.searchCursor = page.nextCursor;
        this.searchHasNext = page.hasNext;
      } catch (error) {
        console.error('[MESSAGE_SEARCH] 추가 검색 실패', error);
      } finally {
        this.searchLoading = false;
      }
    },

    async moveNewerSearchResult() {
      if (!this.canMoveNewerSearchResult) {
        return;
      }

      await this.moveToSearchResult(this.searchSelectedIndex - 1);
    },

    async moveOlderSearchResult() {
      if (this.searchResults.length === 0) {
        return;
      }

      const nextIndex = this.searchSelectedIndex + 1;

      if (nextIndex < this.searchResults.length) {
        await this.moveToSearchResult(nextIndex);
        return;
      }

      if (this.searchHasNext) {
        const oldLength = this.searchResults.length;

        await this.loadMoreSearchResults();

        if (this.searchResults.length > oldLength) {
          await this.moveToSearchResult(oldLength);
        }
      }
    },

    async moveToSearchResult(index) {
      if (index < 0 || index >= this.searchResults.length) {
        return;
      }

      const target = this.searchResults[index];

      if (!target?.messageId) {
        return;
      }

      this.searchSelectedIndex = index;
      this.searchTargetMessageId = target.messageId;

      await this.loadMessageContext(target.messageId);
    },

    async loadMessageContext(messageId) {
      try {
        const context = await Api.get(
            `/v1/chat-room/${this.roomId}/messages/${messageId}/context`,
            {
              params: {
                limit: 50,
              },
            }
        );

        this.contextMode = true;
        this.messageRefs = new Map();

        const contextMessages = context?.messages || [];

        this.messages = contextMessages
        .map((message) => this.mapMessage(message))
        .sort((a, b) => {
          const timeA = new Date(a.at).getTime();
          const timeB = new Date(b.at).getTime();

          if (timeA === timeB) {
            return Number(a.id) - Number(b.id);
          }

          return timeA - timeB;
        });

        this.searchFocusSeq += 1;

        await this.waitForMessageDomStable();


        this.scrollToMessage(messageId, {
          positionRatio: 0.68,
          retry: true,
        });
      } catch (error) {
        console.error('[MESSAGE_CONTEXT] 검색 메시지 주변 조회 실패', error);
      }
    },

    setMessageRef(messageId, el) {
      if (!messageId) {
        return;
      }

      const key = Number(messageId);

      /**
       * ✅ 검색 스크롤 안정화
       *
       * Vue function ref는 unmount 시점에 el=null로 호출될 수 있다.
       * 이때 Map에서 제거해줘야 이전 DOM ref가 남지 않는다.
       */
      if (!el) {
        this.messageRefs.delete(key);
        return;
      }

      this.messageRefs.set(key, el);
    },

    scrollToMessage(messageId, options = {}) {
      const {
        positionRatio = 0.68,
        retry = false,
      } = options;

      const container = this.$refs.list;

      if (!container) {
        console.warn('[MESSAGE_SEARCH] 메시지 컨테이너를 찾지 못함');
        return;
      }

      /**
       * ✅ 검색 스크롤 안정화
       *
       * 1순위: data-message-id로 현재 DOM에서 직접 찾는다.
       * 2순위: messageRefs Map에서 찾는다.
       *
       * Map ref만 쓰면 Vue 렌더링 타이밍이나 DOM 재사용 때문에
       * 가끔 예전 element를 보거나 null 상태일 수 있다.
       */
      const selector = `[data-message-id="${String(messageId)}"]`;
      const target =
          container.querySelector(selector) ||
          this.messageRefs.get(Number(messageId));

      if (!target) {
        console.warn('[MESSAGE_SEARCH] 스크롤 대상 메시지를 찾지 못함', messageId);

        /**
         * ✅ 검색 스크롤 안정화
         *
         * 이미지/파일/시스템 메시지 등으로 DOM 높이 계산이 늦어지는 경우가 있어서
         * 한 번 더 재시도한다.
         */
        if (retry) {
          if (this.searchScrollTimer) {
            clearTimeout(this.searchScrollTimer);
          }

          this.searchScrollTimer = setTimeout(() => {
            this.scrollToMessage(messageId, {
              positionRatio,
              retry: false,
            });
          }, 120);
        }

        return;
      }

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();

      /**
       * ✅ 검색 스크롤 안정화
       *
       * target이 현재 컨테이너 안에서 어느 위치에 있는지 계산한다.
       *
       * targetRect.top - containerRect.top:
       * - 현재 화면에서 target이 컨테이너 상단으로부터 얼마나 떨어져 있는지
       *
       * container.clientHeight * positionRatio:
       * - target을 화면의 몇 % 지점에 둘지 결정
       *
       * 예:
       * positionRatio = 0.68
       * → 검색 대상 메시지가 화면 높이의 약 68% 지점, 즉 하단 쪽에 위치한다.
       */
      const targetCurrentTop = targetRect.top - containerRect.top;
      const desiredTop = container.clientHeight * positionRatio;

      let nextScrollTop =
          container.scrollTop +
          targetCurrentTop -
          desiredTop +
          targetRect.height / 2;

      const maxScrollTop = container.scrollHeight - container.clientHeight;

      if (nextScrollTop < 0) {
        nextScrollTop = 0;
      }

      if (nextScrollTop > maxScrollTop) {
        nextScrollTop = maxScrollTop;
      }

      container.scrollTo({
        top: nextScrollTop,
        behavior: 'smooth',
      });
    },

    async waitForMessageDomStable() {
      /**
       * ✅ 검색 스크롤 안정화
       *
       * this.$nextTick():
       * - Vue가 DOM 업데이트를 끝낼 때까지 대기
       *
       * requestAnimationFrame 2번:
       * - 브라우저가 실제 레이아웃 계산을 끝낼 시간을 준다.
       *
       * 채팅 화면은 메시지 높이가 제각각이고,
       * 이미지/파일/시스템 메시지도 섞이기 때문에 nextTick 한 번만으로는
       * scrollHeight/offset 계산이 덜 끝난 경우가 있다.
       */
      await this.$nextTick();

      await new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(resolve);
        });
      });
    },

    getHighlightedParts(text) {
      const source = text || '';
      const keyword = this.searchKeyword.trim();

      if (!keyword) {
        return [
          {
            text: source,
            matched: false,
          },
        ];
      }

      const lowerSource = source.toLowerCase();
      const lowerKeyword = keyword.toLowerCase();
      const result = [];

      let start = 0;
      let index = lowerSource.indexOf(lowerKeyword);

      while (index !== -1) {
        if (index > start) {
          result.push({
            text: source.slice(start, index),
            matched: false,
          });
        }

        result.push({
          text: source.slice(index, index + keyword.length),
          matched: true,
        });

        start = index + keyword.length;
        index = lowerSource.indexOf(lowerKeyword, start);
      }

      if (start < source.length) {
        result.push({
          text: source.slice(start),
          matched: false,
        });
      }

      return result;
    },
    openImageViewer(imageUrl) {
      if (!imageUrl) {
        return;
      }

      this.imageViewerUrl = imageUrl;
      this.imageViewerOpen = true;
    },

    closeImageViewer() {
      this.imageViewerOpen = false;
      this.imageViewerUrl = '';
    },
    handleKeydown(event) {
      if (event.key === 'Escape' && this.imageViewerOpen) {
        this.closeImageViewer();
      }
    },

    async openSenderProfile(message) {
      if (!message || message.mine) {
        return;
      }

      const senderUuid =
          message.senderUuid ||
          message.sender?.uuid ||
          message.sender?.userUuid;

      if (!senderUuid) {
        alert('상대방 프로필 정보를 찾을 수 없습니다.');
        return;
      }

      try {
        const profile = await getUserProfileByUuid(senderUuid);
        this.selectedProfile = {
          ...profile,
          isMe: profile.me ?? profile.isMe ?? false
        };
      } catch (e) {
        console.error('상대 프로필 조회 실패:', e);
        alert('프로필을 불러오지 못했습니다.');
      }
    },

  },

};
</script>

<style scoped>
.panel {
  position: relative;
  height: 100vh;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
  overflow: hidden;
  min-height: 0;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px;
  height: 64px;
  border-bottom: 1px solid #e6eef8;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.035);
  z-index: 10;
}

.header-left-content {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 6px;
}

.header-right-content {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-left: 12px;
}

.icon.close-room-btn {
  width: 36px;
  height: 36px;
  background: #f1f5f9;
  border: none;
  border-radius: 14px;
  color: #64748b;
  cursor: pointer;
  font-weight: 900;
}

.icon.close-room-btn:hover {
  background: #e2e8f0;
  color: #1e293b;
}

.title {
  font-size: 18px;
  font-weight: 900;
  color: #1e293b;
  margin-right: 6px;
  letter-spacing: -0.04em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon {
  width: 36px;
  height: 36px;
  background: #f1f5f9;
  border: none;
  border-radius: 14px;
  color: #64748b;
  cursor: pointer;
  font-weight: 900;
}

.icon:hover {
  background: #e2e8f0;
}

.message-search-open {
  margin-left: 8px;
  border: none;
  border-radius: 14px;
  padding: 8px 12px;
  background: #eef6ff;
  color: #2f80ed;
  cursor: pointer;
  font-size: 13px;
  font-weight: 900;
  flex-shrink: 0;
}

.message-search-open:hover {
  background: #dceeff;
}

.message-search-bar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid #e6eef8;
  background: #ffffff;
}

.message-search-input {
  flex: 1;
  min-width: 0;
  height: 38px;
  padding: 0 13px;
  border: 1px solid #d9e6f5;
  border-radius: 14px;
  outline: none;
  font-size: 14px;
  background: #ffffff;
}

.message-search-input:focus {
  border-color: #7fb2f4;
  box-shadow: 0 0 0 4px rgba(127, 178, 244, 0.14);
}

.message-search-count {
  min-width: 64px;
  text-align: center;
  font-size: 12px;
  color: #64748b;
  white-space: nowrap;
  font-weight: 800;
}

.message-search-nav,
.message-search-more,
.message-search-close {
  height: 36px;
  padding: 0 10px;
  border: none;
  border-radius: 13px;
  background: #f1f5f9;
  color: #334155;
  cursor: pointer;
  font-size: 12px;
  font-weight: 900;
  white-space: nowrap;
}

.message-search-close {
  background: #eef6ff;
  color: #2f80ed;
}

.message-search-nav:disabled,
.message-search-more:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.message-search-highlight {
  background: #fff1a8;
  color: inherit;
  padding: 0 2px;
  border-radius: 4px;
}

.message-item-wrapper.search-target-message {
  animation: search-focus 1.2s ease;
  border-radius: 12px;
}

@keyframes search-focus {
  0% {
    background-color: rgba(255, 241, 168, 0.9);
  }

  100% {
    background-color: transparent;
  }
}

.messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 18px 20px;
  background:
      radial-gradient(circle at top left, rgba(106, 168, 239, 0.10), transparent 28%),
      linear-gradient(180deg, #f8fbff 0%, #f4f7fb 100%);
  overscroll-behavior: contain;
}

.messages::-webkit-scrollbar {
  width: 8px;
}

.messages::-webkit-scrollbar-thumb {
  background: rgba(88, 119, 163, 0.24);
  border-radius: 999px;
}

.empty {
  color: #94a3b8;
  padding: 36px 20px;
  text-align: center;
  font-size: 14px;
}

.msg {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin: 10px 0;
}

.msg.compact {
  margin-top: 2px;
}

.msg.mine {
  justify-content: flex-end;
}

.avatar-slot {
  width: 36px;
  flex-shrink: 0;
}

.avatar {
  width: 36px;
  height: 36px;
}

.avatar img {
  width: 36px;
  height: 36px;
  border-radius: 14px;
  object-fit: cover;
  display: block;
  border: 2px solid #ffffff;
  box-shadow: 0 6px 14px rgba(15, 23, 42, 0.08);
  transition: transform 0.16s ease, box-shadow 0.16s ease;

}

.msg-body {
  display: flex;
  flex-direction: column;
  max-width: 65%;
}

.msg-body.mine {
  align-items: flex-end;
}

.name {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 4px;
  padding-left: 2px;
  font-weight: 800;
}

.message-row {
  display: flex;
  align-items: flex-end;
  gap: 6px;
}

.message-row.mine {
  justify-content: flex-end;
}

.bubble {
  max-width: 300px;
  padding: 10px 13px;
  border-radius: 18px;
  background: #ffffff;
  color: #1e293b;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.055);
  border: 1px solid rgba(230, 238, 248, 0.75);
}

.bubble.mine {
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%);
  color: #ffffff;
  border: none;
  border-bottom-right-radius: 7px;
  box-shadow: 0 10px 22px rgba(74, 144, 226, 0.20);
}

.bubble:not(.mine) {
  border-bottom-left-radius: 7px;
}

.bubble.groupedTop:not(.mine) {
  border-top-left-radius: 9px;
}

.bubble.groupedBottom:not(.mine) {
  border-bottom-left-radius: 9px;
}

.bubble.mine.groupedTop {
  border-top-right-radius: 9px;
}

.bubble.mine.groupedBottom {
  border-bottom-right-radius: 9px;
}

.text {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.45;
  font-size: 14px;
}

.meta {
  font-size: 11px;
  color: #94a3b8;
  white-space: nowrap;
  font-weight: 700;
}

.composer-wrap {
  flex-shrink: 0;
  border-top: 1px solid #e6eef8;
  background: #ffffff;
  box-shadow: 0 -8px 20px rgba(15, 23, 42, 0.035);
}

.composer {
  flex-shrink: 0;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 12px 14px;
  background: #ffffff;
}

.input {
  flex: 1;
  min-height: 42px;
  max-height: 120px;
  border: 1px solid #d9e6f5;
  border-radius: 16px;
  padding: 11px 14px;
  outline: none;
  resize: none;
  overflow-y: hidden;
  line-height: 1.45;
  font-size: 14px;
  font-family: inherit;
  background: #ffffff;
  color: #1e293b;
  box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.03);
}

.input:focus {
  border-color: #7fb2f4;
  box-shadow: 0 0 0 4px rgba(127, 178, 244, 0.14);
}

.send {
  height: 42px;
  border: none;
  border-radius: 16px;
  padding: 0 16px;
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%);
  color: #fff;
  cursor: pointer;
  font-size: 13px;
  font-weight: 900;
  box-shadow: 0 10px 20px rgba(74, 144, 226, 0.22);
}

.send:disabled {
  opacity: 0.6;
  cursor: default;
  box-shadow: none;
}

.emoji-toggle,
.image-toggle,
.file-toggle {
  width: 42px;
  height: 42px;
  border: none;
  border-radius: 16px;
  padding: 0;
  background: #f1f5f9;
  cursor: pointer;
  font-size: 18px;
  flex-shrink: 0;
}

.emoji-toggle:hover,
.image-toggle:hover,
.file-toggle:hover {
  background: #e2e8f0;
}

.unread-mark {
  font-size: 12px;
  color: #ef4444;
  font-weight: 900;
  white-space: nowrap;
}

.unread-mark.left {
  margin-right: 4px;
}

.unread-mark.right {
  margin-left: 4px;
}

.unread-pop-enter-active {
  animation: pop 0.2s ease;
}

.unread-pop-leave-active {
  transition: all 0.18s ease;
}

.unread-pop-leave-to {
  opacity: 0;
  transform: scale(0.6);
}

@keyframes pop {
  0% { transform: scale(0.7); }
  50% { transform: scale(1.15); }
  100% { transform: scale(1); }
}

.emoji-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 14px;
  border-bottom: 1px solid #eef2f7;
  background: #ffffff;
}

.emoji-btn {
  border: none;
  background: #f8fafc;
  font-size: 23px;
  cursor: pointer;
  padding: 5px 7px;
  border-radius: 12px;
}

.emoji-btn:hover {
  background: #eef6ff;
}

.emoji-text {
  font-size: 32px;
  line-height: 1.2;
  white-space: pre-wrap;
}

.chat-image {
  display: block;
  max-width: 240px;
  max-height: 300px;
  border-radius: 16px;
  object-fit: cover;
  cursor: zoom-in;
  width: 100%;
  aspect-ratio: 4 / 3;
  background-color: #f1f5f9;
  transition: transform 0.16s ease, filter 0.16s ease;
}

.chat-image:hover {
  transform: scale(1.015);
  filter: brightness(0.98);
}

.image-viewer-overlay {
  position: fixed;
  inset: 0;
  z-index: 6000;
  background: rgba(15, 23, 42, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
}

.image-viewer {
  position: relative;
  max-width: min(92vw, 980px);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.image-viewer-img {
  max-width: 100%;
  max-height: calc(90vh - 72px);
  border-radius: 20px;
  object-fit: contain;
  background: #ffffff;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.35);
}

.image-viewer-close {
  position: absolute;
  top: -18px;
  right: -18px;
  width: 42px;
  height: 42px;
  border: none;
  border-radius: 16px;
  background: #ffffff;
  color: #1e293b;
  cursor: pointer;
  font-size: 18px;
  font-weight: 900;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.24);
}

.image-viewer-close:hover {
  background: #eef6ff;
  color: #2f80ed;
}

.image-viewer-actions {
  margin-top: 14px;
}

.image-viewer-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 38px;
  padding: 0 15px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.94);
  color: #2f80ed;
  font-size: 13px;
  font-weight: 900;
  text-decoration: none;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
}

.image-viewer-link:hover {
  background: #eef6ff;
}

.file-message {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.file-link {
  color: inherit;
  text-decoration: none;
  font-weight: 800;
  word-break: break-all;
}

.file-size {
  font-size: 12px;
  opacity: 0.72;
}

.file-confirm-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 30;
}

.file-confirm-modal {
  width: 340px;
  max-width: calc(100% - 32px);
  background: #ffffff;
  border-radius: 24px;
  border: 1px solid #e6eef8;
  box-shadow: 0 24px 70px rgba(38, 78, 126, 0.18);
  padding: 22px 20px 18px;
}

.file-confirm-title {
  font-size: 17px;
  font-weight: 900;
  margin-bottom: 14px;
  color: #1e293b;
}

.file-confirm-card {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 13px;
  border-radius: 18px;
  background: #f8fbff;
  border: 1px solid #eef2f7;
  margin-bottom: 14px;
}

.file-confirm-icon {
  width: 44px;
  height: 44px;
  border-radius: 16px;
  background: #eef6ff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}

.file-confirm-info {
  min-width: 0;
  flex: 1;
}

.file-confirm-name {
  font-size: 14px;
  font-weight: 900;
  color: #1e293b;
  word-break: break-all;
}

.file-confirm-size {
  margin-top: 4px;
  font-size: 12px;
  color: #94a3b8;
}

.file-confirm-error {
  font-size: 13px;
  color: #ef4444;
  margin-bottom: 10px;
}

.file-confirm-help {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 12px;
}

.file-confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.file-confirm-cancel,
.file-confirm-submit {
  border: none;
  border-radius: 14px;
  padding: 11px 15px;
  cursor: pointer;
  font-weight: 900;
}

.file-confirm-cancel {
  background: #f1f5f9;
  color: #334155;
}

.file-confirm-submit {
  background: #4a90e2;
  color: #fff;
}

.file-confirm-cancel:disabled,
.file-confirm-submit:disabled {
  opacity: 0.6;
  cursor: default;
}

.error-text {
  color: #ef4444;
  font-size: 13px;
  padding: 8px 12px;
}

.system-message-wrapper {
  display: flex;
  justify-content: center;
  margin: 16px 0;
  width: 100%;
}

.system-message {
  background-color: rgba(255, 255, 255, 0.86);
  border: 1px solid #e6eef8;
  color: #64748b;
  font-size: 12px;
  font-weight: 800;
  padding: 7px 14px;
  border-radius: 999px;
  text-align: center;
}

.avatar.clickable {
  cursor: pointer;
}

.avatar.clickable:hover img {
  transform: scale(1.04);
  box-shadow: 0 8px 18px rgba(74, 144, 226, 0.22);
}
</style>
<template>
  <AuthLayout title="회원가입" boxClass="auth-scroll-box signup-box">
    <div class="signup-header">
      <div class="profile-preview">
        <div class="profile-avatar">
          {{ profileInitial }}
        </div>

        <div class="profile-info">
          <p class="profile-name">
            {{ nickName || '닉네임을 입력해주세요' }}
          </p>
          <p class="profile-sub">
            ChatOn에서 사용할 프로필입니다.
          </p>
        </div>
      </div>
    </div>

    <form class="signup-form" @submit.prevent="submitForm">
      <section class="form-section">
        <div class="section-head">
          <p class="section-title">계정 정보</p>
          <span class="section-desc">로그인에 사용할 정보를 입력해주세요.</span>
        </div>

        <div class="input-check-row">
          <div
              class="field-shell input-check-field"
              :class="{ error: shouldShowError('id') }"
          >
            <input
                v-model="id"
                class="chat-input-native"
                type="text"
                placeholder="아이디"
                autocomplete="username"
                @input="resetInputIdCheck"
            />
          </div>

          <v-btn
              class="input-check-btn"
              :loading="inputIdChecking"
              :disabled="inputIdChecking || !id.trim()"
              @click="checkInputId"
          >
            확인
          </v-btn>
        </div>

        <p v-if="shouldShowError('id')" class="field-message error">
          {{ fieldErrors.id }}
        </p>

        <p
            v-if="inputIdCheckMessage"
            class="field-message"
            :class="inputIdChecked ? 'success' : 'error'"
        >
          {{ inputIdCheckMessage }}
        </p>

        <div
            class="field-shell"
            :class="{ error: shouldShowError('password') }"
        >
          <input
              v-model="password"
              class="chat-input-native"
              type="password"
              placeholder="비밀번호"
              autocomplete="new-password"
          />
        </div>

        <p v-if="shouldShowError('password')" class="field-message error">
          {{ fieldErrors.password }}
        </p>
      </section>

      <section class="form-section">
        <div class="section-head">
          <p class="section-title">프로필 정보</p>
          <span class="section-desc">채팅방에서 표시될 정보를 입력해주세요.</span>
        </div>

        <div
            class="field-shell"
            :class="{ error: shouldShowError('name') }"
        >
          <input
              v-model="name"
              class="chat-input-native"
              type="text"
              placeholder="이름"
              autocomplete="name"
          />
        </div>

        <p v-if="shouldShowError('name')" class="field-message error">
          {{ fieldErrors.name }}
        </p>

        <div
            class="field-shell"
            :class="{ error: shouldShowError('nickName') }"
        >
          <input
              v-model="nickName"
              class="chat-input-native"
              type="text"
              placeholder="닉네임"
          />
        </div>

        <p v-if="shouldShowError('nickName')" class="field-message error">
          {{ fieldErrors.nickName }}
        </p>

        <div class="gender-select">
          <button
              type="button"
              class="gender-chip"
              :class="{ active: gender === '남자' }"
              @click="gender = '남자'"
          >
            남자
          </button>

          <button
              type="button"
              class="gender-chip"
              :class="{ active: gender === '여자' }"
              @click="gender = '여자'"
          >
            여자
          </button>
        </div>

        <p v-if="shouldShowError('gender')" class="field-message error">
          {{ fieldErrors.gender }}
        </p>

        <div class="two-column">
          <div>
            <div
                class="field-shell"
                :class="{ error: shouldShowError('age') }"
            >
              <input
                  v-model="age"
                  class="chat-input-native"
                  type="number"
                  min="1"
                  max="120"
                  placeholder="나이"
              />
            </div>

            <p v-if="shouldShowError('age')" class="field-message error">
              {{ fieldErrors.age }}
            </p>
          </div>

          <div>
            <div class="date-field">
              <label class="date-label">생일</label>
              <VueDatePicker
                  v-model="birth"
                  locale="ko"
                  :enable-time-picker="false"
                  max-date="today"
                  type="date"
                  class="signup-date-picker"
              />
            </div>

            <p v-if="shouldShowError('birth')" class="field-message error">
              {{ fieldErrors.birth }}
            </p>
          </div>
        </div>

        <div
            class="field-shell"
            :class="{ error: shouldShowError('phoneNumber') }"
        >
          <input
              v-model="phoneNumber"
              class="chat-input-native"
              type="text"
              placeholder="전화번호"
              autocomplete="tel"
          />
        </div>

        <p v-if="shouldShowError('phoneNumber')" class="field-message error">
          {{ fieldErrors.phoneNumber }}
        </p>
      </section>

      <div class="signup-notice">
        <span class="notice-dot"></span>
        입력한 정보는 프로필과 로그인에 사용됩니다.
      </div>

      <v-btn
          block
          type="submit"
          class="signup-submit-btn"
          :loading="submitting"
          :disabled="submitting"
      >
        가입하고 시작하기
      </v-btn>
    </form>

    <p class="auth-link-text">
      이미 계정이 있으신가요?
      <router-link to="/">로그인 →</router-link>
    </p>
  </AuthLayout>
</template>

<script>
import moment from 'moment'
import api from '@/plugins/axios.js'
import AuthLayout from '@/components/layout/AuthLayout.vue'

const HOST = ''

export default {
  name: 'SignUp',
  components: {
    AuthLayout
  },
  data() {
    return {
      id: '',
      password: '',
      name: '',
      nickName: '',
      gender: '',
      age: '',
      birth: null,
      phoneNumber: '',

      submitTried: false,
      submitting: false,

      inputIdChecking: false,
      inputIdChecked: false,
      checkedInputId: '',
      inputIdCheckMessage: ''
    }
  },
  computed: {
    profileInitial() {
      const source = this.nickName || this.name || 'C'
      return source.slice(0, 1).toUpperCase()
    },

    normalizedId() {
      return this.id.trim()
    },

    fieldErrors() {
      const errors = {}

      if (!this.normalizedId) {
        errors.id = '아이디를 입력해주세요.'
      } else if (this.normalizedId.length < 5) {
        errors.id = '아이디는 5자 이상이어야 합니다.'
      } else if (!/^[a-zA-Z0-9_]+$/.test(this.normalizedId)) {
        errors.id = '아이디는 영문, 숫자, 언더스코어만 사용할 수 있습니다.'
      }

      if (!this.password) {
        errors.password = '비밀번호를 입력해주세요.'
      } else if (this.password.length < 6) {
        errors.password = '비밀번호는 6자 이상이어야 합니다.'
      }

      if (!this.name.trim()) {
        errors.name = '이름을 입력해주세요.'
      }

      if (!this.nickName.trim()) {
        errors.nickName = '닉네임을 입력해주세요.'
      }

      if (!this.gender) {
        errors.gender = '성별을 선택해주세요.'
      }

      const ageNumber = Number(this.age)
      if (!this.age) {
        errors.age = '나이를 입력해주세요.'
      } else if (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) {
        errors.age = '나이는 1~120 사이로 입력해주세요.'
      }

      if (!this.birth) {
        errors.birth = '생일을 선택해주세요.'
      }

      if (!this.phoneNumber.trim()) {
        errors.phoneNumber = '전화번호를 입력해주세요.'
      } else if (!/^010[0-9]{7,8}$/.test(this.phoneNumber.trim())) {
        errors.phoneNumber = '유효한 전화번호를 입력해주세요.'
      }

      return errors
    },

    isFormValid() {
      return Object.keys(this.fieldErrors).length === 0
    },

    isInputIdConfirmed() {
      return this.inputIdChecked && this.checkedInputId === this.normalizedId
    }
  },
  methods: {
    shouldShowError(fieldName) {
      return this.submitTried && !!this.fieldErrors[fieldName]
    },

    resetInputIdCheck() {
      if (this.inputIdChecked && this.normalizedId !== this.checkedInputId) {
        this.inputIdChecked = false
        this.checkedInputId = ''
        this.inputIdCheckMessage = '아이디가 변경되었습니다. 다시 중복 확인을 해주세요.'
      }
    },

    async checkInputId() {
      this.submitTried = false

      if (this.fieldErrors.id) {
        alert(this.fieldErrors.id)
        return
      }

      this.inputIdChecking = true

      try {
        const response = await api.post(HOST + '/v1/users/input-id/check', {
          inputId: this.normalizedId
        })

        const available = response.available

        if (available) {
          this.inputIdChecked = true
          this.checkedInputId = this.normalizedId
          this.inputIdCheckMessage = '사용 가능한 아이디입니다.'
        } else {
          this.inputIdChecked = false
          this.checkedInputId = ''
          this.inputIdCheckMessage = '이미 사용 중인 아이디입니다.'
        }
      } catch (e) {
        console.log('아이디 중복 확인 실패', e)

        this.inputIdChecked = false
        this.checkedInputId = ''
        this.inputIdCheckMessage = '아이디 중복 확인 중 오류가 발생했습니다.'

        const message = e.response?.data?.message || '아이디 중복 확인 중 오류가 발생했습니다.'
        alert(message)
      } finally {
        this.inputIdChecking = false
      }
    },

    async submitForm() {
      this.submitTried = true

      if (!this.isFormValid) {
        alert('입력값을 다시 확인해주세요.')
        return
      }

      if (!this.isInputIdConfirmed) {
        alert('아이디 중복확인을 해주세요.')
        return
      }

      const birthDate = moment(this.birth).format('YYYY-MM-DD')

      const signData = {
        id: this.normalizedId,
        password: this.password,
        name: this.name.trim(),
        phoneNumber: this.phoneNumber.trim(),
        nickName: this.nickName.trim(),
        birth: birthDate,
        gender: this.gender,
        age: Number(this.age)
      }

      this.submitting = true

      try {
        const response = await api.post(HOST + '/v1/users/register', signData)

        console.log('회원가입 성공', response)
        alert('회원가입 성공')
        this.$router.push('/')
      } catch (e) {
        console.log('회원가입 실패', e)

        const message = e.response?.data?.message || '회원가입에 실패했습니다.'
        alert(message)
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style scoped>
.signup-box {
  max-width: 460px;
  width: 100%;
  box-sizing: border-box;
}

.signup-header {
  margin-bottom: 18px;
}

.profile-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-radius: 18px;
  background: linear-gradient(135deg, #f3f8ff, #ffffff);
  border: 1px solid #e4efff;
}

.profile-avatar {
  width: 46px;
  height: 46px;
  border-radius: 16px;
  background: linear-gradient(135deg, #4aa3ff, #2274d8);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 800;
  box-shadow: 0 8px 18px rgba(34, 116, 216, 0.24);
  flex-shrink: 0;
}

.profile-info {
  min-width: 0;
}

.profile-name {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  color: #111827;
  letter-spacing: -0.4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.profile-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: #6b7280;
  letter-spacing: -0.3px;
}

.signup-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 2px;
}

.section-title {
  margin: 0;
  font-size: 13px;
  font-weight: 800;
  color: #111827;
  letter-spacing: -0.35px;
}

.section-desc {
  font-size: 11px;
  color: #9ca3af;
  letter-spacing: -0.25px;
}

.field-shell {
  height: 44px;
  border-radius: 14px;
  border: 1px solid #dfeaf7;
  background: #ffffff;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.04);
  transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease,
      background-color 0.15s ease;
}

.field-shell:hover {
  border-color: #bddaff;
}

.field-shell:focus-within {
  border-color: #4aa3ff;
  box-shadow: 0 0 0 3px rgba(74, 163, 255, 0.13);
}

.field-shell.error {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.08);
}

.chat-input-native {
  width: 100%;
  height: 100%;
  padding: 0 14px;
  border: none;
  outline: none;
  border-radius: 14px;
  background: transparent;
  color: #111827;
  font-size: 13px;
  letter-spacing: -0.2px;
}

.chat-input-native::placeholder {
  color: #a8b3c3;
}

.chat-input-native:-webkit-autofill,
.chat-input-native:-webkit-autofill:hover,
.chat-input-native:-webkit-autofill:focus,
.chat-input-native:-webkit-autofill:active {
  -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
  -webkit-text-fill-color: #111827 !important;
  transition: background-color 9999s ease-in-out 0s !important;
}

.field-message {
  margin: -6px 0 0 3px;
  font-size: 11px;
  line-height: 1.4;
  letter-spacing: -0.25px;
}

.field-message.success {
  color: #2274d8;
}

.field-message.error {
  color: #dc2626;
}

.input-check-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.input-check-field {
  flex: 1;
  min-width: 0;
}

.input-check-btn {
  height: 44px !important;
  min-width: 70px !important;
  padding: 0 12px !important;
  border-radius: 14px !important;
  background: #2274d8 !important;
  color: #ffffff !important;
  font-size: 12px !important;
  font-weight: 800 !important;
  letter-spacing: -0.3px;
  box-shadow: 0 6px 14px rgba(34, 116, 216, 0.2) !important;
}

.input-check-btn:hover {
  background: #1d66bf !important;
}

.input-check-btn.v-btn--disabled {
  background: #b9d7fb !important;
  color: #ffffff !important;
  box-shadow: none !important;
}

.gender-select {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.gender-chip {
  height: 42px;
  border: 1px solid #e6edf5;
  border-radius: 14px;
  background: #ffffff;
  color: #6b7280;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: -0.3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.gender-chip:hover {
  border-color: #bddaff;
  color: #2274d8;
  background: #fbfdff;
}

.gender-chip.active {
  border-color: #4aa3ff;
  background: #eef6ff;
  color: #2274d8;
  box-shadow: 0 0 0 3px rgba(74, 163, 255, 0.11);
}

.two-column {
  display: grid;
  grid-template-columns: 0.7fr 1.3fr;
  gap: 8px;
  align-items: start;
}

.date-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.date-label {
  font-size: 11px;
  font-weight: 800;
  color: #4b5563;
  letter-spacing: -0.3px;
}

.signup-date-picker :deep(.dp__input) {
  height: 44px !important;
  border-radius: 14px !important;
  border: 1px solid #dfeaf7 !important;
  background: #ffffff !important;
  color: #111827 !important;
  font-size: 13px !important;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.04) !important;
}

.signup-date-picker :deep(.dp__input:hover) {
  border-color: #bddaff !important;
}

.signup-date-picker :deep(.dp__input:focus) {
  border-color: #4aa3ff !important;
  box-shadow: 0 0 0 3px rgba(74, 163, 255, 0.13) !important;
}

.signup-notice {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 14px;
  background: #f8fbff;
  color: #6b7280;
  font-size: 11px;
  letter-spacing: -0.25px;
}

.notice-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #4aa3ff;
  flex-shrink: 0;
}

.signup-submit-btn {
  height: 46px !important;
  border-radius: 15px !important;
  background: linear-gradient(135deg, #4aa3ff, #2274d8) !important;
  color: #ffffff !important;
  font-size: 14px !important;
  font-weight: 900 !important;
  letter-spacing: -0.35px;
  box-shadow: 0 9px 20px rgba(34, 116, 216, 0.27) !important;
}

.signup-submit-btn:hover {
  filter: brightness(0.98);
}

.signup-submit-btn.v-btn--disabled {
  background: #d7e2ef !important;
  color: #ffffff !important;
  box-shadow: none !important;
}

.auth-link-text {
  margin-top: 14px;
  text-align: center;
  font-size: 13px;
  color: #6b7280;
  letter-spacing: -0.25px;
}

.auth-link-text a {
  color: #2274d8;
  font-weight: 800;
  text-decoration: none;
}

.auth-link-text a:hover {
  text-decoration: underline;
}

@media (max-width: 600px) {
  .profile-preview {
    padding: 12px;
  }

  .profile-avatar {
    width: 42px;
    height: 42px;
    border-radius: 14px;
    font-size: 18px;
  }

  .two-column {
    grid-template-columns: 1fr;
  }

  .input-check-row {
    gap: 6px;
  }

  .input-check-btn {
    min-width: 64px !important;
    padding: 0 10px !important;
  }
}
</style>
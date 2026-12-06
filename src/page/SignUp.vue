<template>
  <AuthLayout title="회원가입" boxClass="auth-scroll-box signup-box">
    <div class="signup-page">
      <div class="signup-profile-card">
        <div class="profile-avatar">
          {{ profileInitial }}
        </div>

        <div class="profile-info">
          <p class="profile-name">
            {{ nickName || '프로필을 만들어주세요' }}
          </p>
          <p class="profile-sub">
            Chatalk에서 사용할 계정과 프로필 정보를 입력해주세요.
          </p>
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

            <button
                type="button"
                class="input-check-btn"
                :disabled="inputIdChecking || !normalizedId"
                @click="checkInputId"
            >
              {{ inputIdChecking ? '확인 중' : '확인' }}
            </button>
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
            <div class="compact-field">
              <label class="compact-label">나이</label>

              <div
                  class="field-shell"
                  :class="{ error: shouldShowError('age') }"
              >
                <input
                    :value="age"
                    class="chat-input-native age-input"
                    type="text"
                    placeholder="생일 선택 시 자동 계산"
                    readonly
                />
              </div>

              <p v-if="shouldShowError('age')" class="field-message error">
                {{ fieldErrors.age }}
              </p>
            </div>

            <div class="compact-field">
              <label class="compact-label">생일</label>

              <VueDatePicker
                  v-model="birth"
                  locale="ko"
                  :enable-time-picker="false"
                  :max-date="new Date()"
                  type="date"
                  class="signup-date-picker"
                  @update:model-value="handleBirthChange"
              />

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

        <button
            type="submit"
            class="signup-submit-btn"
            :disabled="submitting"
        >
          {{ submitting ? '가입 처리 중...' : '가입하고 시작하기' }}
        </button>
      </form>

      <p class="auth-link-text">
        이미 계정이 있으신가요?
        <router-link to="/">로그인 →</router-link>
      </p>
    </div>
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

    normalizedPhoneNumber() {
      return this.phoneNumber.trim().replaceAll('-', '')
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

      if (!this.normalizedPhoneNumber) {
        errors.phoneNumber = '전화번호를 입력해주세요.'
      } else if (!/^010[0-9]{7,8}$/.test(this.normalizedPhoneNumber)) {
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

    handleBirthChange(selectedBirth) {
      this.birth = selectedBirth

      if (!selectedBirth) {
        this.age = ''
        return
      }

      this.age = String(this.calculateAge(selectedBirth))
    },

    calculateAge(birthDate) {
      const birth = moment(birthDate)
      const today = moment()

      if (!birth.isValid()) {
        return ''
      }

      let age = today.year() - birth.year()
      const birthdayThisYear = birth.clone().year(today.year())

      if (today.isBefore(birthdayThisYear, 'day')) {
        age -= 1
      }

      return Math.max(age, 0)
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

      const signData = {
        id: this.normalizedId,
        password: this.password,
        name: this.name.trim(),
        phoneNumber: this.normalizedPhoneNumber,
        nickName: this.nickName.trim(),
        birth: moment(this.birth).format('YYYY-MM-DD'),
        gender: this.gender,
        age: Number(this.age)
      }

      this.submitting = true

      try {
        await api.post(HOST + '/v1/users/register', signData)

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

<style scoped src="@/assets/css/auth-signup.css"></style>
<style scoped>
.dp__theme_light {
  --dp-primary-color: #4a90e2;
  --dp-primary-text-color: #ffffff;
  --dp-hover-color: #eef6ff;
  --dp-hover-text-color: #1e293b;
  --dp-border-color: #d9e6f5;
  --dp-menu-border-color: #d9e6f5;
  --dp-border-color-hover: #7fb2f4;
  --dp-border-radius: 16px;
  --dp-font-family: inherit;
}

.dp__menu {
  border: 1px solid #d9e6f5 !important;
  border-radius: 18px !important;
  box-shadow: 0 18px 45px rgba(38, 78, 126, 0.16) !important;
  overflow: hidden !important;
}

.dp__calendar_header {
  color: #64748b !important;
  font-size: 12px !important;
  font-weight: 800 !important;
}

.dp__month_year_select {
  border-radius: 12px !important;
  color: #1e293b !important;
  font-weight: 800 !important;
}

.dp__month_year_select:hover {
  background: #eef6ff !important;
}

.dp__calendar_item {
  font-size: 13px !important;
}

.dp__cell_inner {
  border-radius: 12px !important;
  font-weight: 700 !important;
}

.dp__cell_inner:hover {
  background: #eef6ff !important;
  color: #2f80ed !important;
}

.dp__today {
  border: 1px solid #7fb2f4 !important;
  color: #2f80ed !important;
}

.dp__active_date {
  background: linear-gradient(135deg, #6aa8ef 0%, #4a90e2 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 8px 16px rgba(74, 144, 226, 0.22) !important;
}

.dp__action_row {
  padding: 10px 12px !important;
  border-top: 1px solid #eef2f7 !important;
}

.dp__action_button {
  border-radius: 12px !important;
  font-weight: 800 !important;
}

.dp__action_select {
  background: #4a90e2 !important;
  color: #ffffff !important;
}

.dp__action_cancel {
  color: #64748b !important;
}


</style>
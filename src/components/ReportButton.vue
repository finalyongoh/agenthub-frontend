<script setup>
import { Flag, X } from '@lucide/vue'
import { computed, reactive, ref } from 'vue'
import { isAuthenticated, reportApi } from '@/lib/api'

const props = defineProps({
  targetType: {
    type: String,
    required: true,
  },
  targetId: {
    type: [String, Number],
    default: '',
  },
  label: {
    type: String,
    default: 'Report',
  },
  iconOnly: {
    type: Boolean,
    default: false,
  },
  compact: {
    type: Boolean,
    default: false,
  },
})

const categories = [
  { value: 'SPAM', label: '스팸 / 광고' },
  { value: 'ABUSE', label: '욕설 / 혐오 / 괴롭힘' },
  { value: 'INAPPROPRIATE', label: '부적절한 내용' },
  { value: 'MISLEADING', label: '허위 정보 / 오해 유발' },
  { value: 'COPYRIGHT', label: '저작권 침해' },
  { value: 'OTHER', label: '기타' },
]

const open = ref(false)
const submitting = ref(false)
const message = ref('')
const error = ref('')
const form = reactive({
  category: categories[0].value,
  reason: '',
})

const canReport = computed(() => Boolean(props.targetId))

function openModal() {
  message.value = ''
  error.value = ''
  if (!isAuthenticated.value) {
    error.value = '로그인 후 신고할 수 있습니다.'
    open.value = true
    return
  }
  if (!canReport.value) {
    error.value = '아직 신고할 수 있는 대상이 없습니다.'
    open.value = true
    return
  }
  open.value = true
}

function closeModal() {
  if (submitting.value) return
  open.value = false
}

async function submitReport() {
  error.value = ''
  message.value = ''

  if (!isAuthenticated.value) {
    error.value = '로그인 후 신고할 수 있습니다.'
    return
  }
  if (!canReport.value) {
    error.value = '아직 신고할 수 있는 대상이 없습니다.'
    return
  }
  if (!form.reason.trim()) {
    error.value = '신고 사유를 입력해주세요.'
    return
  }

  submitting.value = true
  try {
    await reportApi.create({
      targetType: props.targetType,
      targetId: props.targetId,
      category: form.category,
      reason: form.reason.trim(),
    })
    form.reason = ''
    message.value = '신고가 접수되었습니다.'
  } catch (requestError) {
    error.value = requestError.message || '신고 접수에 실패했습니다.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="report-widget">
    <button
      class="report-trigger"
      :class="{ 'icon-only': iconOnly, compact }"
      type="button"
      :title="label"
      :aria-label="label"
      @click="openModal"
    >
      <Flag :size="16" />
      <span v-if="!iconOnly">{{ label }}</span>
    </button>

    <Teleport to="body">
      <div v-if="open" class="report-backdrop" @click.self="closeModal">
        <section
          class="report-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-title"
        >
          <button
            class="report-close"
            type="button"
            aria-label="Close report dialog"
            @click="closeModal"
          >
            <X :size="18" />
          </button>

          <p class="report-eyebrow">Content report</p>
          <h2 id="report-title">신고하기</h2>
          <p class="report-copy">검토가 필요한 항목과 신고 사유를 남겨주세요.</p>

          <form class="report-form" @submit.prevent="submitReport">
            <label>
              신고 항목
              <select
                v-model="form.category"
                :disabled="submitting || !isAuthenticated || !canReport"
              >
                <option
                  v-for="category in categories"
                  :key="category.value"
                  :value="category.value"
                >
                  {{ category.label }}
                </option>
              </select>
            </label>

            <label>
              신고 사유
              <textarea
                v-model="form.reason"
                :disabled="submitting || !isAuthenticated || !canReport"
                maxlength="2000"
                placeholder="어떤 부분이 문제인지 구체적으로 작성해주세요."
              />
            </label>

            <p v-if="error" class="report-error">{{ error }}</p>
            <p v-if="message" class="report-success">{{ message }}</p>

            <div class="report-actions">
              <button class="report-secondary" type="button" @click="closeModal">닫기</button>
              <button
                class="report-primary"
                type="submit"
                :disabled="submitting || !isAuthenticated || !canReport"
              >
                {{ submitting ? '접수 중...' : '신고 접수' }}
              </button>
            </div>
          </form>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.report-widget {
  display: inline-flex;
}

.report-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: rgba(239, 68, 68, 0.08);
  color: #ef4444;
  padding: 0.38rem 0.68rem;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 800;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    background 0.2s ease;
}

.report-trigger.icon-only {
  width: 1.35rem;
  height: 1.35rem;
  justify-content: center;
  border-color: transparent;
  background: transparent;
  color: var(--text-dim);
  padding: 0;
}

.report-trigger.compact {
  gap: 0.32rem;
  padding: 0.24rem 0.48rem;
  border-color: rgba(239, 68, 68, 0.2);
  background: rgba(239, 68, 68, 0.06);
  font-size: 0.72rem;
  font-weight: 800;
}

.report-trigger.compact svg {
  width: 0.82rem;
  height: 0.82rem;
}

.report-trigger.icon-only svg {
  width: 0.9rem;
  height: 0.9rem;
}

.report-trigger.icon-only:hover {
  border-color: transparent;
  background: transparent;
  color: #ef4444;
}

.report-trigger:hover {
  border-color: rgba(239, 68, 68, 0.55);
  color: #dc2626;
  background: rgba(239, 68, 68, 0.14);
}

.report-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  place-items: center;
  padding: 1.5rem;
  background: rgba(15, 23, 42, 0.56);
  backdrop-filter: blur(2px);
}

.report-modal {
  position: relative;
  width: min(520px, 100%);
  border: 1px solid var(--border);
  border-radius: 28px;
  background: #ffffff;
  color: #17202a;
  box-shadow: 0 28px 80px rgba(15, 23, 42, 0.34);
  padding: 2rem;
}

:root[data-theme='dark'] .report-modal {
  background: #101827;
  color: #eef6ff;
}

.report-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: var(--surface-soft);
  color: var(--muted);
  cursor: pointer;
}

.report-eyebrow {
  margin: 0 0 0.5rem;
  color: var(--accent);
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.report-modal h2 {
  margin: 0;
  font-size: clamp(1.8rem, 4vw, 2.4rem);
}

.report-copy {
  margin: 0.6rem 0 1.5rem;
  color: var(--muted);
}

.report-form {
  display: grid;
  gap: 1rem;
}

.report-form label {
  display: grid;
  gap: 0.5rem;
  color: inherit;
  font-weight: 800;
}

.report-form select,
.report-form textarea {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: 18px;
  background: #f8fbfe;
  color: #17202a;
  font: inherit;
  padding: 0.85rem 1rem;
}

:root[data-theme='dark'] .report-form select,
:root[data-theme='dark'] .report-form textarea {
  background: #162235;
  color: #eef6ff;
}

.report-form select {
  cursor: pointer;
}

.report-form textarea {
  min-height: 140px;
  resize: vertical;
}

.report-error,
.report-success {
  margin: 0;
  font-weight: 700;
}

.report-error {
  color: #ef4444;
}

.report-success {
  color: #0f9f6e;
}

.report-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.report-primary,
.report-secondary {
  border-radius: 999px;
  padding: 0.75rem 1.1rem;
  font: inherit;
  font-weight: 800;
  cursor: pointer;
}

.report-primary {
  border: 1px solid var(--accent);
  background: var(--accent);
  color: white;
}

.report-primary:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.report-secondary {
  border: 1px solid var(--border);
  background: var(--surface-soft);
  color: var(--muted);
}
</style>

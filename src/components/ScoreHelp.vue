<script setup>
const description =
  'Agent Score는 실제 성능을 보장하는 점수가 아닙니다.\nAI/agent 구현 근거, 평가·벤치마크, 재현성, 운영 품질, 커뮤니티 신호를 함께 반영한 0~90 탐색 점수입니다.'
</script>

<template>
  <span class="score-help" tabindex="0" :aria-label="description">
    <span class="score-help-mark">?</span>
    <span class="score-help-tooltip" role="tooltip">
      <span>Agent Score는 실제 성능을 보장하는 점수가 아닙니다.</span>
      <span
        >AI/agent 구현 근거, 평가·벤치마크, 재현성, 운영 품질, 커뮤니티 신호를 함께 반영한 0~90 탐색
        점수입니다.</span
      >
    </span>
  </span>
</template>

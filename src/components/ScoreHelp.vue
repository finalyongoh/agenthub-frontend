<script setup>
const description = 'Agent Score는 실제 성능을 보장하는 점수가 아닙니다.\nAI/agent 기능이 실제로 구현되어 있고 benchmark·eval·테스트·재현 방법 같은 성능 근거가 얼마나 잘 갖춰져 있는지를 나타냅니다.'
</script>

<template>
  <span class="score-help" tabindex="0" :aria-label="description">
    ?
    <span class="score-help-tooltip" role="tooltip">
      <span>Agent Score는 실제 성능을 보장하는 점수가 아닙니다.</span>
      <span>AI/agent 기능이 실제로 구현되어 있고 benchmark·eval·테스트·재현 방법 같은 성능 근거가 얼마나 잘 갖춰져 있는지를 나타냅니다.</span>
    </span>
  </span>
</template>

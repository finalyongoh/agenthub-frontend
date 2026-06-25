const PRESENTATION_ONLY_PATTERNS = [
  '발표에서는',
  '시연',
  '데모',
  '메시지가 선명',
  '화면을 보여주',
  '어떤 문제를 자동화하는가',
]

export const DEFAULT_WEEKLY_INSIGHT =
  '이번 주 AI agent 생태계에서는 MCP, 코딩 에이전트, 브라우저 자동화처럼 개발자의 작업 흐름과 직접 연결되는 도구들이 주목받고 있습니다.'

export function textValue(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function sanitizeInsightText(value, fallback = DEFAULT_WEEKLY_INSIGHT) {
  const text = textValue(value)
  if (!text) return fallback

  const isPresentationOnly = PRESENTATION_ONLY_PATTERNS.some((pattern) => text.includes(pattern))
  return isPresentationOnly ? fallback : text
}

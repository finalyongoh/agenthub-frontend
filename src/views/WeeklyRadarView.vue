<script setup>
import { ChartLine, Flame, GitBranch, Radar, Sparkles, TrendingUp } from '@lucide/vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { fallbackRepositories } from '@/lib/mockData'

const featuredRepositories = fallbackRepositories.slice(0, 3)

const chartSignals = [
  { label: 'Agents', value: 92 },
  { label: 'RAG', value: 76 },
  { label: 'Local SLM', value: 68 },
  { label: 'Datasets', value: 54 },
  { label: 'Eval', value: 47 },
]

const recommendations = [
  {
    title: 'Track MCP-compatible tooling',
    body: 'Fast-moving repositories are adding protocol adapters and agent runtime glue before they add larger model abstractions.',
  },
  {
    title: 'Prioritize edge retrieval',
    body: 'Compact embeddings, local indexes, and low-latency Rust services are showing stronger weekly velocity than hosted-only stacks.',
  },
  {
    title: 'Watch evaluation datasets',
    body: 'Multimodal agent benchmarks are becoming the proving ground for orchestration quality and tool-use reliability.',
  },
]
</script>

<template>
  <PublicLayout>
    <main class="report-shell">
      <article class="report-article">
        <header class="report-header">
          <div class="report-meta-line">
            <span class="report-badge">Weekly Radar</span>
            <span>June 14, 2026</span>
          </div>

          <h1>Weekly Trends in AI Open Source</h1>
          <p>
            AgentHub tracks repository velocity, topic drift, and maintainer activity to surface the open-source AI projects
            shaping the frontier this week.
          </p>

          <div class="author-meta">
            <div class="author-avatar">AH</div>
            <div>
              <strong>AgentHub Intelligence</strong>
              <span>Open-source signal desk</span>
            </div>
          </div>
        </header>

        <section class="intelligence-block">
          <div class="report-section-title">
            <Sparkles :size="24" />
            <h2>MCP is eating the tooling layer</h2>
          </div>
          <p>
            The strongest growth is clustering around repositories that make AI systems easier to compose: protocol bridges,
            multi-agent coordination primitives, and local retrieval services. Tooling projects are outpacing monolithic model
            repos because teams need deployment leverage, not just larger checkpoints.
          </p>
          <div class="report-signal-row">
            <span><TrendingUp :size="17" /> +42% local runtime activity</span>
            <span><GitBranch :size="17" /> +31% orchestration forks</span>
          </div>
        </section>

        <section class="report-section">
          <div class="report-section-title">
            <Flame :size="24" />
            <h2>Repositories driving the shift</h2>
          </div>

          <div class="report-repo-grid">
            <article v-for="repository in featuredRepositories" :key="repository.id" class="report-mini-card">
              <div class="report-mini-head">
                <span class="repo-logo">{{ repository.owner.slice(0, 3) }}</span>
                <div>
                  <strong>{{ repository.name }}</strong>
                  <span>{{ repository.agentCategory }}</span>
                </div>
              </div>
              <p>{{ repository.description }}</p>
              <div class="report-stat-row">
                <span>{{ repository.language }}</span>
                <span>{{ repository.stars.toLocaleString() }} stars</span>
              </div>
            </article>
          </div>
        </section>

        <section class="report-section split-report">
          <div>
            <div class="report-section-title">
              <ChartLine :size="24" />
              <h2>Momentum map</h2>
            </div>
            <p>
              Agentic frameworks remain the clearest breakout category, but retrieval and local SLM infrastructure are closing
              the gap as teams push AI features closer to the edge.
            </p>
          </div>

          <div class="report-chart" aria-label="Weekly open-source AI signal chart">
            <div v-for="signal in chartSignals" :key="signal.label" class="report-bar-wrap">
              <div class="report-bar" :style="{ height: `${signal.value}%` }"></div>
              <span>{{ signal.label }}</span>
            </div>
          </div>
        </section>

        <section class="report-section">
          <div class="report-section-title">
            <Radar :size="24" />
            <h2>Radar recommendations</h2>
          </div>

          <div class="recommendation-grid">
            <article v-for="item in recommendations" :key="item.title" class="recommendation-card">
              <strong>{{ item.title }}</strong>
              <p>{{ item.body }}</p>
            </article>
          </div>
        </section>
      </article>
    </main>
  </PublicLayout>
</template>

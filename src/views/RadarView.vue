<script setup>
import { ChartLine, Radar, TrendingUp } from '@lucide/vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
</script>

<template>
  <PublicLayout>
    <main class="page-shell">
      <section class="page-hero compact-hero">
        <div>
          <p class="section-kicker">Signal desk</p>
          <h1>Radar for ecosystem trends and repository growth signals</h1>
        </div>
        <div class="hero-stat">
          <TrendingUp :size="20" />
          <strong>7d</strong>
          <span>Trend window</span>
        </div>
      </section>

      <section class="radar-grid">
        <article class="brief-card tall">
          <h2><Radar :size="22" /> Ecosystem pulse</h2>
          <div class="pulse-item">
            <strong>Inference runtimes</strong>
            <span>Rust and local-first serving repos are accelerating faster than hosted stacks.</span>
          </div>
          <div class="pulse-item">
            <strong>Agent orchestration</strong>
            <span>Smaller modular frameworks are gaining traction over monolithic toolkits.</span>
          </div>
          <div class="pulse-item">
            <strong>Dataset tooling</strong>
            <span>Synthetic labeling pipelines are seeing renewed interest after multimodal releases.</span>
          </div>
        </article>

        <article class="brief-card tall chart-card">
          <h2><ChartLine :size="22" /> Velocity snapshot</h2>
          <div class="chart-surface">
            <div class="bar" style="height: 54%"></div>
            <div class="bar" style="height: 70%"></div>
            <div class="bar" style="height: 60%"></div>
            <div class="bar" style="height: 88%"></div>
            <div class="bar" style="height: 96%"></div>
            <div class="bar" style="height: 78%"></div>
          </div>
          <p>Rolling 7-day growth index across tracked repositories.</p>
        </article>
      </section>

      <section class="notification-panel">
        <div class="section-title">
          <h2>What Radar Measures</h2>
        </div>
        <div class="radar-explain-grid">
          <article class="metric-card">
            <span>Growth speed</span>
            <strong>Stars and forks</strong>
          </article>
          <article class="metric-card">
            <span>Project activity</span>
            <strong>README and releases</strong>
          </article>
          <article class="metric-card">
            <span>Topic movement</span>
            <strong>Language and AI tags</strong>
          </article>
        </div>
      </section>
    </main>
  </PublicLayout>
</template>

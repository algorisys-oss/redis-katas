import { createSignal, For } from 'solid-js'
import './app.css'
import fundamentalsMarkdown from '../../exercises/01-fundamentals.md?raw'
import dataStructuresMarkdown from '../../exercises/02-data-structures.md?raw'
import modelingMarkdown from '../../exercises/03-modeling.md?raw'
import atomicityMarkdown from '../../exercises/04-atomicity-and-transactions.md?raw'
import luaMarkdown from '../../exercises/05-lua-and-server-side-logic.md?raw'
import persistenceMarkdown from '../../exercises/06-persistence-and-durability.md?raw'
import cachingMarkdown from '../../exercises/07-caching-patterns.md?raw'
import pubSubMarkdown from '../../exercises/08-pub-sub-and-streams.md?raw'
import advancedMarkdown from '../../exercises/09-advanced-redis-features.md?raw'
import locksMarkdown from '../../exercises/10-locks-and-coordination.md?raw'
import distributedLocksMarkdown from '../../exercises/11-distributed-locking.md?raw'
import failureMarkdown from '../../exercises/12-reliability-under-failure.md?raw'
import highAvailabilityMarkdown from '../../exercises/13-replication-sentinel-and-high-availability.md?raw'
import clusteringMarkdown from '../../exercises/14-clustering-and-sharding.md?raw'
import performanceMarkdown from '../../exercises/15-performance-and-observability.md?raw'
import capstoneMarkdown from '../../exercises/16-capstone-scenarios.md?raw'
import MarkdownRenderer from './markdown-renderer'

const exerciseList = [
  {
    id: '01',
    title: 'fundamentals',
    summary: 'Strings, counters, keys, TTLs, and the first Redis round-trip from Elixir.',
    path: 'exercises/01-fundamentals.md',
    markdown: fundamentalsMarkdown,
  },
  {
    id: '02',
    title: 'data structures',
    summary: 'Lists, sets, sorted sets, and hashes through practical Redis examples.',
    path: 'exercises/02-data-structures.md',
    markdown: dataStructuresMarkdown,
  },
  {
    id: '03',
    title: 'modeling',
    summary: 'Key design, denormalization, TTL-aware modeling, and secondary indexes.',
    path: 'exercises/03-modeling.md',
    markdown: modelingMarkdown,
  },
  {
    id: '04',
    title: 'atomicity and transactions',
    summary: 'Race conditions, optimistic locking, and Redis transaction workflows.',
    path: 'exercises/04-atomicity-and-transactions.md',
    markdown: atomicityMarkdown,
  },
  {
    id: '05',
    title: 'lua and server-side logic',
    summary: 'Atomic multi-step workflows with Redis scripts.',
    path: 'exercises/05-lua-and-server-side-logic.md',
    markdown: luaMarkdown,
  },
  {
    id: '06',
    title: 'persistence and durability',
    summary: 'Snapshots, AOF, restart behavior, and Redis durability tradeoffs.',
    path: 'exercises/06-persistence-and-durability.md',
    markdown: persistenceMarkdown,
  },
  {
    id: '07',
    title: 'caching patterns',
    summary: 'Cache-aside flows, invalidation, TTLs, and Redis with PostgreSQL.',
    path: 'exercises/07-caching-patterns.md',
    markdown: cachingMarkdown,
  },
  {
    id: '08',
    title: 'pub/sub and streams',
    summary: 'Transient messaging versus replayable event processing with Redis.',
    path: 'exercises/08-pub-sub-and-streams.md',
    markdown: pubSubMarkdown,
  },
  {
    id: '09',
    title: 'advanced redis features',
    summary: 'Pipelines, HyperLogLog, bitmaps, geospatial commands, and more.',
    path: 'exercises/09-advanced-redis-features.md',
    markdown: advancedMarkdown,
  },
  {
    id: '10',
    title: 'locks and coordination',
    summary: 'Single-deployment coordination with leases, ownership, and safe release.',
    path: 'exercises/10-locks-and-coordination.md',
    markdown: locksMarkdown,
  },
  {
    id: '11',
    title: 'distributed locking',
    summary: 'Distributed coordination, Redlock-style tradeoffs, and failure assumptions.',
    path: 'exercises/11-distributed-locking.md',
    markdown: distributedLocksMarkdown,
  },
  {
    id: '12',
    title: 'reliability under failure',
    summary: 'Crashes, retries, idempotency, and recovery behavior under failure.',
    path: 'exercises/12-reliability-under-failure.md',
    markdown: failureMarkdown,
  },
  {
    id: '13',
    title: 'replication, sentinel, and high availability',
    summary: 'Replication, failover, Sentinel, and client behavior during topology changes.',
    path: 'exercises/13-replication-sentinel-and-high-availability.md',
    markdown: highAvailabilityMarkdown,
  },
  {
    id: '14',
    title: 'clustering and sharding',
    summary: 'Hash slots, cluster-aware clients, and scaling beyond one Redis node.',
    path: 'exercises/14-clustering-and-sharding.md',
    markdown: clusteringMarkdown,
  },
  {
    id: '15',
    title: 'performance and observability',
    summary: 'Inspect workloads, tune memory and latency, and observe Redis in action.',
    path: 'exercises/15-performance-and-observability.md',
    markdown: performanceMarkdown,
  },
  {
    id: '16',
    title: 'capstone scenarios',
    summary: 'Realistic end-to-end exercises that combine multiple Redis concepts.',
    path: 'exercises/16-capstone-scenarios.md',
    markdown: capstoneMarkdown,
  },
]

const focusAreas = [
  'beginner-to-distributed curriculum',
  'technical explanations plus live coding',
  'docker-based infrastructure',
  'solidjs frontend and elixir backend',
]

function App() {
  const [selectedExerciseId, setSelectedExerciseId] = createSignal(exerciseList[0].id)
  const selectedExercise = () =>
    exerciseList.find((exercise) => exercise.id === selectedExerciseId()) ?? exerciseList[0]

  return (
    <main class="landing-shell">
      <section class="hero-grid">
        <div class="space-y-6">
          <span class="eyebrow-pill">redis katas</span>
          <div class="space-y-4">
            <h1 class="hero-title">
              Learn Redis from first key to distributed coordination.
            </h1>
            <p class="hero-copy">
              A hands-on curriculum with technical explanations, live coding, Docker-based
              infrastructure, and room to compare multiple backends starting with Elixir.
            </p>
          </div>

          <div class="flex flex-wrap gap-3">
            <a class="action-link action-link--primary" href="#katas">
              Explore katas
            </a>
            <a class="action-link action-link--secondary" href="#stack">
              View stack
            </a>
          </div>
        </div>

        <aside class="panel-card" id="stack">
          <p class="section-label">track snapshot</p>
          <dl class="space-y-5">
            <div>
              <dt class="stat-label">current backend</dt>
              <dd class="stat-value">elixir</dd>
            </div>
            <div>
              <dt class="stat-label">frontend stack</dt>
              <dd class="stat-value">solidjs + tailwind css</dd>
            </div>
            <div>
              <dt class="stat-label">delivery style</dt>
              <dd class="stat-value">concepts, coding, tests, failure analysis</dd>
            </div>
            <div>
              <dt class="stat-label">current scope</dt>
              <dd class="stat-value">{exerciseList.length} kata files</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section class="section-stack">
        <div class="section-heading">
          <p class="section-label">principles</p>
          <h2 class="section-title">Built for guided practice, not passive reading.</h2>
        </div>

        <div class="feature-grid">
          {focusAreas.map((item) => (
            <article class="feature-card">
              <span class="feature-dot" aria-hidden="true"></span>
              <p class="feature-copy">{item}</p>
            </article>
          ))}
        </div>
      </section>

      <section class="section-stack" id="katas">
        <div class="section-heading">
          <p class="section-label">katas</p>
          <h2 class="section-title">Markdown-first exercises with predictable filenames.</h2>
        </div>

        <div class="exercise-layout">
          <div class="exercise-list">
            <For each={exerciseList}>
              {(exercise) => (
                <button
                  type="button"
                  class="exercise-card"
                  classList={{ 'exercise-card--active': exercise.id === selectedExerciseId() }}
                  onClick={() => setSelectedExerciseId(exercise.id)}
                >
                  <div class="exercise-card__header">
                    <span class="exercise-badge">{exercise.id}</span>
                    <span class="exercise-link">{exercise.title}</span>
                  </div>
                  <p class="exercise-copy">{exercise.summary}</p>
                  <p class="exercise-meta">{exercise.path}</p>
                </button>
              )}
            </For>
          </div>

          <article class="kata-reader">
            <div class="kata-reader__header">
              <p class="section-label">current kata</p>
              <h3 class="kata-reader__title">
                {selectedExercise().id} {selectedExercise().title}
              </h3>
              <p class="kata-reader__meta">{selectedExercise().path}</p>
            </div>

            <MarkdownRenderer markdown={selectedExercise().markdown} />
          </article>
        </div>
      </section>
    </main>
  )
}

export default App

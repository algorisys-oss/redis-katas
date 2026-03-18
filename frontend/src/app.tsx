import { createSignal, For } from 'solid-js'
import './app.css'
import fundamentalsMarkdown from '../../exercises/01-fundamentals.md?raw'
import MarkdownRenderer from './markdown-renderer'

const exerciseList = [
  {
    id: '01',
    title: 'fundamentals',
    summary: 'Strings, counters, keys, TTLs, and the first Redis round-trip from Elixir.',
    path: 'exercises/01-fundamentals.md',
    markdown: fundamentalsMarkdown,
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

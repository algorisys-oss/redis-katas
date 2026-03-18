import { createEffect, createMemo, createSignal, For, Show, onCleanup } from 'solid-js'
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

type Route =
  | { view: 'home' }
  | { view: 'kata'; slug: string }

type PlaygroundDemo = {
  label: string
  prompt: string
  command: string
  output: string
}

type PlaygroundDefinition = {
  title: string
  summary: string
  checklist: string[]
  demos: PlaygroundDemo[]
}

type Exercise = {
  id: string
  slug: string
  group: 'foundations' | 'core' | 'distributed' | 'capstone'
  title: string
  summary: string
  path: string
  markdown: string
  playground: PlaygroundDefinition
}

type ConsoleEntry = {
  kind: 'command' | 'output'
  text: string
}

type PlaygroundApiResponse = {
  command?: string
  output?: string
  message?: string
  error?: string
}

const exercises: Exercise[] = [
  {
    id: '01',
    slug: 'fundamentals',
    group: 'foundations',
    title: 'fundamentals',
    summary: 'Strings, counters, keys, TTLs, and the first Redis round-trip from Elixir.',
    path: 'exercises/01-fundamentals.md',
    markdown: fundamentalsMarkdown,
    playground: {
      title: 'Redis basics lab',
      summary: 'Practice the first Redis round-trips and inspect how keys behave over time.',
      checklist: [
        'write and read a string key',
        'increment a counter twice',
        'store a key with a short TTL',
      ],
      demos: [
        {
          label: 'ping redis',
          prompt: 'Verify the shared Redis connection before touching data.',
          command: 'RedisKatas.ping()',
          output: '{:ok, "PONG"}',
        },
        {
          label: 'store and read a key',
          prompt: 'Set a value and read it back through the fundamentals module.',
          command:
            'RedisKatas.Fundamentals.set("greeting", "hello")\nRedisKatas.Fundamentals.get("greeting")',
          output: '{:ok, "OK"}\n{:ok, "hello"}',
        },
        {
          label: 'increment a counter',
          prompt: 'Use Redis as a counter and observe the returned integers.',
          command:
            'RedisKatas.Fundamentals.incr("visits")\nRedisKatas.Fundamentals.incr("visits")',
          output: '{:ok, 1}\n{:ok, 2}',
        },
        {
          label: 'set a ttl',
          prompt: 'Store a key that expires automatically and inspect its TTL.',
          command:
            'RedisKatas.Fundamentals.set_with_ttl("flash", "soon-gone", 5)\nRedisKatas.Fundamentals.ttl("flash")',
          output: '{:ok, "OK"}\n{:ok, 5}',
        },
      ],
    },
  },
  {
    id: '02',
    slug: 'data-structures',
    group: 'foundations',
    title: 'data structures',
    summary: 'Lists, sets, sorted sets, and hashes through practical Redis examples.',
    path: 'exercises/02-data-structures.md',
    markdown: dataStructuresMarkdown,
    playground: {
      title: 'Structures lab',
      summary: 'Switch between queue, set, ranking, and hash-oriented operations.',
      checklist: ['push onto a list', 'add unique members to a set', 'rank items in a sorted set'],
      demos: [
        {
          label: 'queue with a list',
          prompt: 'Model recent jobs with ordered push and pop operations.',
          command: 'LPUSH jobs "job-1"\nLPUSH jobs "job-2"\nLRANGE jobs 0 -1',
          output: '["job-2", "job-1"]',
        },
        {
          label: 'unique members with a set',
          prompt: 'Use a set when duplicates should disappear automatically.',
          command: 'SADD tags redis redis elixir\nSMEMBERS tags',
          output: '["elixir", "redis"]',
        },
        {
          label: 'ranking with a sorted set',
          prompt: 'Attach scores to members and read the leaderboard in order.',
          command: 'ZADD leaderboard 10 alice 20 bob\nZREVRANGE leaderboard 0 -1 WITHSCORES',
          output: '["bob", "20", "alice", "10"]',
        },
      ],
    },
  },
  {
    id: '03',
    slug: 'modeling',
    group: 'foundations',
    title: 'modeling',
    summary: 'Key design, denormalization, TTL-aware modeling, and secondary indexes.',
    path: 'exercises/03-modeling.md',
    markdown: modelingMarkdown,
    playground: {
      title: 'Modeling lab',
      summary: 'Practice naming keys and building small read/write access patterns.',
      checklist: ['define a key naming convention', 'add a secondary index', 'include TTL where it fits'],
      demos: [
        {
          label: 'session model',
          prompt: 'Store a session hash and index it by user.',
          command:
            'HSET session:abc user_id 42 status active\nSADD user-sessions:42 session:abc\nEXPIRE session:abc 3600',
          output: 'session hash stored\nuser index updated\nsession expires in one hour',
        },
        {
          label: 'cart lookup',
          prompt: 'Model a shopping cart by user and item count.',
          command: 'HSET cart:42 sku-1 2 sku-9 1\nHGETALL cart:42',
          output: '["sku-1", "2", "sku-9", "1"]',
        },
      ],
    },
  },
  {
    id: '04',
    slug: 'atomicity-and-transactions',
    group: 'core',
    title: 'atomicity and transactions',
    summary: 'Race conditions, optimistic locking, and Redis transaction workflows.',
    path: 'exercises/04-atomicity-and-transactions.md',
    markdown: atomicityMarkdown,
    playground: {
      title: 'Transaction lab',
      summary: 'Walk through a conflict and then fix it with Redis transaction patterns.',
      checklist: ['spot a read-modify-write race', 'wrap a flow in MULTI/EXEC', 'retry after WATCH failure'],
      demos: [
        {
          label: 'naive update',
          prompt: 'A read-modify-write flow can lose updates under contention.',
          command: 'GET inventory:item-1\nDECR inventory:item-1',
          output: 'two clients can both believe stock is available',
        },
        {
          label: 'watch and retry',
          prompt: 'Use WATCH before MULTI/EXEC to guard a contested update.',
          command: 'WATCH inventory:item-1\nMULTI\nDECR inventory:item-1\nEXEC',
          output: 'transaction succeeds or returns nil and retries',
        },
      ],
    },
  },
  {
    id: '05',
    slug: 'lua-and-server-side-logic',
    group: 'core',
    title: 'lua and server-side logic',
    summary: 'Atomic multi-step workflows with Redis scripts.',
    path: 'exercises/05-lua-and-server-side-logic.md',
    markdown: luaMarkdown,
    playground: {
      title: 'Lua lab',
      summary: 'Run a whole state transition in one server-side script call.',
      checklist: ['choose a script use case', 'pass keys and args explicitly', 'compare with a multi-command flow'],
      demos: [
        {
          label: 'rate limiter script',
          prompt: 'Increment a request counter and set its TTL inside one script.',
          command:
            'EVAL "<rate-limiter-script>" 1 rate-limit:user-42 5 60\n# returns allow/deny state and current count',
          output: '{allowed: true, count: 3, ttl: 60}',
        },
        {
          label: 'stock decrement script',
          prompt: 'Reject the write when stock is already zero without a race.',
          command: 'EVAL "<stock-script>" 1 inventory:item-1 1',
          output: '{status: "ok", remaining: 4}',
        },
      ],
    },
  },
  {
    id: '06',
    slug: 'persistence-and-durability',
    group: 'core',
    title: 'persistence and durability',
    summary: 'Snapshots, AOF, restart behavior, and Redis durability tradeoffs.',
    path: 'exercises/06-persistence-and-durability.md',
    markdown: persistenceMarkdown,
    playground: {
      title: 'Durability lab',
      summary: 'Focus on what survives restart and why.',
      checklist: ['inspect persistence settings', 'write sample data', 'restart and compare results'],
      demos: [
        {
          label: 'inspect persistence',
          prompt: 'Read the current Redis persistence mode before running the restart test.',
          command: 'CONFIG GET appendonly\nCONFIG GET save',
          output: 'appendonly yes\nsave policy configured',
        },
        {
          label: 'restart check',
          prompt: 'Write data, restart Redis, and re-check the key.',
          command: 'SET persisted:key hello\n# restart redis\nGET persisted:key',
          output: '"hello" when persistence is configured as expected',
        },
      ],
    },
  },
  {
    id: '07',
    slug: 'caching-patterns',
    group: 'core',
    title: 'caching patterns',
    summary: 'Cache-aside flows, invalidation, TTLs, and Redis with PostgreSQL.',
    path: 'exercises/07-caching-patterns.md',
    markdown: cachingMarkdown,
    playground: {
      title: 'Caching lab',
      summary: 'Observe the difference between a cache hit and a cache miss.',
      checklist: ['check redis first', 'load from source on miss', 'invalidate on update'],
      demos: [
        {
          label: 'cache miss',
          prompt: 'Read from the source of truth when the cache is empty.',
          command: 'GET cache:user:42\n# miss\nSELECT * FROM users WHERE id = 42',
          output: 'miss -> source read -> cache populated',
        },
        {
          label: 'cache hit',
          prompt: 'Return directly from Redis after the first read.',
          command: 'GET cache:user:42',
          output: '{source: "redis", value: %{id: 42, name: "Rajesh"}}',
        },
      ],
    },
  },
  {
    id: '08',
    slug: 'pub-sub-and-streams',
    group: 'core',
    title: 'pub/sub and streams',
    summary: 'Transient messaging versus replayable event processing with Redis.',
    path: 'exercises/08-pub-sub-and-streams.md',
    markdown: pubSubMarkdown,
    playground: {
      title: 'Messaging lab',
      summary: 'Contrast live-only pub/sub with replayable stream messages.',
      checklist: ['publish a transient event', 'append to a stream', 'acknowledge through a consumer group'],
      demos: [
        {
          label: 'pub/sub event',
          prompt: 'Broadcast a live update to connected subscribers.',
          command: 'PUBLISH feed:updates "score changed"',
          output: 'message delivered to current subscribers only',
        },
        {
          label: 'stream event',
          prompt: 'Write an event to a stream and consume it later.',
          command: 'XADD events * type score-updated user 42\nXREAD STREAMS events 0',
          output: 'stream entry remains available for later readers',
        },
      ],
    },
  },
  {
    id: '09',
    slug: 'advanced-redis-features',
    group: 'core',
    title: 'advanced redis features',
    summary: 'Pipelines, HyperLogLog, bitmaps, geospatial commands, and more.',
    path: 'exercises/09-advanced-redis-features.md',
    markdown: advancedMarkdown,
    playground: {
      title: 'Advanced lab',
      summary: 'Sample specialized Redis capabilities and discuss what each is good at.',
      checklist: ['batch commands', 'estimate cardinality', 'use a compact state structure'],
      demos: [
        {
          label: 'pipeline commands',
          prompt: 'Reduce round-trips by batching related operations together.',
          command: 'PIPELINE [SET a 1, INCR visits, GET a]',
          output: '[{:ok, "OK"}, {:ok, 1}, {:ok, "1"}]',
        },
        {
          label: 'hyperloglog',
          prompt: 'Estimate unique users without storing every member explicitly.',
          command: 'PFADD unique-users alice bob alice\nPFCOUNT unique-users',
          output: '2',
        },
      ],
    },
  },
  {
    id: '10',
    slug: 'locks-and-coordination',
    group: 'distributed',
    title: 'locks and coordination',
    summary: 'Single-deployment coordination with leases, ownership, and safe release.',
    path: 'exercises/10-locks-and-coordination.md',
    markdown: locksMarkdown,
    playground: {
      title: 'Locking lab',
      summary: 'Acquire, hold, and safely release a Redis-backed lock.',
      checklist: ['acquire with SET NX EX', 'store an ownership token', 'release only when tokens match'],
      demos: [
        {
          label: 'acquire a lock',
          prompt: 'Use a lease and ownership token instead of a plain boolean.',
          command: 'SET lock:job-42 token-abc NX EX 10',
          output: '"OK" when the lock is free',
        },
        {
          label: 'safe unlock',
          prompt: 'Release only if the current token still matches the owner.',
          command: 'EVAL "<unlock-script>" 1 lock:job-42 token-abc',
          output: '1 when the owner matches, 0 otherwise',
        },
      ],
    },
  },
  {
    id: '11',
    slug: 'distributed-locking',
    group: 'distributed',
    title: 'distributed locking',
    summary: 'Distributed coordination, Redlock-style tradeoffs, and failure assumptions.',
    path: 'exercises/11-distributed-locking.md',
    markdown: distributedLocksMarkdown,
    playground: {
      title: 'Distributed lock lab',
      summary: 'Examine quorum, time, and partial failure rather than assuming a lock is always safe.',
      checklist: ['measure elapsed acquisition time', 'reason about quorum', 'document failure assumptions'],
      demos: [
        {
          label: 'quorum acquisition',
          prompt: 'Attempt lock acquisition across multiple Redis nodes.',
          command: 'acquire on node-a, node-b, node-c\nrequire quorum before accepting success',
          output: 'success only when quorum is reached within the lease window',
        },
        {
          label: 'partial failure',
          prompt: 'Handle a case where only some nodes accepted the lock.',
          command: 'release partial acquisitions after failed quorum attempt',
          output: 'cleanup prevents stale partial ownership',
        },
      ],
    },
  },
  {
    id: '12',
    slug: 'reliability-under-failure',
    group: 'distributed',
    title: 'reliability under failure',
    summary: 'Crashes, retries, idempotency, and recovery behavior under failure.',
    path: 'exercises/12-reliability-under-failure.md',
    markdown: failureMarkdown,
    playground: {
      title: 'Failure lab',
      summary: 'Make retries and duplicate work visible instead of treating them as edge cases.',
      checklist: ['simulate a crash', 'retry the workflow', 'introduce idempotency where needed'],
      demos: [
        {
          label: 'retry after failure',
          prompt: 'Observe how a partially completed workflow behaves after restart.',
          command: 'start workflow -> crash before final ack -> retry',
          output: 'duplicate work is possible without idempotency checks',
        },
        {
          label: 'idempotency key',
          prompt: 'Guard repeated calls with a stable request identifier.',
          command: 'SETNX idempotency:req-42 done',
          output: 'later retries detect prior completion',
        },
      ],
    },
  },
  {
    id: '13',
    slug: 'replication-sentinel-and-high-availability',
    group: 'distributed',
    title: 'replication, sentinel, and high availability',
    summary: 'Replication, failover, Sentinel, and client behavior during topology changes.',
    path: 'exercises/13-replication-sentinel-and-high-availability.md',
    markdown: highAvailabilityMarkdown,
    playground: {
      title: 'High availability lab',
      summary: 'Focus on topology behavior and client expectations during failover.',
      checklist: ['verify replication', 'trigger a failover scenario', 'observe client reconnect behavior'],
      demos: [
        {
          label: 'replication check',
          prompt: 'Confirm that writes on the primary appear on the replica.',
          command: 'SET profile:42 active\n# read from replica',
          output: 'replica eventually shows the same value',
        },
        {
          label: 'sentinel failover',
          prompt: 'Observe what the client sees when leadership changes.',
          command: 'simulate primary loss -> sentinel promotes replica',
          output: 'short disruption followed by reconnect to the new primary',
        },
      ],
    },
  },
  {
    id: '14',
    slug: 'clustering-and-sharding',
    group: 'distributed',
    title: 'clustering and sharding',
    summary: 'Hash slots, cluster-aware clients, and scaling beyond one Redis node.',
    path: 'exercises/14-clustering-and-sharding.md',
    markdown: clusteringMarkdown,
    playground: {
      title: 'Cluster lab',
      summary: 'Understand slot placement and why some multi-key operations stop being straightforward.',
      checklist: ['inspect a key slot', 'show a cross-slot failure', 'design keys for locality'],
      demos: [
        {
          label: 'slot placement',
          prompt: 'See where a key lands in the cluster.',
          command: 'CLUSTER KEYSLOT cart:42',
          output: 'slot number returned for the key',
        },
        {
          label: 'cross-slot error',
          prompt: 'Observe what happens when related keys land in different slots.',
          command: 'MGET cart:42 profile:42',
          output: 'CROSSSLOT when the keys are not colocated',
        },
      ],
    },
  },
  {
    id: '15',
    slug: 'performance-and-observability',
    group: 'distributed',
    title: 'performance and observability',
    summary: 'Inspect workloads, tune memory and latency, and observe Redis in action.',
    path: 'exercises/15-performance-and-observability.md',
    markdown: performanceMarkdown,
    playground: {
      title: 'Observability lab',
      summary: 'Measure before tuning and capture the difference after a change.',
      checklist: ['inspect INFO output', 'check SLOWLOG', 'capture before-and-after notes'],
      demos: [
        {
          label: 'memory view',
          prompt: 'Inspect memory and keyspace state before tuning anything.',
          command: 'INFO memory\nINFO keyspace',
          output: 'baseline memory and database usage details',
        },
        {
          label: 'slowlog check',
          prompt: 'Use Redis tooling instead of guessing where latency comes from.',
          command: 'SLOWLOG GET 5',
          output: 'recent slow operations with timing details',
        },
      ],
    },
  },
  {
    id: '16',
    slug: 'capstone-scenarios',
    group: 'capstone',
    title: 'capstone scenarios',
    summary: 'Realistic end-to-end exercises that combine multiple Redis concepts.',
    path: 'exercises/16-capstone-scenarios.md',
    markdown: capstoneMarkdown,
    playground: {
      title: 'Capstone lab',
      summary: 'Bring together queues, caching, concurrency, and failure handling in one workflow.',
      checklist: ['pick a capstone', 'list the Redis structures involved', 'document failure paths'],
      demos: [
        {
          label: 'job queue capstone',
          prompt: 'Combine enqueueing, retries, and visibility into one design.',
          command: 'LPUSH jobs job-42\nBRPOP jobs 0\nretry failed jobs after timeout',
          output: 'queue flow plus retry behavior documented end to end',
        },
        {
          label: 'cache consistency capstone',
          prompt: 'Coordinate Redis cache updates with database writes.',
          command: 'write source -> invalidate cache -> repopulate on next read',
          output: 'consistency workflow and stale-read tradeoffs are explicit',
        },
      ],
    },
  },
]

const landingHighlights = [
  '16 guided katas from first key to distributed scenarios',
  'technical explanation, live coding, validation, and failure analysis',
  'docker-first workflow so the exercises stay reproducible',
]

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000'

const demoIdsByExercise: Record<string, string[]> = {
  fundamentals: ['ping', 'set-get', 'incr', 'ttl'],
  'data-structures': ['queue-list', 'unique-set', 'ranking-zset'],
  modeling: ['session-model', 'cart-lookup'],
  'atomicity-and-transactions': ['naive-update', 'watch-retry'],
  'lua-and-server-side-logic': ['rate-limiter-script', 'stock-decrement-script'],
  'persistence-and-durability': ['inspect-persistence', 'save-snapshot'],
  'caching-patterns': ['cache-miss', 'cache-hit'],
  'pub-sub-and-streams': ['pubsub-event', 'stream-event'],
  'advanced-redis-features': ['pipeline-commands', 'hyperloglog'],
  'locks-and-coordination': ['acquire-lock', 'safe-unlock'],
  'distributed-locking': ['quorum-acquisition', 'partial-failure'],
  'reliability-under-failure': ['retry-after-failure', 'idempotency-key'],
  'replication-sentinel-and-high-availability': ['replication-status', 'sentinel-readiness'],
  'clustering-and-sharding': ['cluster-capability', 'slot-preview'],
  'performance-and-observability': ['memory-view', 'slowlog-check'],
  'capstone-scenarios': ['job-queue-capstone', 'cache-consistency-capstone'],
}

const sidebarGroups: Array<{ title: string; group: Exercise['group'] }> = [
  { title: 'Foundations', group: 'foundations' },
  { title: 'Core Redis', group: 'core' },
  { title: 'Distributed Redis', group: 'distributed' },
  { title: 'Capstones', group: 'capstone' },
]

function parseRoute(hash: string): Route {
  const cleaned = hash.replace(/^#/, '')

  if (!cleaned || cleaned === '/' || cleaned === '') {
    return { view: 'home' }
  }

  const kataMatch = cleaned.match(/^\/kata\/(.+)$/)

  if (kataMatch) {
    return { view: 'kata', slug: kataMatch[1] }
  }

  return { view: 'home' }
}

function toKataHash(slug: string) {
  return `#/kata/${slug}`
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function App() {
  const [route, setRoute] = createSignal<Route>(
    typeof window === 'undefined' ? { view: 'home' } : parseRoute(window.location.hash),
  )
  const [sidebarCollapsed, setSidebarCollapsed] = createSignal(false)
  const [sidebarWidth, setSidebarWidth] = createSignal(320)
  const [workspaceSplit, setWorkspaceSplit] = createSignal(54)
  const [maximizedPanel, setMaximizedPanel] = createSignal<'description' | 'playground' | null>(null)
  const [selectedDemoByExercise, setSelectedDemoByExercise] = createSignal<Record<string, number>>({})
  const [commandPreviewByExercise, setCommandPreviewByExercise] = createSignal<Record<string, string>>({})
  const [consoleByExercise, setConsoleByExercise] = createSignal<Record<string, ConsoleEntry[]>>({})
  const [notesByExercise, setNotesByExercise] = createSignal<Record<string, string>>({})
  const [runStateByExercise, setRunStateByExercise] = createSignal<Record<string, 'idle' | 'running'>>({})
  let splitRef: HTMLDivElement | undefined

  if (typeof window !== 'undefined') {
    const onHashChange = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    onCleanup(() => window.removeEventListener('hashchange', onHashChange))
  }

  const selectedExercise = createMemo(() => {
    const currentRoute = route()

    if (currentRoute.view !== 'kata') {
      return null
    }

    return exercises.find((exercise) => exercise.slug === currentRoute.slug) ?? exercises[0]
  })

  const currentDemo = createMemo(() => {
    const exercise = selectedExercise()

    if (!exercise) {
      return null
    }

    const index = selectedDemoByExercise()[exercise.id] ?? 0
    return exercise.playground.demos[index] ?? exercise.playground.demos[0]
  })

  const currentConsole = createMemo(() => {
    const exercise = selectedExercise()
    return exercise ? consoleByExercise()[exercise.id] ?? [] : []
  })

  const currentNotes = createMemo(() => {
    const exercise = selectedExercise()
    return exercise ? notesByExercise()[exercise.id] ?? '' : ''
  })

  const currentCommandPreview = createMemo(() => {
    const exercise = selectedExercise()
    const demo = currentDemo()

    if (!exercise || !demo) {
      return ''
    }

    return commandPreviewByExercise()[exercise.id] ?? demo.command
  })

  const currentRunState = createMemo(() => {
    const exercise = selectedExercise()
    return exercise ? runStateByExercise()[exercise.id] ?? 'idle' : 'idle'
  })

  createEffect(() => {
    const exercise = selectedExercise()
    const demo = currentDemo()

    if (!exercise || !demo) {
      return
    }

    setCommandPreviewByExercise((previous) => {
      if (previous[exercise.id] !== undefined) {
        return previous
      }

      return { ...previous, [exercise.id]: demo.command }
    })

    if (typeof document !== 'undefined') {
      document.title = `${exercise.id} ${exercise.title} | redis-katas`
    }
  })

  createEffect(() => {
    if (route().view === 'home' && typeof document !== 'undefined') {
      document.title = 'redis-katas'
    }
  })

  function openHome() {
    window.location.hash = '#/'
  }

  function openExercise(slug: string) {
    window.location.hash = toKataHash(slug)
  }

  function setDemo(exercise: Exercise, index: number) {
    const demo = exercise.playground.demos[index]

    setSelectedDemoByExercise((previous) => ({ ...previous, [exercise.id]: index }))
    setCommandPreviewByExercise((previous) => ({ ...previous, [exercise.id]: demo.command }))
  }

  function updateNotes(exercise: Exercise, value: string) {
    setNotesByExercise((previous) => ({ ...previous, [exercise.id]: value }))
  }

  async function runDemo() {
    const exercise = selectedExercise()
    const demo = currentDemo()

    if (!exercise || !demo) {
      return
    }

    const demoId = resolveDemoId(exercise.slug, selectedDemoByExercise()[exercise.id] ?? 0)

    setRunStateByExercise((previous) => ({ ...previous, [exercise.id]: 'running' }))

    try {
      const response = await postJson<PlaygroundApiResponse>(`${apiBaseUrl}/api/playground/run`, {
        slug: exercise.slug,
        demo_id: demoId,
      })

      const commandText = response.command ?? demo.command
      const outputText = response.output ?? response.message ?? response.error ?? 'No output returned.'

      setCommandPreviewByExercise((previous) => ({ ...previous, [exercise.id]: commandText }))

      const nextEntries: ConsoleEntry[] = [
        ...currentConsole(),
        { kind: 'command', text: commandText },
        { kind: 'output', text: outputText },
      ]

      setConsoleByExercise((previous) => ({ ...previous, [exercise.id]: nextEntries }))
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown backend error'

      setConsoleByExercise((previous) => ({
        ...previous,
        [exercise.id]: [
          ...currentConsole(),
          { kind: 'output', text: `Backend request failed: ${message}` },
        ],
      }))
    } finally {
      setRunStateByExercise((previous) => ({ ...previous, [exercise.id]: 'idle' }))
    }
  }

  async function resetConsole(exercise: Exercise) {
    setRunStateByExercise((previous) => ({ ...previous, [exercise.id]: 'running' }))

    try {
      await postJson<PlaygroundApiResponse>(`${apiBaseUrl}/api/playground/reset`, {
        slug: exercise.slug,
      })
    } catch {
      // Keep the local reset even if the backend is unavailable.
    } finally {
      setConsoleByExercise((previous) => ({ ...previous, [exercise.id]: [] }))

      const selectedIndex = selectedDemoByExercise()[exercise.id] ?? 0
      const demo = exercise.playground.demos[selectedIndex]

      setCommandPreviewByExercise((previous) => ({ ...previous, [exercise.id]: demo.command }))
      setRunStateByExercise((previous) => ({ ...previous, [exercise.id]: 'idle' }))
    }
  }

  function toggleMaximize(panel: 'description' | 'playground') {
    setMaximizedPanel((current) => (current === panel ? null : panel))
  }

  function startSidebarResize(event: MouseEvent) {
    if (window.innerWidth < 1024 || sidebarCollapsed()) {
      return
    }

    event.preventDefault()
    const startX = event.clientX
    const startWidth = sidebarWidth()

    const onMove = (moveEvent: MouseEvent) => {
      setSidebarWidth(clamp(startWidth + moveEvent.clientX - startX, 240, 420))
    }

    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  function startWorkspaceResize(event: MouseEvent) {
    if (window.innerWidth < 1180 || !splitRef || maximizedPanel() !== null) {
      return
    }

    event.preventDefault()
    const bounds = splitRef.getBoundingClientRect()

    const onMove = (moveEvent: MouseEvent) => {
      const nextPercent = ((moveEvent.clientX - bounds.left) / bounds.width) * 100
      setWorkspaceSplit(clamp(nextPercent, 32, 68))
    }

    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <div class="app-shell">
      <Show
        when={route().view === 'kata' && selectedExercise()}
        fallback={<LandingPage onOpenFirstKata={() => openExercise(exercises[0].slug)} />}
      >
        {(_exerciseAccessor) => {
          const exercise = () => selectedExercise()!

          const prevExercise = () => {
            const idx = exercises.indexOf(exercise())
            return idx > 0 ? exercises[idx - 1] : null
          }

          const nextExercise = () => {
            const idx = exercises.indexOf(exercise())
            return idx < exercises.length - 1 ? exercises[idx + 1] : null
          }

          return (
            <div class="workspace-shell">
              <nav class="workspace-topbar">
                <div class="topbar-left">
                  <button type="button" class="topbar-home" onClick={openHome}>
                    <svg viewBox="0 0 20 20" aria-hidden="true" class="topbar-home__icon">
                      <path d="M3 10L10 3l7 7M5 8.5V16h3.5v-4h3v4H15V8.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" />
                    </svg>
                    <span>Redis katas</span>
                  </button>
                  <button
                    type="button"
                    class="shell-icon-button"
                    title={sidebarCollapsed() ? 'Show exercises' : 'Hide exercises'}
                    aria-label={sidebarCollapsed() ? 'Show exercises' : 'Hide exercises'}
                    onClick={() => setSidebarCollapsed((current) => !current)}
                  >
                    <BurgerIcon expanded={!sidebarCollapsed()} />
                  </button>
                </div>
                <div class="topbar-nav">
                  <Show when={prevExercise()}>
                    {(prev) => (
                      <button type="button" class="topbar-nav__button" onClick={() => openExercise(prev().slug)} title={`Previous: ${prev().title}`}>
                        <svg viewBox="0 0 20 20" aria-hidden="true" class="topbar-nav__icon"><path d="M12 4L6 10l6 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" /></svg>
                        <span class="topbar-nav__label">{prev().id}</span>
                      </button>
                    )}
                  </Show>
                  <span class="topbar-current">{exercise().id} / {exercises.length.toString().padStart(2, '0')}</span>
                  <Show when={nextExercise()}>
                    {(next) => (
                      <button type="button" class="topbar-nav__button" onClick={() => openExercise(next().slug)} title={`Next: ${next().title}`}>
                        <span class="topbar-nav__label">{next().id}</span>
                        <svg viewBox="0 0 20 20" aria-hidden="true" class="topbar-nav__icon"><path d="M8 4l6 6-6 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" /></svg>
                      </button>
                    )}
                  </Show>
                </div>
              </nav>

              <div class="workspace-body">
                <aside
                  class="kata-sidebar"
                  classList={{ 'kata-sidebar--collapsed': sidebarCollapsed() }}
                  style={
                    sidebarCollapsed() ? undefined : { width: `${sidebarWidth()}px`, 'min-width': `${sidebarWidth()}px` }
                  }
                >
                  <Show when={!sidebarCollapsed()}>
                    <div class="kata-sidebar__content">
                      <For each={sidebarGroups}>
                        {(group) => (
                          <details class="sidebar-group" open>
                            <summary>{group.title}</summary>
                            <div class="sidebar-group__items">
                              <For each={exercises.filter((item) => item.group === group.group)}>
                                {(item) => (
                                  <button
                                    type="button"
                                    class="sidebar-item"
                                    classList={{ 'sidebar-item--active': item.id === exercise().id }}
                                    aria-current={item.id === exercise().id ? 'page' : undefined}
                                    onClick={() => openExercise(item.slug)}
                                  >
                                    <span class="sidebar-item__id">{item.id}</span>
                                    <span class="sidebar-item__text">
                                      <strong>{item.title}</strong>
                                      <small>{item.summary}</small>
                                    </span>
                                  </button>
                                )}
                              </For>
                            </div>
                          </details>
                        )}
                      </For>
                    </div>
                  </Show>
                </aside>

                <Show when={!sidebarCollapsed()}>
                  <div
                    class="sidebar-resize-handle"
                    onMouseDown={startSidebarResize}
                    aria-hidden="true"
                  />
                </Show>

                <main class="kata-shell">
                  <header class="kata-shell__header">
                    <div>
                      <p class="shell-eyebrow">Exercise {exercise().id}</p>
                      <h1 class="shell-title shell-title--page">{exercise().title}</h1>
                      <p class="shell-copy shell-copy--wide">{exercise().summary}</p>
                    </div>
                    <div class="kata-shell__actions">
                      <a class="shell-button shell-button--link" href={exercise().path}>
                        Markdown source
                      </a>
                    </div>
                  </header>

                <Show when={maximizedPanel() !== null}>
                  <div class="panel-switcher">
                    <button
                      type="button"
                      class="panel-switcher__tab"
                      classList={{ 'panel-switcher__tab--active': maximizedPanel() === 'description' }}
                      onClick={() => setMaximizedPanel('description')}
                    >
                      Description
                    </button>
                    <button
                      type="button"
                      class="panel-switcher__tab"
                      classList={{ 'panel-switcher__tab--active': maximizedPanel() === 'playground' }}
                      onClick={() => setMaximizedPanel('playground')}
                    >
                      Live playground
                    </button>
                    <button
                      type="button"
                      class="panel-switcher__restore"
                      onClick={() => setMaximizedPanel(null)}
                      title="Show both panels"
                    >
                      <PanelSizeIcon expanded={true} />
                      <span>Split view</span>
                    </button>
                  </div>
                </Show>

                <div class="split-shell" ref={splitRef}>
                  <section
                    class="surface-panel"
                    classList={{
                      'surface-panel--hidden': maximizedPanel() === 'playground',
                      'surface-panel--maximized': maximizedPanel() === 'description',
                    }}
                    style={
                      maximizedPanel() === null && window.innerWidth >= 1180
                        ? { width: `${workspaceSplit()}%` }
                        : undefined
                    }
                  >
                    <div class="surface-panel__header">
                      <div>
                        <p class="shell-eyebrow">Description</p>
                        <h2 class="surface-panel__title">Exercise details</h2>
                      </div>
                      <button
                        type="button"
                        class="shell-icon-button"
                        title={maximizedPanel() === 'description' ? 'Restore panel' : 'Maximize panel'}
                        aria-label={
                          maximizedPanel() === 'description' ? 'Restore description panel' : 'Maximize description panel'
                        }
                        onClick={() => toggleMaximize('description')}
                      >
                        <PanelSizeIcon expanded={maximizedPanel() === 'description'} />
                      </button>
                    </div>
                    <div class="surface-panel__body surface-panel__body--scroll">
                      <MarkdownRenderer markdown={exercise().markdown} />
                    </div>
                  </section>

                  <Show when={maximizedPanel() === null}>
                    <div
                      class="workspace-resize-handle"
                      onMouseDown={startWorkspaceResize}
                      aria-hidden="true"
                    />
                  </Show>

                  <section
                    class="surface-panel surface-panel--playground"
                    classList={{
                      'surface-panel--hidden': maximizedPanel() === 'description',
                      'surface-panel--maximized': maximizedPanel() === 'playground',
                    }}
                  >
                    <div class="surface-panel__header">
                      <div>
                        <p class="shell-eyebrow">Live playground</p>
                        <h2 class="surface-panel__title">{exercise().playground.title}</h2>
                      </div>
                      <div class="surface-panel__header-actions">
                        <button
                          type="button"
                          class="shell-button"
                          onClick={() => resetConsole(exercise())}
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          class="shell-icon-button"
                          title={maximizedPanel() === 'playground' ? 'Restore panel' : 'Maximize panel'}
                          aria-label={
                            maximizedPanel() === 'playground' ? 'Restore playground panel' : 'Maximize playground panel'
                          }
                          onClick={() => toggleMaximize('playground')}
                        >
                          <PanelSizeIcon expanded={maximizedPanel() === 'playground'} />
                        </button>
                      </div>
                    </div>

                    <div class="surface-panel__body surface-panel__body--lab">
                      <div class="playground-summary">
                        <p>{exercise().playground.summary}</p>
                        <ul class="playground-checklist">
                          <For each={exercise().playground.checklist}>
                            {(item) => <li>{item}</li>}
                          </For>
                        </ul>
                      </div>

                      <div class="playground-layout">
                        <div class="playground-demos">
                          <For each={exercise().playground.demos}>
                            {(demo, index) => (
                              <button
                                type="button"
                                class="demo-card"
                                classList={{
                                  'demo-card--active':
                                    index() === (selectedDemoByExercise()[exercise().id] ?? 0),
                                }}
                                onClick={() => setDemo(exercise(), index())}
                              >
                                <strong>{demo.label}</strong>
                                <span>{demo.prompt}</span>
                              </button>
                            )}
                          </For>
                        </div>

                        <div class="playground-editor">
                          <Show when={currentDemo()}>
                            {(demoAccessor) => {
                              const demo = demoAccessor()

                              return (
                                <>
                                  <div class="playground-editor__header">
                                    <div>
                                      <p class="shell-eyebrow">Current demo</p>
                                      <h3 class="playground-editor__title">{demo.label}</h3>
                                    </div>
                                    <button type="button" class="shell-button" onClick={runDemo}>
                                      {currentRunState() === 'running' ? 'Running...' : 'Run demo'}
                                    </button>
                                  </div>

                                  <p class="playground-editor__prompt">{demo.prompt}</p>

                                  <label class="editor-label" for="command-draft">
                                    Backend command preview
                                  </label>
                                  <textarea
                                    id="command-draft"
                                    class="playground-textarea"
                                    value={currentCommandPreview()}
                                    readOnly
                                  />

                                  <label class="editor-label" for="notes-draft">
                                    Notes
                                  </label>
                                  <textarea
                                    id="notes-draft"
                                    class="playground-notes"
                                    placeholder="Capture observations, edge cases, or follow-up ideas."
                                    value={currentNotes()}
                                    onInput={(event) =>
                                      updateNotes(exercise(), event.currentTarget.value)
                                    }
                                  />

                                  <div class="playground-console">
                                    <div class="playground-console__header">
                                      <p class="shell-eyebrow">Console</p>
                                      <span>{currentConsole().length} entries</span>
                                    </div>
                                    <Show
                                      when={currentConsole().length > 0}
                                      fallback={
                                        <p class="playground-console__empty">
                                          Run a demo to append commands and sample output here.
                                        </p>
                                      }
                                    >
                                      <div class="playground-console__body">
                                        <For each={currentConsole()}>
                                          {(entry) => (
                                            <div
                                              class="console-line"
                                              classList={{
                                                'console-line--output': entry.kind === 'output',
                                              }}
                                            >
                                              <span class="console-line__prefix">
                                                {entry.kind === 'command' ? '$' : '>'}
                                              </span>
                                              <pre>{entry.text}</pre>
                                            </div>
                                          )}
                                        </For>
                                      </div>
                                    </Show>
                                  </div>
                                </>
                              )
                            }}
                          </Show>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
                </main>
              </div>
            </div>
          )
        }}
      </Show>
    </div>
  )
}

type PanelSizeIconProps = {
  expanded: boolean
}

function PanelSizeIcon(props: PanelSizeIconProps) {
  return props.expanded ? (
    <svg viewBox="0 0 20 20" aria-hidden="true" class="shell-icon">
      <path
        d="M7 3H3v4M13 3h4v4M17 13v4h-4M7 17H3v-4"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="1.8"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" aria-hidden="true" class="shell-icon">
      <path
        d="M8 3H3v5M12 3h5v5M17 12v5h-5M8 17H3v-5"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="1.8"
      />
    </svg>
  )
}

type BurgerIconProps = {
  expanded: boolean
}

function BurgerIcon(props: BurgerIconProps) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" class="shell-icon">
      <path
        d="M4 6H16M4 10H16M4 14H16"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-width="1.8"
      />
      <Show when={props.expanded}>
        <path
          d="M15.5 4.5L4.5 15.5M4.5 4.5L15.5 15.5"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="1.8"
          opacity="0.18"
        />
      </Show>
    </svg>
  )
}

function resolveDemoId(slug: string, index: number) {
  return demoIdsByExercise[slug]?.[index] ?? `demo-${index + 1}`
}

async function postJson<T>(url: string, payload: Record<string, string>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = (await response.json()) as T & { error?: string }

  if (!response.ok) {
    throw new Error(data.error ?? `Request failed with status ${response.status}`)
  }

  return data
}

type LandingPageProps = {
  onOpenFirstKata: () => void
}

function LandingPage(props: LandingPageProps) {
  return (
    <main class="landing-shell">
      <section class="landing-hero">
        <div class="landing-hero__content">
          <span class="eyebrow-pill">redis katas</span>
          <h1 class="hero-title">Learn Redis through guided exercises that scale with you.</h1>
          <p class="hero-copy">
            Start with keys, counters, and TTLs. Move into transactions, Lua, caching,
            messaging, locking, clustering, and failure handling through a structured set of
            interactive katas.
          </p>
          <div class="landing-hero__actions">
            <button type="button" class="action-link action-link--primary" onClick={props.onOpenFirstKata}>
              Open the first kata
            </button>
            <a class="action-link action-link--secondary" href="#curriculum">
              View curriculum
            </a>
          </div>
        </div>

        <aside class="landing-panel">
          <p class="shell-eyebrow">At a glance</p>
          <dl class="landing-stats">
            <div>
              <dt>Exercises</dt>
              <dd>{exercises.length} katas</dd>
            </div>
            <div>
              <dt>Learning arc</dt>
              <dd>Beginner to distributed Redis</dd>
            </div>
            <div>
              <dt>Format</dt>
              <dd>Read, experiment, validate, reflect</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section class="landing-section" id="curriculum">
        <div class="landing-section__header">
          <p class="shell-eyebrow">Core information</p>
          <h2 class="section-title">A course built around practice, not page-long theory dumps.</h2>
        </div>

        <div class="landing-highlights">
          <For each={landingHighlights}>
            {(item) => (
              <article class="feature-card">
                <span class="feature-dot" aria-hidden="true"></span>
                <p class="feature-copy">{item}</p>
              </article>
            )}
          </For>
        </div>
      </section>

      <section class="landing-section">
        <div class="landing-section__header">
          <p class="shell-eyebrow">Curriculum map</p>
          <h2 class="section-title">The full track from fundamentals to capstones.</h2>
        </div>

        <div class="landing-groups">
          <For each={sidebarGroups}>
            {(group) => (
              <article class="landing-group">
                <h3>{group.title}</h3>
                <div class="landing-group__items">
                  <For each={exercises.filter((exercise) => exercise.group === group.group)}>
                    {(exercise) => (
                      <button
                        type="button"
                        class="landing-kata"
                        onClick={() => (window.location.hash = toKataHash(exercise.slug))}
                      >
                        <span class="exercise-badge">{exercise.id}</span>
                        <span class="landing-kata__body">
                          <strong>{exercise.title}</strong>
                          <small>{exercise.summary}</small>
                        </span>
                      </button>
                    )}
                  </For>
                </div>
              </article>
            )}
          </For>
        </div>
      </section>
    </main>
  )
}

export default App

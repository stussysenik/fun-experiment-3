<template>
  <div class="container">
    <section class="hero">
      <h1>proloq<span class="dot">.</span></h1>
      <p>
        Distill any website into a queryable, verifiable spec. One command.
        Pixel-rigorous tests. No selectors to maintain.
      </p>
      <div class="hero-links">
        <a
          class="btn-gh"
          href="https://github.com/nikshepsvn/proloq"
          target="_blank"
          rel="noopener noreferrer"
        >★ github</a>
      </div>

      <div class="demo-section">
        <img src="/demo-reference.png" alt="proloq distill output: terminal showing spec generation and a reference screenshot of example.com" />
      </div>

      <div class="terminal">
        <div class="terminal-bar">
          <span class="dot dot-red" />
          <span class="dot dot-yellow" />
          <span class="dot dot-green" />
          <span class="cmd">$ proloq https://example.com --run</span>
        </div>
        <div class="terminal-body">
          <div class="line"><span class="prompt">$</span> proloq https://example.com --run</div>
          <div class="line output">[proloq] distilling https://example.com</div>
          <div class="line output">[proloq] wrote spec → ./example_com/example_com.pl</div>
          <div class="line output">[proloq] wrote test → ./example_com/example_com.spec.ts</div>
          <div class="line output">[proloq] wrote reference → ./example_com/reference.png</div>
          <div class="line output">[proloq] 5 elements, 4 edges</div>
          <div class="line output">[proloq] query: 5 visible, 0 disabled</div>
          <div class="line output">[proloq] running test…</div>
          <div class="line pass">✓ proloq: page satisfies distilled fact base (1 passed)</div>
        </div>
      </div>
    </section>

    <section class="section">
      <h2>try it</h2>
      <p>Enter a URL. Get its Prolog fact base. No install needed.</p>

      <form class="distill-form" @submit.prevent="handleDistill">
        <input
          v-model="url"
          type="url"
          placeholder="https://example.com"
          required
        />
        <button type="submit" :disabled="loading">
          {{ loading ? 'distilling…' : 'distill' }}
        </button>
      </form>

      <div v-if="result" class="result">
        <pre v-if="result.ok">{{ result.data }}</pre>
        <pre v-else class="err">Error: {{ result.error }}</pre>
      </div>
    </section>

    <section class="section">
      <h2>how it works</h2>
      <p>Three steps. Deterministic. CI-friendly. No AI needed to run.</p>

      <div class="workflow">
        <div class="step">
          <span class="step-num">1</span>
          <div class="step-content">
            <h3>distill</h3>
            <p>
              Headless Chromium loads the page. Animations disabled, fonts waited,
              network idle. Semantic structure extracted: ARIA roles, names, text,
              geometry, curated styles. Output: a Prolog fact base.
            </p>
          </div>
        </div>
        <div class="step">
          <span class="step-num">2</span>
          <div class="step-content">
            <h3>compile</h3>
            <p>
              Every fact becomes a Playwright assertion. Elements located by
              <code>getByRole</code> / <code>getByText</code> — no brittle
              selectors. Hierarchy checked via DOM containment. Pixel diff via
              screenshot.
            </p>
          </div>
        </div>
        <div class="step">
          <span class="step-num">3</span>
          <div class="step-content">
            <h3>verify</h3>
            <p>
              Re-run the test against any URL. Catches structural drift, style
              changes, layout shifts, content regressions — all from one captured
              reference.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <h2>the spec</h2>
      <p>
        What you get is not a screenshot. It's a queryable, diffable,
        version-controllable fact base. Here's 5 lines from a real distill:
      </p>

      <div class="spec-preview">
        <pre>{{ exampleSpec }}</pre>
      </div>

      <p>
        The Prolog file is the source of truth. Query it directly:
        <code>visible(X, true)</code> returns all visible elements.
        <code>style(Id, 'font-size', V)</code> finds every font size used.
        Add your own rules:
        <code>broken_link(L) :- el(L, a, link), name(L, '').</code>
      </p>
    </section>

    <section class="section">
      <h2>why</h2>
      <p>
        <strong>Visual regressions are invisible in code diffs.</strong> A 2px
        padding change, a font weight shift, a color token drift — none of these
        show up in <code>git diff</code>. But your users see them.
      </p>
      <p>
        <strong>Selectors are brittle.</strong> <code>.btn-primary.v2.dark</code>
        breaks on every refactor. ARIA roles are stable contracts — the whole
        point of accessibility.
      </p>
      <p>
        <strong>Tests should describe what the UI is, not how it's implemented.</strong>
        The fact base says "there's a heading named Submit, 24px, bold, at these
        coordinates." It doesn't care about your CSS framework.
      </p>
    </section>

    <section class="cta">
      <h2>one command</h2>
      <p>Install. Distill. Verify. That's it.</p>
      <div class="cta-buttons">
        <a
          class="install"
          href="https://github.com/nikshepsvn/proloq"
          target="_blank"
          rel="noopener noreferrer"
        >
          $ npm install -g proloq
        </a>
        <NuxtLink class="install install-alt" to="/match">
          try "match this" →
        </NuxtLink>
      </div>
    </section>

    <footer class="footer">
      <p>
        proloq · unix philosophy for UI verification ·
        <a href="https://github.com/nikshepsvn/proloq" target="_blank" rel="noopener noreferrer">github</a>
      </p>
    </footer>
  </div>
</template>

<script setup lang="ts">
const exampleSpec = `% proloq fact base — distilled from https://example.com/
% viewport(1280, 720).

el(heading_example_domain, h1, heading).
text(heading_example_domain, 'Example Domain').
visible(heading_example_domain, true).
box(heading_example_domain, 256, 108, 768, 33).
style(heading_example_domain, 'font-size', '24px').
style(heading_example_domain, 'font-weight', '700').

el(link_learn_more, a, link).
text(link_learn_more, 'Learn more').
visible(link_learn_more, true).
box(link_learn_more, 256, 217, 87, 22).
style(link_learn_more, 'color', 'rgb(51, 68, 136)').

% hierarchy
child(div, heading_example_domain).
child(div, link_learn_more).`;

const url = ref('');
const loading = ref(false);
const result = ref<null | { ok: boolean; data?: string; error?: string }>(null);

async function handleDistill() {
  if (!url.value) return;
  loading.value = true;
  result.value = null;
  try {
    const res = await $fetch.raw(`/api/distill?url=${encodeURIComponent(url.value)}`, {
      responseType: 'text',
    });
    result.value = { ok: true, data: res._data as string };
  } catch (err: any) {
    result.value = { ok: false, error: err.data?.error || err.message || String(err) };
  } finally {
    loading.value = false;
  }
}

// Meta
useHead({
  title: 'proloq — distill any website into a spec',
});
</script>

<style scoped>
.hero-links {
  margin: 20px 0;
}
.btn-gh {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--fg);
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
}
.btn-gh:hover {
  border-color: var(--accent);
  color: var(--accent);
  text-decoration: none;
}

.demo-section {
  margin: 32px 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}
.demo-section img {
  width: 100%;
  display: block;
}

.terminal {
  background: var(--terminal-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  margin: 32px 0;
  overflow: hidden;
}
.terminal-bar {
  background: var(--terminal-bar);
  padding: 10px 16px;
  font-size: 13px;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  gap: 8px;
}
.terminal-bar .dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.dot-red { background: #ff5f56; }
.dot-yellow { background: #ffbd2e; }
.dot-green { background: #27c93f; }
.cmd { margin-left: 8px; }

.terminal-body {
  padding: 20px;
  font-size: 14px;
  overflow-x: auto;
}
.terminal-body .line {
  margin: 2px 0;
}
.prompt { color: var(--accent); }
.output { color: var(--muted); white-space: pre-wrap; }
.pass { color: var(--accent); }

.workflow {
  display: grid;
  gap: 16px;
  margin: 24px 0;
}
.step {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 16px;
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 6px;
}
.step-num {
  color: var(--accent);
  font-weight: 600;
  font-size: 14px;
  min-width: 28px;
}
.step-content h3 {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 4px;
}
.step-content p {
  color: var(--muted);
  font-size: 13px;
  margin: 0;
}

.spec-preview {
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 20px;
  margin: 24px 0;
  font-size: 13px;
  overflow-x: auto;
  max-height: 320px;
  overflow-y: auto;
}
.spec-preview pre {
  white-space: pre;
  color: var(--spec-color);
}

.distill-form {
  display: flex;
  gap: 12px;
  margin: 24px 0;
}
.distill-form input {
  flex: 1;
  background: var(--card-bg);
  border: 1px solid var(--border);
  color: var(--fg);
  padding: 12px 16px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 14px;
}
.distill-form input:focus {
  outline: none;
  border-color: var(--accent);
}
.distill-form button {
  background: var(--accent);
  color: #000;
  border: none;
  padding: 12px 24px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.distill-form button:hover { opacity: 0.9; }
.distill-form button:disabled { opacity: 0.5; cursor: not-allowed; }

.result {
  margin-top: 24px;
  padding: 20px;
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 13px;
  overflow-x: auto;
  max-height: 400px;
  overflow-y: auto;
}
.result pre {
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--spec-color);
}
.result .err { color: var(--error-color);
}

.cta {
  padding: 60px 0;
  text-align: center;
}
.cta h2 {
  font-size: 28px;
  margin-bottom: 16px;
}
.cta p {
  color: var(--muted);
  margin-bottom: 24px;
}
.cta-buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
  flex-wrap: wrap;
}
.install {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  background: var(--accent-dim);
  border: 1px solid var(--accent);
  color: var(--accent);
  padding: 12px 24px;
  border-radius: 6px;
  font-size: 15px;
  font-weight: 500;
}
.install:hover {
  background: rgba(110, 231, 183, 0.2);
  text-decoration: none;
}
.install-alt {
  background: transparent;
}
</style>

<template>
  <div class="container">
    <section class="hero">
      <h1>match<span class="dot">.</span></h1>
      <p>
        Compare two URLs. See if the candidate matches the reference
        structurally — roles, elements, hierarchy.
      </p>
    </section>

    <section class="section">
      <form @submit.prevent="handleCompare">
        <div class="form-group">
          <label>reference URL (the design you want to match)</label>
          <input
            v-model="refUrl"
            type="url"
            placeholder="https://example.com"
            required
          />
        </div>
        <div class="form-group">
          <label>candidate URL (what you built)</label>
          <input
            v-model="candUrl"
            type="url"
            placeholder="https://my-version.com"
            required
          />
        </div>
        <button type="submit" :disabled="loading" class="btn-primary">
          {{ loading ? 'comparing…' : 'compare' }}
        </button>
      </form>

      <div v-if="error" class="result">
        <pre class="err">Error: {{ error }}</pre>
      </div>

      <div v-if="result" style="margin-top: 32px;">
        <h2 class="result-title">result</h2>

        <div
          class="match-banner"
          :class="result.comparison.structurallySimilar ? 'match' : 'mismatch'"
        >
          <span v-if="result.comparison.structurallySimilar">✓ match</span>
          <span v-else>✗ mismatch</span>
          <p>
            {{ result.comparison.structurallySimilar
              ? 'Same roles present in both pages.'
              : 'Structural differences detected.' }}
          </p>
        </div>

        <div class="compare-grid">
          <div class="compare-card">
            <h3>reference</h3>
            <div class="stat">{{ result.reference.elements }} elements</div>
            <div class="stat">{{ result.reference.visible }} visible</div>
            <div class="stat-sub">{{ result.reference.roles.length }} unique roles</div>
          </div>
          <div class="compare-card">
            <h3>candidate</h3>
            <div class="stat">
              {{ result.candidate.elements }} elements
              <span :class="deltaClass(result.comparison.elementCountDelta)">
                ({{ result.comparison.elementCountDelta > 0 ? '+' : '' }}{{ result.comparison.elementCountDelta }})
              </span>
            </div>
            <div class="stat">
              {{ result.candidate.visible }} visible
              <span :class="deltaClass(result.comparison.visibleCountDelta)">
                ({{ result.comparison.visibleCountDelta > 0 ? '+' : '' }}{{ result.comparison.visibleCountDelta }})
              </span>
            </div>
            <div class="stat-sub">{{ result.candidate.roles.length }} unique roles</div>
          </div>
        </div>

        <div v-if="result.comparison.missingRoles.length" class="diff-card diff-missing">
          <h3>missing roles</h3>
          <p>These roles are in the reference but not the candidate:</p>
          <div class="tags">
            <code v-for="r in result.comparison.missingRoles" :key="r" class="tag-red">{{ r }}</code>
          </div>
        </div>

        <div v-if="result.comparison.extraRoles.length" class="diff-card diff-extra">
          <h3>extra roles</h3>
          <p>These roles are in the candidate but not the reference:</p>
          <div class="tags">
            <code v-for="r in result.comparison.extraRoles" :key="r" class="tag-blue">{{ r }}</code>
          </div>
        </div>
      </div>
    </section>

    <footer class="footer">
      <p><NuxtLink to="/">← back to proloq</NuxtLink></p>
    </footer>
  </div>
</template>

<script setup lang="ts">
const refUrl = ref('');
const candUrl = ref('');
const loading = ref(false);
const result = ref<any>(null);
const error = ref<string | null>(null);

function deltaClass(delta: number) {
  if (delta === 0) return 'delta-neutral';
  return delta > 0 ? 'delta-up' : 'delta-down';
}

async function handleCompare() {
  if (!refUrl.value || !candUrl.value) return;
  loading.value = true;
  result.value = null;
  error.value = null;

  try {
    const data = await $fetch('/api/verify', {
      method: 'POST',
      body: { referenceUrl: refUrl.value, candidateUrl: candUrl.value },
    });
    result.value = data;
  } catch (err: any) {
    error.value = err.data?.error || err.message || String(err);
  } finally {
    loading.value = false;
  }
}

useHead({ title: 'match — proloq' });
</script>

<style scoped>
.hero {
  padding: 80px 0 60px;
  border-bottom: 1px solid var(--border);
}
.hero h1 {
  font-size: 48px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  margin-bottom: 16px;
}
.hero h1 .dot { color: var(--accent); }
.hero p {
  color: var(--muted);
  font-size: 18px;
  max-width: 540px;
}

.section { padding: 60px 0; }

.form-group { margin-bottom: 16px; }
.form-group label {
  display: block;
  color: var(--muted);
  font-size: 13px;
  margin-bottom: 6px;
}
.form-group input {
  width: 100%;
  background: #111;
  border: 1px solid var(--border);
  color: var(--fg);
  padding: 12px 16px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 14px;
}
.form-group input:focus {
  outline: none;
  border-color: var(--accent);
}

.btn-primary {
  background: var(--accent);
  color: #000;
  border: none;
  padding: 12px 24px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.btn-primary:hover { opacity: 0.9; }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

.result {
  margin-top: 24px;
  padding: 20px;
  background: #111;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 13px;
  overflow-x: auto;
}
.result .err { color: #ff6b6b; }

.result-title { font-size: 20px; margin-bottom: 16px; }

.match-banner {
  padding: 16px;
  border-radius: 6px;
  margin-bottom: 24px;
  border: 1px solid;
}
.match-banner.match {
  border-color: var(--accent);
  background: rgba(110, 231, 183, 0.05);
  color: var(--accent);
}
.match-banner.mismatch {
  border-color: #ff6b6b;
  background: rgba(255, 107, 107, 0.05);
  color: #ff6b6b;
}
.match-banner span { font-weight: 600; display: block; margin-bottom: 4px; }
.match-banner p { font-size: 13px; color: var(--muted); margin: 0; }

.compare-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 24px;
}
.compare-card {
  background: #111;
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 16px;
}
.compare-card h3 {
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 8px;
}
.compare-card .stat {
  font-size: 15px;
  margin: 4px 0;
}
.compare-card .stat-sub {
  font-size: 12px;
  color: var(--muted);
  margin-top: 8px;
}

.delta-neutral { color: var(--muted); font-size: 12px; }
.delta-up { color: #ff6b6b; font-size: 12px; }
.delta-down { color: #61afef; font-size: 12px; }

.diff-card {
  padding: 16px;
  border-radius: 6px;
  border: 1px solid;
  margin-bottom: 16px;
}
.diff-missing { border-color: #ff6b6b; }
.diff-extra { border-color: #61afef; }
.diff-card h3 { font-size: 15px; font-weight: 600; margin-bottom: 4px; }
.diff-card p { color: var(--muted); font-size: 13px; margin-bottom: 8px; }

.tags { display: flex; flex-wrap: wrap; gap: 8px; }
.tag-red { background: rgba(255, 107, 107, 0.1) !important; color: #ff6b6b !important; }
.tag-blue { background: rgba(97, 175, 239, 0.1) !important; color: #61afef !important; }

.footer {
  padding: 40px 0;
  text-align: center;
  color: #444;
  font-size: 13px;
}
</style>

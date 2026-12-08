/* Portfolio demonstrations: small, pure, bounded observations. No upstream proof authority. */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PortfolioModels = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const integer = (value, lo, hi, name) => {
    if (!Number.isInteger(value) || value < lo || value > hi) throw new RangeError(name);
    return value;
  };
  function substitution(k, steps, seed) {
    integer(k, 2, 7, "k must be in 2…7");
    integer(steps, 0, 5, "steps must be in 0…5");
    if (!["0", "1", "2"].includes(seed)) throw new RangeError("seed must be one letter");
    const rules = ["1", "0" + "1".repeat(k) + "2", "001"];
    let word = seed;
    for (let i = 0; i < steps; i++) {
      word = Array.from(word, ch => rules[Number(ch)]).join("");
      if (word.length > 100000) throw new RangeError("demonstration word cap");
    }
    const counts = [0, 0, 0];
    for (const ch of word) counts[Number(ch)]++;
    // M[i][j] is the number of symbols i in sigma(j): columns are images.
    const matrix = [[0, 1, 2], [1, k, 1], [0, 1, 0]];
    return { word, counts, matrix, rules };
  }

  function isPrime(n) {
    if (!Number.isInteger(n) || n < 2) return false;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
    return true;
  }
  function finiteOrbit(p, c, seed) {
    integer(p, 2, 97, "prime field size must be in 2…97");
    if (!isPrime(p)) throw new RangeError("prime field required");
    integer(c, 0, p - 1, "c outside field");
    integer(seed, 0, p - 1, "seed outside field");
    const seen = new Map(), states = [];
    let x = seed;
    while (!seen.has(x)) {
      seen.set(x, states.length);
      states.push(x);
      x = (x * x + c) % p;
    }
    return { states, repeat: x, tail: seen.get(x), period: states.length - seen.get(x) };
  }

  function initialEvidence() {
    return { sourceRevision: 1, policyRevision: 1, lean: null, quint: null,
      verified: false, authority: false, last: "No verification receipts recorded." };
  }
  function currentReceipt(receipt, state) {
    return Boolean(receipt && receipt.result === "passed" &&
      receipt.sourceRevision === state.sourceRevision && receipt.policyRevision === state.policyRevision);
  }
  function evidenceReady(state) {
    return currentReceipt(state.lean, state) && currentReceipt(state.quint, state);
  }
  function evidenceStep(state, event) {
    if (!state || !event) throw new TypeError("state and event required");
    if (event.type === "reset") return initialEvidence();
    if (event.type === "revise-source") return { ...state, sourceRevision: state.sourceRevision + 1,
      verified: false, last: "Source changed. Previous receipts are stale; verification cleared." };
    if (event.type === "revise-policy") return { ...state, policyRevision: state.policyRevision + 1,
      verified: false, last: "Policy changed. Previous receipts are stale; verification cleared." };
    if (event.type === "record") {
      if (!["lean", "quint"].includes(event.lane) || !["passed", "failed"].includes(event.result))
        throw new RangeError("unknown verification lane or result");
      const receipt = { sourceRevision: state.sourceRevision, policyRevision: state.policyRevision, result: event.result };
      return { ...state, [event.lane]: receipt, verified: false,
        last: event.lane.toUpperCase() + " " + event.result + " recorded for the current identities. Re-evaluation required." };
    }
    if (event.type === "verify") {
      const verified = evidenceReady(state);
      return { ...state, verified, last: verified
        ? "Verified within the model: both current lanes passed. Domain authority is unchanged."
        : "Verification refused: both lanes must pass for the same current source and policy." };
    }
    throw new RangeError("unknown evidence event");
  }
  return Object.freeze({ substitution, finiteOrbit, isPrime, initialEvidence, currentReceipt, evidenceReady, evidenceStep });
});

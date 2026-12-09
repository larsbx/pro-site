// Shared semantic help affordance; the dialog/controller lives once per document.
// SSR emits the same native button and hidden-description reference as the
// Python catalogue. This adds no island, state, animation, or remote dependency.
import topics from "../../assets/pedagogy.json";

export function describe(topic) {
  if (!topics[topic]) throw Error("Unknown pedagogical topic: "+topic);
  return {"data-ped-topic":topic,"aria-describedby":"ped-desc-"+topic};
}
export function Help({topic}) {
  if (!topics[topic]) throw Error("Unknown pedagogical topic: "+topic);
  return <button type="button" class="ped-help-trigger" data-ped-help={topic}
      aria-label={"About "+topics[topic].title} aria-haspopup="dialog"
      aria-controls="ped-help-dialog" aria-expanded="false">
    <span class="ped-help-glyph" aria-hidden="true">?</span>
  </button>;
}
export function HelpField({topic,children,klass=""}) {
  return <div class={"ped-field "+klass}>{children}<Help topic={topic}/></div>;
}
export function HelpAction({topic,children}) {
  return <span class="ped-action">{children}<Help topic={topic}/></span>;
}

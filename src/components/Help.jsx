// Contextual descriptions live in the indexed entry, not a dialog.
// SSR emits the same semantic description reference as the
// Python catalogue. This adds no island, state, animation, or remote dependency.
import topics from "../../assets/pedagogy.json";

export function describe(topic) {
  if (!topics[topic]) throw Error("Unknown pedagogical topic: "+topic);
  return {"data-ped-topic":topic,"aria-describedby":"ped-desc-"+topic};
}
export function Help({topic}) {
  if (!topics[topic]) throw Error("Unknown pedagogical topic: "+topic);
  return <span hidden {...describe(topic)}/>;
}
export function HelpField({topic,children,klass=""}) {
  return <div class={"ped-field "+klass}>{children}<Help topic={topic}/></div>;
}
export function HelpAction({topic,children}) {
  return <span class="ped-action">{children}<Help topic={topic}/></span>;
}

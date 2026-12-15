import { SuggestButton } from "./SuggestButton";
import s from "./suggest.module.css";

export function SuggestStrip() {
  return (
    <section className={s.ask} aria-labelledby="suggest-h">
      <div>
        <h2 id="suggest-h">Is something missing?</h2>
        <p>Suggest a feature, a tool or a kind of job. No sign-up needed.</p>
      </div>
      <SuggestButton className="btn btn--primary">Suggest a feature</SuggestButton>
    </section>
  );
}

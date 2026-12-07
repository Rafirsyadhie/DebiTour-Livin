import { Toggle } from '../common/Fields.jsx';
import { DEFAULT_PARAMETERS } from '../../data/defaultDetectionSettings.js';

function Row({ title, description, htmlFor, children }) {
  const Title = htmlFor ? 'label' : 'p';
  return (
    <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="max-w-xl">
        <Title htmlFor={htmlFor} className="block text-sm font-medium text-ink">
          {title}
        </Title>
        <p className="mt-0.5 text-sm leading-relaxed text-subtle">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Range({ id, value, min, max, step = 5, onChange, suffix = '%', label }) {
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        className="h-11 w-44 accent-navy-800"
      />
      <output htmlFor={id} className="num w-12 rounded-md bg-canvas px-2 py-1 text-center text-sm font-semibold text-ink">
        {value}
        {suffix}
      </output>
    </div>
  );
}

export function ParametersPanel({ parameters, onChange }) {
  const p = { ...DEFAULT_PARAMETERS, ...parameters };
  return (
    <section id="panel-parameters" role="tabpanel" aria-labelledby="tab-parameters" className="rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-4 py-4 sm:px-5">
        <h2 className="text-[15px] font-semibold text-ink">Detection parameters</h2>
        <p className="mt-1 text-sm text-subtle">Thresholds and switches used by the heuristics. Changes apply to the next check.</p>
      </div>
      <div className="divide-y divide-line">
        <Row title="Detect foreign language" description="Flag English words and phrases that are not in Allowed Words, and content that is mostly English.">
          <Toggle checked={p.detectForeignLanguage} onChange={(v) => onChange({ detectForeignLanguage: v })} label="Detect foreign language" />
        </Row>
        <Row
          title="Foreign language dominance"
          htmlFor="param-foreign"
          description="Share of English function words (the, and, for) at which content counts as fully foreign, which is an Issue."
        >
          <Range
            id="param-foreign"
            label="Foreign language dominance threshold"
            value={p.foreignDominanceThreshold}
            min={50}
            max={95}
            onChange={(v) => onChange({ foreignDominanceThreshold: v })}
          />
        </Row>
        <Row title="Detect unexplained abbreviations" description="Flag all-caps abbreviations without a written-out form, unless listed in Allowed Words.">
          <Toggle checked={p.detectAbbreviations} onChange={(v) => onChange({ detectAbbreviations: v })} label="Detect unexplained abbreviations" />
        </Row>
        <Row title="Negation-aware matching" description={'Skip forbidden claims inside a negation, e.g. "tidak dijamin untung" or "jangan berikan OTP".'}>
          <Toggle checked={p.negationAware} onChange={(v) => onChange({ negationAware: v })} label="Negation-aware matching" />
        </Row>
        <Row
          title="Disclaimer typo tolerance"
          htmlFor="param-typo"
          description="Minimum word similarity for a misspelled word in a mandatory statement to count as a typo (Warning) instead of a missing word (Issue)."
        >
          <Range id="param-typo" label="Disclaimer typo tolerance" value={p.disclaimerTolerance} min={70} max={95} onChange={(v) => onChange({ disclaimerTolerance: v })} />
        </Row>
        <Row title="Minimum OCR confidence" htmlFor="param-ocr" description="Below this confidence the checker warns that extracted text may be inaccurate and should be reviewed.">
          <Range id="param-ocr" label="Minimum OCR confidence" value={p.ocrMinConfidence} min={30} max={90} onChange={(v) => onChange({ ocrMinConfidence: v })} />
        </Row>
      </div>
    </section>
  );
}

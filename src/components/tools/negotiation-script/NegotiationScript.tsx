"use client";

import { useLocalStorage } from "@/lib/useLocalStorage";
import { CURRENCIES, formatMoney, formatPct } from "@/lib/text/money";
import { DOS_AND_DONTS, EMPTY_INPUT, REGION_NOTES, buildScript, type NegotiationInput, type Region } from "@/lib/tools/negotiation-script/script";
import { CheckField, NumberField, SelectField, TextField, useCopy } from "@/components/tools/take-home-pay/fields";
import st from "./negotiation-script.module.css";

interface State extends NegotiationInput {
  currency: string;
}

const DEFAULTS: State = { ...EMPTY_INPUT, currency: "USD" };

const EXAMPLE: State = {
  ...EMPTY_INPUT,
  currency: "USD",
  yourName: "Alex Kim",
  contactName: "Jordan",
  company: "Northwind Analytics",
  role: "Junior Data Analyst",
  region: "us",
  offerBase: 68_000,
  askBase: 74_000,
  askSignOn: 0,
  askStartDate: "",
  askLearning: 1_500,
  competing: false,
  marketData:
    "The posted range for this role was $65,000 to $80,000, and similar analyst roles in Chicago list $70,000 to $78,000",
  reasons:
    "My internship project cut a weekly reporting task from four hours to twenty minutes\nI already use SQL and Tableau daily, so I can contribute from the first month",
  excitement: "the work on the customer insights team",
  readyToAccept: true,
};

const REGIONS: { value: Region; label: string }[] = [
  { value: "us", label: "United States" },
  { value: "ukeu", label: "United Kingdom or Europe" },
  { value: "india", label: "India" },
  { value: "other", label: "Somewhere else" },
];

export function NegotiationScript() {
  const [saved, setSaved] = useLocalStorage<State>("negotiation-script:v1", DEFAULTS);
  const s: State = { ...DEFAULTS, ...saved };
  const set = (patch: Partial<State>) => setSaved((p) => ({ ...DEFAULTS, ...p, ...patch }));
  const [copied, copy] = useCopy();

  const money = (n: number) => formatMoney(n, s.currency);
  const script = buildScript(s, money);
  const emailText = `Subject: ${script.subject}\n\n${script.email}`;
  const raise = s.offerBase > 0 && s.askBase > 0 ? s.askBase / s.offerBase - 1 : NaN;
  const sym = s.currency;
  const region = REGION_NOTES[s.region];

  return (
    <div className={st.root}>
      <div className="grid" style={{ rowGap: "var(--s-5)" }}>
        <form className={`tool-panel span-5 ${st.form}`} onSubmit={(e) => e.preventDefault()} aria-labelledby="ns-form-h">
          <div className={st.formHead}>
            <h2 id="ns-form-h" className="t-card">
              Your offer and your ask
            </h2>
            <div className="btn-row">
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setSaved(EXAMPLE)}>
                Try an example
              </button>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setSaved({ ...DEFAULTS, currency: s.currency, region: s.region })}>
                Clear form
              </button>
            </div>
          </div>

          <fieldset className={st.group}>
            <legend>The offer</legend>
            <div className={st.pair}>
              <TextField label="Your name" value={s.yourName} onChange={(yourName) => set({ yourName })} />
              <TextField label="Recruiter or manager" value={s.contactName} onChange={(contactName) => set({ contactName })} placeholder="First name" />
              <TextField label="Company" value={s.company} onChange={(company) => set({ company })} />
              <TextField label="Role" value={s.role} onChange={(role) => set({ role })} />
            </div>
            <div className={st.pair}>
              <SelectField label="Where the job is" value={s.region} options={REGIONS} onChange={(r) => set({ region: r, currency: r === "india" ? "INR" : r === "ukeu" && s.currency === "USD" ? "GBP" : s.currency })} />
              <SelectField
                label="Currency"
                value={s.currency}
                options={CURRENCIES.map((c) => ({ value: c.code, label: c.code }))}
                onChange={(currency) => set({ currency })}
              />
            </div>
            <CheckField
              label="Pay is the same for everyone (campus or graduate programme)"
              checked={s.fixedPay}
              onChange={(fixedPay) => set({ fixedPay })}
              hint="The script will ask about other things instead of base pay."
            />
            {!s.fixedPay && (
              <NumberField label={s.region === "india" ? "Offered CTC" : "Offered base salary"} value={s.offerBase} onChange={(offerBase) => set({ offerBase })} suffix={`${sym} / year`} />
            )}
          </fieldset>

          <fieldset className={st.group}>
            <legend>What you want (leave blank what you won&apos;t ask for)</legend>
            {!s.fixedPay && (
              <NumberField
                label={s.region === "india" ? "CTC you'd like" : "Base salary you'd like"}
                value={s.askBase}
                onChange={(askBase) => set({ askBase })}
                suffix={`${sym} / year`}
                hint={
                  Number.isFinite(raise) && raise > 0
                    ? `${formatPct(raise)} above the offer. Pick a number you can back with data.`
                    : "Pick a specific number you can back with market data."
                }
              />
            )}
            <div className={st.pair}>
              <NumberField label={s.region === "india" ? "Joining bonus" : "Sign-on bonus"} value={s.askSignOn} onChange={(askSignOn) => set({ askSignOn })} suffix={sym} />
              <NumberField label="Relocation support" value={s.askRelocation} onChange={(askRelocation) => set({ askRelocation })} suffix={sym} />
              <NumberField label="Learning budget" value={s.askLearning} onChange={(askLearning) => set({ askLearning })} suffix={`${sym} / year`} />
              <TextField label="Start date" value={s.askStartDate} onChange={(askStartDate) => set({ askStartDate })} placeholder="1 September" />
              <TextField label="Remote or hybrid" value={s.askRemote} onChange={(askRemote) => set({ askRemote })} placeholder="Two days a week from home" />
              <TextField label="Title" value={s.askTitle} onChange={(askTitle) => set({ askTitle })} placeholder="Software Engineer I" />
            </div>
            <TextField
              label="Location or team"
              value={s.askLocationTeam}
              onChange={(askLocationTeam) => set({ askLocationTeam })}
              placeholder="the Bengaluru office, or the payments team"
            />
          </fieldset>

          <fieldset className={st.group}>
            <legend>Your case</legend>
            <TextField
              label="What excites you about the role"
              value={s.excitement}
              onChange={(excitement) => set({ excitement })}
              placeholder="the work on the customer insights team"
            />
            <TextField
              label="Market data you have"
              value={s.marketData}
              onChange={(marketData) => set({ marketData })}
              multiline
              rows={2}
              placeholder="The posted range was …; similar roles in this city list …"
              hint="Posted pay ranges, university salary reports and pay surveys are good sources. Name them."
            />
            <TextField
              label="Your strongest reasons (one per line)"
              value={s.reasons}
              onChange={(reasons) => set({ reasons })}
              multiline
              rows={3}
              placeholder={"An internship project with a measurable result\nA skill the team needs that you already have"}
            />
            <CheckField label="I have a competing offer" checked={s.competing} onChange={(competing) => set({ competing })} />
            {s.competing && (
              <TextField
                label="Competing offer, as it really is"
                value={s.competingDetails}
                onChange={(competingDetails) => set({ competingDetails })}
                placeholder="Globex offered $72,000 base"
                hint="Only what is true and in writing. You may be asked to show it."
              />
            )}
            <CheckField
              label="I'll accept if they meet my ask"
              checked={s.readyToAccept}
              onChange={(readyToAccept) => set({ readyToAccept })}
              hint="Adds a line saying so. Only tick this if it is true."
            />
          </fieldset>
        </form>

        <div className={`span-7 ${st.col}`}>
          <div className={`tool-panel tool-panel--surface ${st.out}`}>
            <div className={st.outHead}>
              <h2 className="t-card" id="ns-email-h">
                Email
              </h2>
              <button type="button" className="btn btn--primary" onClick={() => copy("email", emailText)}>
                {copied === "email" ? "Copied" : copied === "failed:email" ? "Copy failed" : "Copy email"}
              </button>
            </div>
            <p className="t-small">
              <span className="muted">Subject: </span>
              {script.subject}
            </p>
            <div className={st.letter} aria-labelledby="ns-email-h" aria-live="polite">
              {script.email}
            </div>
            <p className="t-small muted">Words in [brackets] are placeholders: fill them in the form or edit them after you paste.</p>
          </div>

          <div className={`tool-panel ${st.out}`}>
            <div className={st.outHead}>
              <h2 className="t-card" id="ns-phone-h">
                Phone script
              </h2>
              <button type="button" className="btn btn--secondary" onClick={() => copy("phone", script.phone)}>
                {copied === "phone" ? "Copied" : copied === "failed:phone" ? "Copy failed" : "Copy phone script"}
              </button>
            </div>
            <div className={st.letter} aria-labelledby="ns-phone-h">
              {script.phone}
            </div>
          </div>

          {s.askBase > 0 && !s.fixedPay && s.offerBase > 0 && s.askBase <= s.offerBase && (
            <p className="tag tag--warn" role="status">
              Your ask of {money(s.askBase)} is not above the offer of {money(s.offerBase)}.
            </p>
          )}
        </div>
      </div>

      <div className={st.notes}>
        <div className="tool-panel">
          <h2 className="t-card">Do</h2>
          <ul className={st.list}>
            {DOS_AND_DONTS.do.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="tool-panel">
          <h2 className="t-card">Don&apos;t</h2>
          <ul className={st.list}>
            {DOS_AND_DONTS.dont.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="tool-panel tool-panel--surface">
          <h2 className="t-card">Notes for {region.title}</h2>
          <ul className={st.list}>
            {region.notes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

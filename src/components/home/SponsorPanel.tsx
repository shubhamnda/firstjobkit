import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, Plus } from "lucide-react";
import { SITE, withBase } from "@/lib/site";
import { SPONSORS, SPONSOR_SLOTS, type Sponsor } from "@/lib/sponsors";
import s from "./sponsor-panel.module.css";

function Badge({ sp }: { sp: Sponsor }) {
  return sp.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={s.logo} src={withBase(sp.logo)} alt="" width={44} height={44} />
  ) : (
    <span className={s.logo} style={{ background: sp.colour }} aria-hidden="true">{sp.initials}</span>
  );
}

/** The right side of the hero: the featured sponsor spot, the sponsor grid and how to get a slot. */
export function SponsorPanel() {
  const featured = SPONSORS.find((x) => x.featured);
  const grid = SPONSORS.filter((x) => !x.featured).slice(0, SPONSOR_SLOTS);
  // No empty "Your brand here" boxes: open slots only even out a row next to a real sponsor.
  const open = grid.length % 2;
  const mail = `mailto:${SITE.contact.email}?subject=${encodeURIComponent("Sponsoring FirstJobKit")}`;

  return (
    <aside className={s.panel} aria-label="Sponsors">
      {featured ? (
        <a className={s.featured} href={featured.url} target="_blank" rel="sponsored noopener">
          <Badge sp={featured} />
          <span className={s.featuredText}>
            <strong>Powered by {featured.name}</strong> <span className={s.soft}>· {featured.line}</span>
          </span>
          <ArrowRight size={20} aria-hidden="true" />
        </a>
      ) : (
        <Link className={s.featured} href="/sponsor/">
          <span className={`${s.logo} ${s.logoOpen}`} aria-hidden="true"><Plus size={20} /></span>
          <span className={s.featuredText}>
            <strong>Your brand here</strong> <span className={s.soft}>· the top spot</span>
          </span>
          <ArrowRight size={20} aria-hidden="true" />
        </Link>
      )}

      {grid.length > 0 && (
      <>
      <div className={s.head}>
        <h2 id="sponsor-h" className={s.label}>Sponsored by</h2>
        <span className={`hand ${s.hand}`} aria-hidden="true">they keep it free ♥</span>
      </div>

      <ul className={s.grid}>
        {grid.map((sp) => (
          <li key={sp.name}>
            <a className={s.slot} href={sp.url} target="_blank" rel="sponsored noopener">
              <Badge sp={sp} />
              <span className={s.text}>
                <span className={s.name}>
                  {sp.name}
                  {sp.badge && <span className={s.pill}>{sp.badge}</span>}
                </span>
                <span className={s.line}>{sp.line}</span>
              </span>
              <ArrowRight size={18} className={s.arrow} aria-hidden="true" />
            </a>
          </li>
        ))}
        {Array.from({ length: open }, (_, i) => (
          <li key={`open-${i}`}>
            <Link className={`${s.slot} ${s.slotOpen}`} href="/sponsor/">
              <span className={`${s.logo} ${s.logoOpen}`} aria-hidden="true"><Plus size={18} /></span>
              <span className={s.text}>
                <span className={s.name}>Your brand here</span>
                <span className={s.line}>Reach active job seekers</span>
              </span>
              <ArrowRight size={18} className={s.arrow} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      </>
      )}

      <div className={s.ask}>
        <span className={s.avatar} aria-hidden="true">SN</span>
        <span className={s.askText}>
          <strong>{grid.length ? "Want one of these slots?" : "Want to sponsor FirstJobKit?"}</strong>
          <a href={SITE.contact.x} target="_blank" rel="noopener">
            DM me on X <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </span>
        <a className={s.mail} href={mail} aria-label={`Email ${SITE.contact.email}`} title={SITE.contact.email}>
          <Mail size={20} />
        </a>
      </div>
    </aside>
  );
}

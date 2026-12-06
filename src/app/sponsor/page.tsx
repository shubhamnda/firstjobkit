import type { Metadata } from "next";
import { ArrowUpRight, Coffee, Mail } from "lucide-react";
import { TextPage } from "@/components/site/TextPage";
import { SITE } from "@/lib/site";
import { TOOLS } from "@/lib/tools";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/sponsor/", {
  title: "Sponsor FirstJobKit",
  description: "Put your brand in front of people looking for their next job, from students to senior professionals. Sponsors keep every tool free.",
});

export default function SponsorPage() {
  return (
    <TextPage
      title="Sponsor FirstJobKit"
      lead={`FirstJobKit is free: ${TOOLS.length} tools and a daily job search for everyone, at every level. Sponsors pay for that.`}
    >
      <div className="btn-row" style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "8px 0 8px" }}>
        <a className="btn btn--primary" href={`mailto:${SITE.contact.email}?subject=${encodeURIComponent("Sponsoring FirstJobKit")}`}>
          <Mail size={18} aria-hidden="true" /> Email {SITE.contact.email}
        </a>
        <a className="btn btn--secondary" href={SITE.contact.x} target="_blank" rel="noreferrer">
          DM {SITE.contact.xHandle} on X <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
      <h2>Where sponsors appear</h2>
      <ul>
        <li><strong>The sponsor slots on the home page</strong>, right under the main card: your logo, name and one line, linked to your site.</li>
        <li>Every slot is labelled “Sponsored by”, so visitors always know.</li>
      </ul>
      <h2>Who sees it</h2>
      <p>
        Job seekers in every country, from students looking for internships to experienced people changing roles, who
        are writing resumes, practising interviews, comparing offers and searching jobs.
      </p>
      <h2>The rules</h2>
      <ul>
        <li>No tracking scripts, pixels or cookies. A sponsor slot is a plain link.</li>
        <li>No companies that charge job seekers fees, sell “guaranteed placements” or post fake jobs.</li>
        <li>Sponsors do not change job results, rankings or tool answers.</li>
      </ul>
      <h2>Just want to say thanks?</h2>
      <p>
        If a tool helped you land an interview or an offer, you can{" "}
        <a href={SITE.coffee} target="_blank" rel="noopener">buy me a coffee</a>. It pays for the domain and keeps the
        tools free for the next job seeker.
      </p>
      <p>
        <a className="btn btn--secondary" href={SITE.coffee} target="_blank" rel="noopener">
          <Coffee size={18} aria-hidden="true" /> Buy me a coffee
        </a>
      </p>
      <h2>Get in touch</h2>
      <p>
        Email <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a> or send a DM on X to{" "}
        <a href={SITE.contact.x} target="_blank" rel="noreferrer">{SITE.contact.xHandle}</a> with your company name and what you’d
        like to show.
      </p>
    </TextPage>
  );
}

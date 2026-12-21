import React, { useEffect, useState } from "react";
import { KoiPond } from "./KoiPond";
import emailjs from "@emailjs/browser";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { meta, intro, experience, recommendations, projects, skills, contactConfig, socialprofils } from "../../content_option";
import "./style.css";

const RESUME = `${process.env.PUBLIC_URL}/Kartikey-Sondhi-Resume.pdf`;

const pad = (n) => String(n).padStart(2, "0");

// Light (moss and persimmon) or dark (dusk pond): the visitor's last choice, else their system setting.
const initialTheme = () => {
  try {
    const saved = window.localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch (e) {
    // storage can be blocked; fall through to the system setting
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const ROTATE_MS = 6000;

// One recommendation at a time, crossfading to the next. The active dot's progress bar is the
// timer: when its animation ends the next quote shows, so hovering (which pauses the bar) pauses
// the rotation too, and with reduced motion (no animation) quotes change only on click.
const Recommendations = ({ items }) => {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const next = () => setActive((i) => (i + 1) % items.length);

  return (
    <div
      className="recs"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="recs__stage">
        {items.map((r, i) => (
          <figure key={r.name} className={`rec${i === active ? " rec--on" : ""}`} aria-hidden={i !== active}>
            <blockquote>“{r.quote}”</blockquote>
            <figcaption>
              <strong>{r.name}</strong>
              <span>{r.title}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="recs__dots" role="tablist" aria-label="Choose a recommendation">
        {items.map((r, i) => (
          <button
            key={r.name}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={`Recommendation from ${r.name}`}
            className={`recs__dot${i === active ? " recs__dot--on" : ""}`}
            onClick={() => setActive(i)}
          >
            {/* the bar fills while this quote is showing */}
            <span
              onAnimationEnd={i === active ? next : undefined}
              style={{ animationDuration: `${ROTATE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export const Site = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("I reply within two days.");
  const [sending, setSending] = useState(false);
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("theme", theme);
    } catch (e) {
      // not saved; the toggle still works for this visit
    }
  }, [theme]);

  const onField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const send = (e) => {
    e.preventDefault();
    if (!form.email || !form.message) return setStatus("Add your email and a message.");
    const { YOUR_SERVICE_ID, YOUR_TEMPLATE_ID, YOUR_USER_ID: PUBLIC_KEY, YOUR_EMAIL } = contactConfig;
    if (YOUR_SERVICE_ID && YOUR_TEMPLATE_ID && PUBLIC_KEY) {
      setSending(true);
      emailjs
        .send(YOUR_SERVICE_ID, YOUR_TEMPLATE_ID, { from_name: form.email, user_name: form.name, to_name: YOUR_EMAIL, message: form.message, reply_to: form.email }, { publicKey: PUBLIC_KEY })
        .then(
          () => { setStatus("Sent. Thank you — I'll be in touch."); setForm({ name: "", email: "", message: "" }); },
          (err) => setStatus(`Couldn't send: ${err.text || err.message}`)
        )
        .finally(() => setSending(false));
    } else {
      const body = encodeURIComponent(`${form.message}\n\n— ${form.name} (${form.email})`);
      window.location.href = `mailto:${YOUR_EMAIL}?subject=${encodeURIComponent("Hello from " + (form.name || "your site"))}&body=${body}`;
      setStatus("Opening your mail app…");
    }
  };

  return (
    <HelmetProvider>
      <Helmet>
        <meta charSet="utf-8" />
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
      </Helmet>
      <div className="site">
        <KoiPond theme={theme} />
        <div className="wrap">
          <nav className="nav">
            <a href="#top" className="nav__brand">{intro.name}</a>
            <div className="nav__links">
              <a href="#experience">Experience</a>
              <a href="#work">Work</a>
              <a href="#resume">Resume</a>
              <a href="#skills">Skills</a>
              <button
                type="button"
                className="nav__theme"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                <span aria-hidden="true" />{theme === "dark" ? "Light" : "Dark"}
              </button>
              <a href="#contact" className="nav__cta">Contact →</a>
            </div>
          </nav>

          <header id="top" className="hero">
            <div className="hero__status"><span className="square" /><span>{intro.status}</span></div>
            <h1 className="hero__title">AI engineer. I build LLM systems that <em>hold up</em>.</h1>
            <p className="hero__lede">{intro.lede}</p>
            <div className="hero__actions">
              <a href="#contact" className="btn btn--dark">Get in touch <span>→</span></a>
              <a href="#work" className="btn btn--outline">See work</a>
              <a href={RESUME} target="_blank" rel="noreferrer" className="btn btn--outline">Resume ↓</a>
            </div>
          </header>

          <section id="resume" className="resume">
            <div className="resume__text">
              <span className="caption caption--olive">Résumé</span>
              <h2>The short version, on one page.</h2>
              <p>Experience, research and projects in a single PDF.</p>
            </div>
            <div className="resume__actions">
              <a href={RESUME} target="_blank" rel="noreferrer" className="btn btn--dark">View resume <span>↗</span></a>
              <a href={RESUME} download="Kartikey-Sondhi-Resume.pdf" className="btn btn--outline">Download PDF ↓</a>
            </div>
          </section>

          <section id="experience" className="block">
            <div className="block__head">
              <h2>Experience</h2>
              <span className="caption">{pad(experience.length)} roles</span>
            </div>
            {experience.map((x) => (
              <article key={x.role + x.dates} className="job">
                <div className="job__head">
                  <h3>{x.role}, {x.org}{x.flex && <span className="job__flex"> ({x.flex})</span>}</h3>
                  <span className="caption">{x.dates}</span>
                </div>
                <p className="job__team">{x.team}</p>
                <ul className="job__points">{x.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
              </article>
            ))}
          </section>

          <section id="work" className="block">
            <div className="block__head">
              <h2>Selected work</h2>
              <span className="caption">{pad(projects.length)} projects</span>
            </div>
            {projects.map((p, i) => {
              const body = (
                <>
                  <span className="project__n">{pad(i + 1)}</span>
                  <div className="project__name">
                    <h3>{p.title}</h3>
                    <p className="caption caption--olive">{p.tag}</p>
                  </div>
                  <p className="project__desc">{p.desc}</p>
                  <span className="project__arrow">{p.link ? "↗" : ""}</span>
                </>
              );
              return p.link ? (
                <a key={p.title} href={p.link} target="_blank" rel="noreferrer" className="project">{body}</a>
              ) : (
                <div key={p.title} className="project project--static">{body}</div>
              );
            })}
          </section>

          <section id="recommendations" className="block">
            <div className="block__head">
              <h2>Recommendations</h2>
              <span className="caption">In their words</span>
            </div>
            <Recommendations items={recommendations} />
          </section>

          <section id="skills" className="block">
            <div className="block__head">
              <h2>Skills</h2>
              <span className="caption">What I work with</span>
            </div>
            <div className="skills">
              {skills.map((g) => (
                <div key={g.title} className="skills__col">
                  <div className="skills__title"><span className="square" /><span className="caption caption--olive">{g.title}</span></div>
                  <ul>{g.items.map((it) => <li key={it}>{it}</li>)}</ul>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section id="contact" className="contact">
          <div className="contact__inner">
            <div className="contact__info">
              <span className="caption caption--light">Contact</span>
              <h2>Building something ambitious? <em>Let’s talk.</em></h2>
              <p>{contactConfig.description}</p>
              <div className="contact__links">
                <a href={`mailto:${contactConfig.YOUR_EMAIL}`}><span>Email</span><span>{contactConfig.YOUR_EMAIL}</span></a>
                <a href={socialprofils.linkedin.url} target="_blank" rel="noreferrer"><span>LinkedIn</span><span>{socialprofils.linkedin.label} ↗</span></a>
                <a href={socialprofils.github.url} target="_blank" rel="noreferrer"><span>GitHub</span><span>{socialprofils.github.label} ↗</span></a>
              </div>
            </div>
            <form className="form" onSubmit={send}>
              <div className="form__row">
                <label>Name<input name="name" placeholder="Your name" value={form.name} onChange={onField} /></label>
                <label>Email<input type="email" name="email" placeholder="you@company.com" value={form.email} onChange={onField} required /></label>
              </div>
              <label>Message<textarea name="message" rows="5" placeholder="What are you working on?" value={form.message} onChange={onField} required /></label>
              <div className="form__foot">
                <span>{status}</span>
                <button type="submit" disabled={sending}>{sending ? "Sending…" : "Send message"} <span>→</span></button>
              </div>
            </form>
            <div className="contact__legal">
              <span>© {new Date().getFullYear()} {intro.name}</span>
              <span>Bengaluru, India</span>
            </div>
          </div>
        </section>
      </div>
    </HelmetProvider>
  );
};

import { Fragment, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowDownRight, ArrowUp, ArrowUpRight, Github, Linkedin, Mail, MapPin, Moon, Sun } from 'lucide-react';
import { profile } from './profile';
import Stage from './Stage';
import { mountStory } from './story';
import { readPreference, savePreference, strings, type Language, type Theme } from './locale';

function Tags({ items, label }: { items: string[]; label: string }) {
  return <ul className="tags" aria-label={label}>{items.map(item => <li key={item}>{item}</li>)}</ul>;
}

export default function App() {
  const page = useRef<HTMLDivElement>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [theme, setTheme] = useState<Theme>('dark');
  const [ready, setReady] = useState(false);
  const t = strings[language];
  const { project, toolkit } = t;

  useEffect(() => {
    setLanguage(readPreference('language') === 'vi' ? 'vi' : 'en');
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.pageTitle;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.pageDescription);
  }, [language, t]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#08060a' : '#f8f5f4');
  }, [theme, ready]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let disposed = false;
    let loading = false;
    let stop: (() => void) | undefined;
    const sync = () => {
      if (!preference.matches) {
        stop?.();
        stop = undefined;
      } else if (!stop && !loading) {
        loading = true;
        void import('./motion').then(({ mountMotion }) => {
          if (disposed || !preference.matches || !page.current) return;
          stop = mountMotion();
        }).catch(() => { /* Native scrolling and visible content remain available. */ })
          .finally(() => { loading = false; });
      }
    };
    const frame = requestAnimationFrame(sync);
    preference.addEventListener('change', sync);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      preference.removeEventListener('change', sync);
      stop?.();
    };
  }, []);

  useEffect(() => mountStory(page.current!), []);

  return <div ref={page} id="top" className="page">
    <Stage hint={t.dragHint} />
    <a href="#main" className="skip-link">{t.skip}</a>
    <header className="header"><div className="shell header-inner">
      <nav aria-label={t.nav}><a href="#experience">{t.experience}</a><a href="#work">{t.work}</a><a href="#about">{t.about}</a><a className="wide-only" href="#skills">{t.skills}</a><a className="mobile-contact" href="#contact">{t.contact}</a></nav>
      <div className="header-actions">
        <div className="language-switch" role="group" aria-label={t.language}>
          {(['en', 'vi'] as const).map(option => <button key={option} type="button" lang={option} aria-label={option === 'en' ? 'English' : 'Tiếng Việt'} aria-pressed={language === option} onClick={() => {
            savePreference('language', option);
            setLanguage(option);
          }}>{option === 'en' ? 'EN' : 'VN'}</button>)}
        </div>
        <button className="theme-switch" type="button" aria-label={t.theme[theme === 'dark' ? 0 : 1]} title={t.theme[theme === 'dark' ? 0 : 1]} onClick={() => {
          const next = theme === 'dark' ? 'light' : 'dark';
          savePreference('theme', next);
          setTheme(next);
        }}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
        <a className="contact-link" href="#contact">{t.contact} <ArrowUpRight size={15} /></a>
      </div>
    </div><div className="page-progress" aria-hidden="true" /></header>
    <main id="main" tabIndex={-1}>
      <section className="hero act shell" data-scene aria-labelledby="hero-title">
        <div className="act-copy">
          <p className="eyebrow hero-kicker"><span className="marker" /> {t.role}</p>
          <h1 id="hero-title"><span className="hero-name-line">{t.name[0]}</span>{' '}<span className="hero-name-line">{t.name[1]}</span></h1>
          <p className="hero-summary">{t.summary}</p>
          <div className="hero-actions"><a className="button button-dark" href="#experience">{t.explore} <ArrowDownRight size={18} /></a><a className="button button-icon" href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={19} /></a></div>
          <div className="hero-meta"><span><MapPin size={14} /> {t.location}</span><a href="#experience"><ArrowDown size={14} /> {t.scroll}</a></div>
        </div>
      </section>

      <section id="experience" aria-labelledby="experience-title">
        {t.jobs.map((job, index) => <Fragment key={job.company}>{index > 0 && <div className="flight"><a href="#previous-role">{t.skipFlight} {job.company} <ArrowDown size={15} /></a></div>}<div id={index ? 'previous-role' : undefined} className={`act shell${index ? '' : ' act-right'}`} data-scene><div className="act-copy">
          {index === 0 && <><p className="eyebrow section-label">{t.careerLabel}</p><h2 id="experience-title">{t.experience}<span>.</span></h2><p className="act-intro">{t.careerIntro}</p></>}
          <article className="job"><p className="eyebrow">{job.period}</p><h3>{job.company}</h3><p className="job-role">{job.role}</p><ul className="highlights">{job.highlights.map(item => <li key={item}>{item}</li>)}</ul><Tags items={job.stack} label={t.tech} /></article>
        </div></div></Fragment>)}
      </section>

      <section id="work" className="act act-right shell" data-scene aria-labelledby="work-title"><div className="act-copy">
        <p className="eyebrow section-label">{t.workLabel}</p><h2 id="work-title">{t.workTitle}<span>.</span></h2>
        <article className="project">
          <p className="eyebrow">{t.projectType} / {project.period}</p><h3>{project.title}</h3><p>{project.description}</p>
          <img className="project-shot" src="/fashion-storefront.webp" width="1152" height="646" alt={t.storefrontAlt} loading="lazy" decoding="async" />
          <h4 className="project-contribution">{t.contribution}</h4><ul className="highlights">{t.projectHighlights.map(item => <li key={item}>{item}</li>)}</ul><Tags items={project.stack} label={t.tech} />
          <div className="project-links"><a href={project.demo} target="_blank" rel="noreferrer">{t.demo} <ArrowUpRight size={16} /></a><a href={project.source} target="_blank" rel="noreferrer">{t.source} <ArrowUpRight size={16} /></a></div>
        </article>
      </div></section>

      <section id="about" className="act shell" data-scene aria-labelledby="about-title"><div className="act-copy">
        <p className="eyebrow section-label">{t.profileLabel}</p><h2 id="about-title">{t.aboutTitle}<span>.</span></h2>
        <div className="about-intro"><img className="about-photo" src="/portrait.webp" alt={t.name.join(' ')} width="717" height="960" loading="lazy" decoding="async" /><p>{t.bio}</p></div>
        <div className="education"><p className="eyebrow">{t.education}</p><h3>{t.school}</h3><p>{t.degree}<br />{t.grade}</p></div>
      </div></section>

      <section id="skills" className="act act-right shell" data-scene aria-labelledby="skills-title"><div className="act-copy">
        <p className="eyebrow section-label">{t.skillsLabel}</p><h2 id="skills-title">{t.skillsTitle}<span>.</span></h2><p className="act-intro">{t.skillsIntro}</p>
        <div className="toolkit">{toolkit.map(([group, ...items]) => <div key={group}><h3>{group}</h3><Tags items={items} label={t.tech} /></div>)}</div>
      </div></section>
    </main>
    <footer id="contact" className="footer shell" data-scene><div className="act-copy"><p className="eyebrow section-label">{t.contactLabel}</p><h2>{t.contactTitle}<span>.</span></h2><a className="email" href={`mailto:${profile.email}`}>{profile.email} <ArrowUpRight size={20} /></a></div><div className="footer-bottom"><span>{t.name.join(' ').toUpperCase()} · {t.role.toUpperCase()}</span><div><a href={profile.github} target="_blank" rel="noreferrer"><Github size={16} /> GitHub</a><a href={profile.linkedin} target="_blank" rel="noreferrer"><Linkedin size={16} /> LinkedIn</a><a href={`mailto:${profile.email}`}><Mail size={16} /> Email</a></div><a href="#top" aria-label={t.back}><ArrowUp size={18} /></a></div></footer>
    <div className="hud" aria-hidden="true"><div className="shell"><span><ArrowDown size={14} /> {t.scroll}</span><i><b className="hud-line" /></i><span className="hud-count">01 / 07</span></div></div>
  </div>;
}

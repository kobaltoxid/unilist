import { useEffect, useMemo, useRef, useState } from 'react';
import { UNI, SU, LEVEL_KEY, createFormatters, deadlinesOf } from './model.js';
import { DeadlineBadge, Icon } from './Shared.jsx';

function isSofiaAdmissionsOpen() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Sofia',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const value = (type) => parts.find((part) => part.type === type)?.value;
  const minutes = Number(value('hour')) * 60 + Number(value('minute'));
  return !['Sat', 'Sun'].includes(value('weekday')) && minutes >= 540 && minutes < 780;
}

function CallHours({ t }) {
  const [open, setOpen] = useState(isSofiaAdmissionsOpen);

  useEffect(() => {
    const timer = setInterval(() => setOpen(isSofiaAdmissionsOpen()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={`hours ${open ? 'open' : 'closed'}`}>
      <span className="st">
        <span className="dot" aria-hidden="true" />
        {t(open ? 'callNow' : 'callLater')}
      </span>
      <span>{t('callWindow')}</span>
    </div>
  );
}

function ContactsPanel({ rich, t, loc }) {
  return (
    <section className="panel" id="contacts" aria-labelledby="h-contacts">
      <div className="panel-head">
        <h2 id="h-contacts">{t('contactsTitle')}</h2>
      </div>
      <div className="contacts">
        {rich.contacts.map((contact) => (
          <div className="contact" key={contact.email}>
            <span className="label">{loc(contact.label)}</span>
            {contact.room && <span className="muted small">{loc(contact.room)}</span>}
            {contact.phones.map((phone) => (
              <a
                className="phone"
                key={phone}
                href={`tel:+359${phone.replace(/^0|\s/g, '')}`}
                aria-label={`${t('call')} ${phone}`}
              >
                <Icon name="phone" />
                <span>{phone}</span>
              </a>
            ))}
            <a href={`mailto:${contact.email}`} className="small" style={{ overflowWrap: 'anywhere' }}>
              {contact.email}
            </a>
            <CallHours t={t} />
          </div>
        ))}
      </div>
    </section>
  );
}

function DeadlinePanel({ deadlines, rich, t, loc, fmtDate, language, downloadCalendar, calendarMessage }) {
  return (
    <section className="panel" id="deadlines" aria-labelledby="h-deadlines">
      <div className="panel-head">
        <h2 id="h-deadlines">{t('deadlinesTitle')}</h2>
        <button type="button" className="btn btn-quiet" onClick={downloadCalendar}>
          <Icon name="cal" />
          <span>{t('addCal')}</span>
        </button>
      </div>
      <div className="dl-rows">
        {deadlines.map((deadline) => (
          <div className="dl-row" key={deadline.lvl}>
            <span className="lvl">{t(LEVEL_KEY[deadline.lvl])}</span>
            <div className="when">
              <strong className="od-nowrap">{t('applyBy', { date: fmtDate(deadline.date) })}</strong>
              <span>
                <DeadlineBadge deadline={deadline} language={language} />
              </span>
              {rich?.deadlineNotes[deadline.lvl] && (
                <span className="muted small">
                  {loc(rich.deadlineNotes[deadline.lvl])} ·{' '}
                  <a href={rich.admissions} target="_blank" rel="noopener">
                    {t('source')}
                  </a>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="status-line" role="status">
        {calendarMessage}
      </p>
    </section>
  );
}

function TuitionPanel({ rich, t, money, tuitionTab, setTuitionTab, language }) {
  return (
    <section className="panel" id="tuition" aria-labelledby="h-tuition">
      <div className="panel-head">
        <h2 id="h-tuition">{t('tuitionTitle')}</h2>
        {rich && <span className="muted small">{t('academicYear', { y: rich.campaign })}</span>}
      </div>
      {rich ? (
        <div className="segmented tuition-tabs" role="group" aria-label={t('tuitionTitle')}>
          {['state', 'paid', 'intl'].map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={tuitionTab === tab}
              onClick={() => setTuitionTab(tab)}
            >
              {t(tab)}
            </button>
          ))}
        </div>
      ) : (
        <p className="muted">{t('tuitionNone')}</p>
      )}
      {rich && (
        <>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>{t('field')}</th>
                  <th className="num">{t('fullTime')}</th>
                  <th className="num">{t('partTime')}</th>
                </tr>
              </thead>
              <tbody>
                {rich.tuition[tuitionTab].map(([code, bg, en, fullTime, partTime]) => (
                  <tr key={code}>
                    <td>
                      <span className="muted">{code}</span> {language === 'bg' ? bg : en}
                    </td>
                    <td className="num">{money(fullTime)}</td>
                    <td className="num">{partTime ? money(partTime) : t('notOffered')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="table-note">
            <span className="badge badge-sample">{t('sample')}</span> {t('tuitionSample')}
          </p>
        </>
      )}
    </section>
  );
}

function ProgramsPanel({ rich, university, t, language, programQuery, setProgramQuery, filteredPrograms }) {
  return (
    <section className="panel" id="programs" aria-labelledby="h-programs">
      <div className="panel-head">
        <h2 id="h-programs">{t('programsTitle', { n: university.programs })}</h2>
      </div>
      {rich ? (
        <>
          <label className="field" style={{ marginBottom: 'var(--space-3)' }}>
            <span>{t('filterPrograms')}</span>
            <input
              type="search"
              autoComplete="off"
              placeholder={t('filterProgramsPh')}
              value={programQuery}
              onChange={(event) => setProgramQuery(event.target.value)}
            />
          </label>
          {rich.degrees.map((degree, index) => (
            <details className="degree" key={degree.key} open={index === 0}>
              <summary>
                {t(degree.key)}
                <span className="count">{degree.count}</span>
              </summary>
              {degree.faculties ? (
                degree.faculties.map(([bg, en, count], facultyIndex) => (
                  <details className="faculty" key={bg} open={facultyIndex === 0}>
                    <summary>
                      {language === 'bg' ? bg : en}
                      <span className="count">{count}</span>
                    </summary>
                    {facultyIndex === 0 ? (
                      <>
                        <ul className="prog-list">
                          {filteredPrograms.map(([bgName, enName]) => (
                            <li key={bgName} data-text={`${bgName} ${enName}`.toLocaleLowerCase()}>
                              <a href={rich.admissions} target="_blank" rel="noopener">
                                {language === 'bg' ? bgName : enName}
                              </a>
                              <span className="det">
                                {t('fullTime')} · {t('bachelor')}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {filteredPrograms.length === 0 && <p className="empty">{t('noPrograms')}</p>}
                      </>
                    ) : (
                      <p className="later">{t('fullListLater')}</p>
                    )}
                  </details>
                ))
              ) : (
                <p className="later">{t('fullListLater')}</p>
              )}
            </details>
          ))}
        </>
      ) : (
        <p className="muted">{t('programsGeneric')}</p>
      )}
    </section>
  );
}

function University({ language, universityId, openHome }) {
  const university = UNI[universityId] ?? UNI['sofia-university'];
  const rich = university.id === 'sofia-university' ? SU : null;
  const { t, loc, cityName, fmtDate, fmtShort, money } = createFormatters(language);
  const deadlines = deadlinesOf(university);
  const nearestDeadline = deadlines[0];
  const [tuitionTab, setTuitionTab] = useState('state');
  const [programQuery, setProgramQuery] = useState('');
  const [calendarMessage, setCalendarMessage] = useState('');
  const sectionButtons = useRef([]);

  const filteredPrograms = useMemo(() => {
    if (!rich) return [];
    const query = programQuery.trim().toLocaleLowerCase();
    return rich.fmi.filter(([bg, en]) => !query || `${bg} ${en}`.toLocaleLowerCase().includes(query));
  }, [programQuery, rich]);

  useEffect(() => {
    const buttons = sectionButtons.current.filter(Boolean);
    const sections = buttons.map((button) => document.getElementById(button.dataset.jump)).filter(Boolean);
    const markActive = (id) =>
      buttons.forEach((button) => {
        if (button.dataset.jump === id) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
    markActive(sections[0]?.id);
    if (!('IntersectionObserver' in window) || sections.length === 0) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) markActive(visible.target.id);
      },
      { rootMargin: '-140px 0px -55% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [rich, deadlines.length]);

  function jumpToSection(event) {
    const section = document.getElementById(event.currentTarget.dataset.jump);
    if (!section) return;
    section.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    section.querySelector('h2')?.setAttribute('tabindex', '-1');
  }

  function downloadCalendar() {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const events = deadlines.map((deadline) => {
      const day = deadline.date.replace(/-/g, '');
      const end = new Date(Date.parse(deadline.date) + 86_400_000)
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, '');
      const title = `${loc(university.short)}: ${t(LEVEL_KEY[deadline.lvl])}${deadline.estimated ? ` (${t('estimate', { date: fmtDate(deadline.base) })})` : ''}`;
      return [
        'BEGIN:VEVENT',
        `UID:${university.id}-${deadline.lvl}-${day}@unilist.bg`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${day}`,
        `DTEND;VALUE=DATE:${end}`,
        `SUMMARY:${title}`,
        'END:VEVENT',
      ].join('\r\n');
    });
    const file = `${university.id}-deadlines.ics`;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//unilist.bg//deadlines//EN',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n');
    try {
      const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // Sandboxed previews may block downloads; keep the confirmation visible.
    }
    setCalendarMessage(t('calDone', { file }));
  }

  const sections = [
    deadlines.length > 0 && ['deadlines', 'secDeadlines'],
    rich && ['contacts', 'secContacts'],
    ['tuition', 'secTuition'],
    ['programs', 'secPrograms', university.programs],
    rich && ['sources', 'secSources'],
  ].filter(Boolean);

  return (
    <div className="view">
      <nav className="crumbs" aria-label="Breadcrumb">
        <button type="button" onClick={openHome}>
          {t('home')}
        </button>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{loc(university.short)}</span>
      </nav>
      <header className="uni-head">
        <h1>{loc(university.name)}</h1>
        <p className="meta">
          {t(university.type === 'public' ? 'publicOne' : 'privateOne')} {t('university')} ·{' '}
          {cityName(university.city)}
          {rich && <> · {loc(rich.address)}</>}
        </p>
        {university.comp !== 'complete' && (
          <p className="notice">
            {t('partialNotice', { date: rich ? fmtDate(rich.verified) : fmtDate('2026-12-03') })}
          </p>
        )}
      </header>

      <section className="facts" aria-label={t('nextDeadline')}>
        <div className="fact od-stat">
          <span className="k">{t('nextDeadline')}</span>
          {nearestDeadline ? (
            <>
              <span className="v od-nowrap">{fmtShort(nearestDeadline.date)}</span>
              <span className="s">
                <DeadlineBadge deadline={nearestDeadline} language={language} />
              </span>
            </>
          ) : (
            <>
              <span className="v">—</span>
              <span className="s muted">{t('noDeadline')}</span>
            </>
          )}
        </div>
        <div className="fact od-stat">
          <span className="k">{t('programsStat')}</span>
          <span className="v">{university.programs}</span>
          <span className="s muted">{t('programsN', { n: university.programs })}</span>
        </div>
        <div className="fact od-stat">
          <span className="k">{t('tuitionStat')}</span>
          {university.fee ? (
            <>
              <span className="v od-nowrap">{money(university.fee)}</span>
              <span className="s">
                <span className="badge badge-sample">{t('sample')}</span> {t('perYear')}
              </span>
            </>
          ) : (
            <>
              <span className="v">—</span>
              <span className="s muted">{t('tuitionNone')}</span>
            </>
          )}
        </div>
        <div className="facts-actions">
          {university.apply && rich?.apply && (
            <a className="btn btn-red" href={rich.apply} target="_blank" rel="noopener">
              {t('applyOnline')} <Icon name="arrow" />
            </a>
          )}
          {rich && (
            <div className="links">
              <a href={rich.website} target="_blank" rel="noopener">
                {t('officialSite')}
              </a>
              <a href={rich.admissions} target="_blank" rel="noopener">
                {t('admissionsPage')}
              </a>
            </div>
          )}
        </div>
      </section>

      <nav className="section-nav od-rail" aria-label={t('pageSections')}>
        {sections.map(([id, key, count], index) => (
          <button
            key={id}
            ref={(button) => {
              sectionButtons.current[index] = button;
            }}
            type="button"
            data-jump={id}
            onClick={jumpToSection}
          >
            {t(key)}
            {count !== undefined && <span className="count">{count}</span>}
          </button>
        ))}
      </nav>

      {deadlines.length > 0 && (
        <DeadlinePanel
          deadlines={deadlines}
          rich={rich}
          t={t}
          loc={loc}
          fmtDate={fmtDate}
          language={language}
          downloadCalendar={downloadCalendar}
          calendarMessage={calendarMessage}
        />
      )}

      {rich && <ContactsPanel rich={rich} t={t} loc={loc} />}

      <TuitionPanel
        rich={rich}
        t={t}
        money={money}
        tuitionTab={tuitionTab}
        setTuitionTab={setTuitionTab}
        language={language}
      />

      <ProgramsPanel
        rich={rich}
        university={university}
        t={t}
        language={language}
        programQuery={programQuery}
        setProgramQuery={setProgramQuery}
        filteredPrograms={filteredPrograms}
      />

      {rich && (
        <section className="panel sources" id="sources" aria-labelledby="h-sources">
          <details>
            <summary>
              <h2 id="h-sources" style={{ fontSize: 'var(--text-md)' }}>
                {t('sourcesTitle')} ({rich.sources.length})
              </h2>
            </summary>
            <ul>
              {rich.sources.map((source) => (
                <li key={source}>
                  <a href={source} target="_blank" rel="noopener">
                    {source}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
    </div>
  );
}

export default University;

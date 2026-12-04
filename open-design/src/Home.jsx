import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  UNIS,
  PROGRAMS,
  TOTAL_PROGRAMS,
  LEVEL_KEY,
  nearest,
  deadlinesOf,
  createFormatters,
} from './model.js';
import { Icon, DeadlineBadge, FilterCount } from './Shared.jsx';

const PAGE_SIZE = 24;
const PHONE_PAGE_SIZE = 10;

function includesQuery(values, query) {
  return values.some((value) => value?.toLowerCase().includes(query));
}

function highlightMatch(text, query) {
  const start = text.toLowerCase().indexOf(query.toLowerCase());
  if (start < 0 || !query) return text;
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, start + query.length)}</mark>
      {text.slice(start + query.length)}
    </>
  );
}

function Hero({ language, openUniversity, openPrograms }) {
  const { t, loc, cityName, locale } = createFormatters(language);
  const [query, setQuery] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const suggestionId = (index) => `hero-opt-${index}`;
  useEffect(() => {
    if (suggestionsOpen && activeSuggestion >= 0) {
      document.getElementById(suggestionId(activeSuggestion))?.scrollIntoView({ block: 'nearest' });
    }
  }, [suggestionsOpen, activeSuggestion]);

  const matchingSuggestions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery.length < 2) return [];
    const programs = PROGRAMS.filter((program) =>
      includesQuery([program.name?.bg, program.name?.en], normalizedQuery),
    )
      .slice(0, 4)
      .map((program) => ({
        kind: 'program',
        value: loc(program.name),
        label: loc(program.name),
        detail: t(program.offers?.length === 1 ? 'offersOne' : 'offersN', { n: program.offers?.length ?? 0 }),
      }));
    const universities = UNIS.filter((university) =>
      includesQuery(
        [university.name?.bg, university.name?.en, university.short?.bg, university.short?.en],
        normalizedQuery,
      ),
    )
      .slice(0, 4)
      .map((university) => ({
        kind: 'university',
        value: university.id,
        label: loc(university.name),
        detail: `${loc(university.short)} · ${cityName(university.city)}`,
      }));
    return [
      ...programs,
      ...universities,
      { kind: 'all', value: query.trim(), label: t('seeAll', { q: query.trim() }), detail: '' },
    ];
  }, [cityName, loc, query, t]);

  const updateQuery = (value) => {
    setQuery(value);
    setActiveSuggestion(-1);
    setSuggestionsOpen(value.trim().length >= 2);
  };

  const chooseSuggestion = (suggestion) => {
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
    if (suggestion.kind === 'university') openUniversity(suggestion.value);
    else openPrograms({ q: suggestion.value });
  };

  const closeSuggestions = () => {
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
  };
  const submitSearch = () => {
    closeSuggestions();
    openPrograms({ q: query.trim() });
  };

  const handleSearchKeyDown = (event) => {
    if (matchingSuggestions.length === 0) {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitSearch();
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSuggestionsOpen(true);
      setActiveSuggestion((current) => (current + 1) % matchingSuggestions.length);
    } else if (event.key === 'ArrowUp' && suggestionsOpen) {
      event.preventDefault();
      setActiveSuggestion(
        (current) => (current - 1 + matchingSuggestions.length) % matchingSuggestions.length,
      );
    } else if (event.key === 'Escape' && suggestionsOpen) {
      event.preventDefault();
      closeSuggestions();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (suggestionsOpen && activeSuggestion >= 0) chooseSuggestion(matchingSuggestions[activeSuggestion]);
      else submitSearch();
    }
  };

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div>
        <h1 id="hero-title">{t('heroTitle')}</h1>
        <p className="lead">{t('heroLead')}</p>
        <div className="hero-search">
          <label htmlFor="hero-q">{t('heroLabel')}</label>
          <div className="search-row">
            <div
              className="combo"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) closeSuggestions();
              }}
            >
              <input
                id="hero-q"
                type="search"
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
                onFocus={() => query.trim().length >= 2 && setSuggestionsOpen(true)}
                onKeyDown={handleSearchKeyDown}
                autoComplete="off"
                enterKeyHint="search"
                placeholder={t('heroPh')}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={suggestionsOpen}
                aria-controls="hero-list"
                aria-activedescendant={
                  suggestionsOpen && activeSuggestion >= 0 ? suggestionId(activeSuggestion) : undefined
                }
              />
              {suggestionsOpen && matchingSuggestions.length > 0 && (
                <div className="combo-pop" id="hero-pop">
                  <ul id="hero-list" role="listbox" aria-label={t('heroLabel')}>
                    {matchingSuggestions.length === 1 && (
                      <li role="presentation" className="combo-empty">
                        {t('noDirect')}
                      </li>
                    )}
                    {matchingSuggestions.map((suggestion, index) => (
                      <React.Fragment key={`${suggestion.kind}-${suggestion.value}`}>
                        {suggestion.kind !== 'all' &&
                          matchingSuggestions[index - 1]?.kind !== suggestion.kind && (
                            <li role="presentation" className="combo-head">
                              {t(suggestion.kind === 'program' ? 'groupPrograms' : 'groupUnis')}
                            </li>
                          )}
                        <li
                          className={suggestion.kind === 'all' ? 'opt-all' : undefined}
                          id={suggestionId(index)}
                          role="option"
                          aria-selected={index === activeSuggestion}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => chooseSuggestion(suggestion)}
                        >
                          <span className="opt-main">
                            {suggestion.kind === 'all'
                              ? suggestion.label
                              : highlightMatch(suggestion.label, query.trim())}
                          </span>
                          {suggestion.detail && <span className="opt-sub">{suggestion.detail}</span>}
                        </li>
                      </React.Fragment>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <button type="button" className="btn btn-green" onClick={submitSearch}>
              <Icon name="search" />
              <span>{t('searchBtn')}</span>
            </button>
          </div>
          <div className="suggestions">
            <span className="suggest-label">{t('tryLabel')}</span>
            {PROGRAMS.slice(0, 3).map((program, index) => (
              <React.Fragment key={program.id ?? loc(program.name)}>
                {index > 0 && <span aria-hidden="true">·</span>}
                <button
                  type="button"
                  className="suggest"
                  onClick={() => {
                    setQuery(loc(program.name));
                    closeSuggestions();
                    openPrograms({ q: loc(program.name) });
                  }}
                >
                  {loc(program.name)}
                </button>
              </React.Fragment>
            ))}
          </div>
          <button type="button" className="english-link" onClick={() => openPrograms({ english: true })}>
            {t('englishLink')} <Icon name="arrow" />
          </button>
        </div>
      </div>
      <div
        className="stats"
        aria-label={`${UNIS.length} ${t('statInst')}, ${TOTAL_PROGRAMS} ${t('statProg')}`}
      >
        <div className="stat od-stat">
          <span className="num">{UNIS.length}</span>
          <span className="cap">{t('statInst')}</span>
        </div>
        <div className="stat od-stat">
          <span className="num">{new Intl.NumberFormat(locale).format(TOTAL_PROGRAMS)}</span>
          <span className="cap">{t('statProg')}</span>
        </div>
      </div>
    </section>
  );
}

function UpcomingDeadlines({ language, openUniversity }) {
  const { t, loc, dayOf, monthOf } = createFormatters(language);
  const upcoming = useMemo(
    () =>
      UNIS.flatMap((university) =>
        deadlinesOf(university)
          .filter((deadline) => !deadline.estimated)
          .map((deadline) => ({ university, deadline })),
      )
        .sort((left, right) => left.deadline.date.localeCompare(right.deadline.date))
        .slice(0, 5),
    [],
  );

  return (
    <section aria-labelledby="up-title">
      <div className="section-head">
        <h2 id="up-title">{t('upcoming')}</h2>
      </div>
      <ol className="upcoming-list">
        {upcoming.map(({ university, deadline }) => (
          <li key={`${university.id}-${deadline.lvl}-${deadline.date}`}>
            <button type="button" className="up-row" onClick={() => openUniversity(university.id)}>
              <time className="up-date od-stat" dateTime={deadline.date}>
                <span className="day">{dayOf(deadline.date)}</span>
                <span className="mon">{monthOf(deadline.date)}</span>
              </time>
              <span className="up-what od-field">
                <span className="uni od-truncate">{loc(university.name)}</span>
                <span className="lvl">
                  {loc(university.short)} · {t(LEVEL_KEY[deadline.lvl])}
                </span>
              </span>
              <span className="up-badge">
                <DeadlineBadge deadline={deadline} language={language} />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function UniversityCard({ university, index, language, openUniversity }) {
  const { t, loc, cityName, fmtShort, money } = createFormatters(language);
  const deadline = nearest(university);
  return (
    <article className="card" style={{ '--i': index }}>
      <h3 className="card-title">
        <button type="button" className="card-link" onClick={() => openUniversity(university.id)}>
          {loc(university.name)}
        </button>
      </h3>
      <span className="where">
        <strong>{loc(university.short)}</strong> · {cityName(university.city)} ·{' '}
        {t(university.type === 'public' ? 'publicOne' : 'privateOne')}
      </span>
      {deadline ? (
        <div className="next od-cluster">
          <span className="next-date">
            {t(LEVEL_KEY[deadline.lvl])} · <span className="od-nowrap">{fmtShort(deadline.date)}</span>
          </span>
          <DeadlineBadge deadline={deadline} language={language} />
        </div>
      ) : (
        <div className="next">
          <span className="muted">{t('noDeadline')}</span>
        </div>
      )}
      <div className="foot">
        {university.fee && (
          <>
            <span className="fee">{t('feeFrom', { fee: money(university.fee) })}</span>
            <span className="badge badge-sample">{t('sample')}</span>
          </>
        )}
        <span className="tag">{t('programsN', { n: university.programs })}</span>
        {university.comp !== 'complete' && <span className="small muted">{t('partial')}</span>}
      </div>
    </article>
  );
}

function UniversityDirectory({ language, openUniversity, isPhone }) {
  const { t, loc, cityName, locale } = createFormatters(language);
  const pageSize = isPhone ? PHONE_PAGE_SIZE : PAGE_SIZE;
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('name');
  const [shown, setShown] = useState(pageSize);
  useEffect(() => setShown(pageSize), [pageSize]);

  const cityOptions = useMemo(
    () =>
      [...new Set(UNIS.map((university) => university.city))].sort((left, right) =>
        cityName(left).localeCompare(cityName(right), locale),
      ),
    [cityName, locale],
  );

  const directory = useMemo(() => {
    const matching = UNIS.filter(
      (university) => (!city || university.city === city) && (!type || university.type === type),
    );
    return matching.sort((left, right) => {
      if (sort === 'deadline')
        return (nearest(left)?.date ?? '9999').localeCompare(nearest(right)?.date ?? '9999');
      return loc(left.name).localeCompare(loc(right.name), locale);
    });
  }, [city, locale, loc, sort, type]);

  const activeFilters = [city, type, sort !== 'name' ? sort : ''].filter(Boolean).length;
  const clearFilters = () => {
    setCity('');
    setType('');
    setSort('name');
    setShown(pageSize);
  };
  return (
    <section aria-labelledby="dir-title">
      <div className="section-head">
        <h2 id="dir-title">{t('dirTitle')}</h2>
      </div>
      <div className="filters">
        <details className="filter-more" open={!isPhone}>
          <summary>
            {t('filters')} <FilterCount count={activeFilters} />
          </summary>
          <div className="filter-more-body">
            <label className="field">
              <span>{t('city')}</span>
              <select
                id="dir-city"
                value={city}
                onChange={(event) => {
                  setCity(event.target.value);
                  setShown(pageSize);
                }}
              >
                <option value="">{t('allCities')}</option>
                {cityOptions.map((option) => (
                  <option key={option} value={option}>
                    {cityName(option)}
                  </option>
                ))}
              </select>
            </label>
            <div className="field">
              <span id="type-label">{t('type')}</span>
              <div className="segmented" role="group" aria-labelledby="type-label">
                {[
                  ['', 'all'],
                  ['public', 'public'],
                  ['private', 'private'],
                ].map(([value, key]) => (
                  <button
                    key={value || 'all'}
                    type="button"
                    aria-pressed={type === value}
                    onClick={() => {
                      setType(value);
                      setShown(pageSize);
                    }}
                  >
                    {t(key)}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span>{t('sort')}</span>
              <select
                id="dir-sort"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setShown(pageSize);
                }}
              >
                <option value="name">{t('byName')}</option>
                <option value="deadline">{t('byDeadline')}</option>
              </select>
            </label>
          </div>
        </details>
      </div>
      <div className="filter-meta">
        <p className="muted" aria-live="polite">
          {t('showing', { n: directory.length, total: UNIS.length })}
        </p>
        {activeFilters > 0 && (
          <button type="button" className="link-btn" onClick={clearFilters}>
            {t('clear')}
          </button>
        )}
      </div>
      {directory.length === 0 ? (
        <p className="empty">{t('noUnis')}</p>
      ) : (
        <div className="grid">
          {directory.slice(0, shown).map((university, index) => (
            <UniversityCard
              key={university.id}
              university={university}
              index={index}
              language={language}
              openUniversity={openUniversity}
            />
          ))}
        </div>
      )}
      {directory.length > shown && (
        <div className="more">
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => setShown((current) => current + pageSize)}
          >
            {t('showMoreLeft', { n: directory.length - shown })}
          </button>
        </div>
      )}
    </section>
  );
}

export default function Home({ language, openUniversity, openPrograms, isPhone }) {
  return (
    <div className="view">
      <Hero language={language} openUniversity={openUniversity} openPrograms={openPrograms} />
      <UpcomingDeadlines language={language} openUniversity={openUniversity} />
      <UniversityDirectory language={language} openUniversity={openUniversity} isPhone={isPhone} />
    </div>
  );
}

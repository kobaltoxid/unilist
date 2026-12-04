import { useEffect, useMemo, useRef, useState } from 'react';
import { PROGRAMS, UNI, createFormatters } from './model.js';
import { FilterCount } from './Shared.jsx';

const PAGE_SIZE = 3;
const FORM_LABELS = { ft: 'fullTime', pt: 'partTime' };

function initialProgramFilters(initialFilters = {}) {
  return {
    q: initialFilters.q ?? '',
    degree: initialFilters.degree ?? '',
    city: initialFilters.city ?? '',
    maxFee: initialFilters.maxFee ?? '',
    english: Boolean(initialFilters.english),
    shown: initialFilters.shown ?? PAGE_SIZE,
  };
}

function cityKeys(cityName, language) {
  const offeredCities = [
    ...new Set(PROGRAMS.flatMap((program) => program.offers.map(([id]) => UNI[id]?.city)).filter(Boolean)),
  ];
  return offeredCities.sort((left, right) => cityName(left).localeCompare(cityName(right), language));
}

function matchingGroups(filters) {
  const query = filters.q.trim().toLocaleLowerCase();
  const maximumFee = filters.maxFee ? Number(filters.maxFee) : null;
  let hiddenWithoutFee = 0;

  const groups = PROGRAMS.map((program) => {
    const programNameMatches =
      !query || [program.name.bg, program.name.en].join(' ').toLocaleLowerCase().includes(query);
    const offers = program.offers.filter(([universityId, , language]) => {
      const university = UNI[universityId];
      if (!university) return false;
      const universityMatches = [
        university.name.bg,
        university.name.en,
        university.short.bg,
        university.short.en,
      ]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query);
      if (!(programNameMatches || universityMatches)) return false;
      if (filters.city && university.city !== filters.city) return false;
      if (filters.english && language !== 'en') return false;
      if (maximumFee !== null) {
        if (!university.fee) hiddenWithoutFee += 1;
        if (!university.fee || university.fee > maximumFee) return false;
      }
      return true;
    });
    return { program, offers };
  }).filter(({ offers }) => offers.length > 0);
  return { groups, hiddenWithoutFee };
}

function programCountLabel(count, t) {
  return count === 1 ? t('progOne') : t('progCount', { n: count });
}

function ProgramFilters({ filters, cities, isPhone, t, cityName, money, searchRef, updateFilter }) {
  return (
    <div className="filters prog-filters">
      <label className="field field-grow">
        <span>{t('progSearch')}</span>
        <input
          ref={searchRef}
          id="prog-q"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          placeholder={t('progPh')}
          value={filters.q}
          onChange={(event) => updateFilter('q', event.target.value)}
        />
      </label>
      <details className="filter-more" data-fold-on-phone open={!isPhone}>
        <summary>
          {t('filters')}{' '}
          <FilterCount count={[filters.city, filters.english, filters.maxFee].filter(Boolean).length} />
        </summary>
        <div className="filter-more-body">
          <label className="field">
            <span>{t('degree')}</span>
            <select
              id="prog-degree"
              aria-describedby="degree-note"
              value={filters.degree}
              onChange={(event) => updateFilter('degree', event.target.value)}
            >
              <option value="">{t('bachelor')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('city')}</span>
            <select
              id="prog-city"
              value={filters.city}
              onChange={(event) => updateFilter('city', event.target.value)}
            >
              <option value="">{t('allCities')}</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {cityName(city)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('maxFee')}</span>
            <select
              id="prog-fee"
              value={filters.maxFee}
              onChange={(event) => updateFilter('maxFee', event.target.value)}
            >
              <option value="">{t('any')}</option>
              {[500, 1000, 3000].map((fee) => (
                <option key={fee} value={fee}>
                  {money(fee)}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input
              id="prog-en"
              type="checkbox"
              checked={filters.english}
              onChange={(event) => updateFilter('english', event.target.checked)}
            />
            {t('english')}
          </label>
        </div>
      </details>
    </div>
  );
}

function ProgramGroup({ program, offers, loc, cityName, money, t, openUniversity }) {
  return (
    <li className="group" key={`${program.name.bg}-${program.name.en}`}>
      <div className="group-head">
        <h2 style={{ fontSize: 'var(--text-md)' }}>{loc(program.name)}</h2>
        <span className="muted small">
          {offers.length === 1 ? t('offersOne') : t('offersN', { n: offers.length })}
        </span>
      </div>
      <ul className="offers">
        {offers.map(([universityId, forms, languageCode]) => {
          const university = UNI[universityId];
          const formText = forms
            ? forms
                .split(',')
                .map((form) => t(FORM_LABELS[form]))
                .join(', ')
            : t('formsUnknown');
          return (
            <li className="offer" key={`${universityId}-${languageCode ?? 'bg'}`}>
              <div className="who">
                <button
                  type="button"
                  data-open-uni={universityId}
                  onClick={() => openUniversity(universityId)}
                >
                  {loc(university.short)} · {loc(university.name)}
                </button>
                <span className="muted small">
                  {cityName(university.city)} · {formText}
                  {languageCode === 'en' && (
                    <>
                      {' '}
                      · <span className="tag">{t('inEnglish')}</span>
                    </>
                  )}
                </span>
              </div>
              <div className="price">
                {university.fee ? (
                  <>
                    <span className="fee">{t('feeFrom', { fee: money(university.fee) })}</span>
                    <span className="badge badge-sample">{t('sample')}</span>
                  </>
                ) : (
                  <span className="muted small">{t('feeUnknown')}</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </li>
  );
}

export default function Programs({ language, openUniversity, isPhone, initialFilters }) {
  const { t, loc, cityName, money } = createFormatters(language);
  const [filters, setFilters] = useState(() => initialProgramFilters(initialFilters));
  const searchRef = useRef(null);
  const cities = useMemo(() => cityKeys(cityName, language), [cityName, language]);
  const { groups, hiddenWithoutFee } = useMemo(() => matchingGroups(filters), [filters]);

  useEffect(() => {
    if (!initialFilters) return;
    setFilters((current) => ({ ...current, ...initialFilters, shown: PAGE_SIZE }));
  }, [initialFilters]);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value, shown: PAGE_SIZE }));
  }

  function clearFilters() {
    setFilters(initialProgramFilters());
    searchRef.current?.focus();
  }

  const visibleGroups = groups.slice(0, filters.shown);
  const hasFilters = Boolean(filters.q || filters.city || filters.english || filters.maxFee);

  return (
    <div className="view">
      <h1>{t('progTitle')}</h1>
      <p className="muted prog-lead">{t('progLead')}</p>
      <ProgramFilters
        filters={filters}
        cities={cities}
        isPhone={isPhone}
        t={t}
        cityName={cityName}
        money={money}
        searchRef={searchRef}
        updateFilter={updateFilter}
      />
      <div className="filter-meta">
        <p className="muted" id="prog-count" aria-live="polite">
          {programCountLabel(groups.length, t)}
          {hiddenWithoutFee ? ` · ${t('hiddenNoFee', { n: hiddenWithoutFee })}` : ''}
        </p>
        <button
          type="button"
          className="link-btn"
          id="prog-clear"
          hidden={!hasFilters}
          onClick={clearFilters}
        >
          {t('clear')}
        </button>
      </div>
      <p className="visually-hidden" id="degree-note">
        {t('degreeSketch')}
      </p>
      <ol className="results" id="prog-results">
        {visibleGroups.map(({ program, offers }) => (
          <ProgramGroup
            key={`${program.name.bg}-${program.name.en}`}
            program={program}
            offers={offers}
            loc={loc}
            cityName={cityName}
            money={money}
            t={t}
            openUniversity={openUniversity}
          />
        ))}
      </ol>
      {groups.length === 0 && (
        <p className="empty" id="prog-empty">
          {t('noProgResults')}
        </p>
      )}
      <div className="more">
        <button
          type="button"
          className="btn btn-quiet"
          id="prog-more"
          hidden={groups.length <= filters.shown}
          onClick={() => setFilters((current) => ({ ...current, shown: current.shown + PAGE_SIZE }))}
        >
          {t('showMore')}
        </button>
      </div>
    </div>
  );
}

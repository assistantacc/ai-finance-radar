(() => {
  const data = window.RADAR;
  if (!data) return;
  const byId = id => document.getElementById(id);
  const text = (tag, value, className) => {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  };
  const normalize = value => String(value || '').normalize('NFKC').toLocaleLowerCase('ru-RU').replace(/ё/g,'е');
  const date = value => new Intl.DateTimeFormat('ru-RU').format(new Date(`${value}T12:00:00Z`));
  const appendOptions = (select, options) => options.forEach(item => {
    const option = document.createElement('option');
    option.value = Array.isArray(item) ? item[0] : item;
    option.textContent = Array.isArray(item) && item[1] ? `${item[0]} — ${item[1]}` : option.value;
    select.append(option);
  });
  const appendAvailabilityOptions = (select, values, used, placeholder = 'Все') => {
    select.replaceChildren();
    const all = document.createElement('option');
    all.value = '';
    all.textContent = placeholder;
    select.append(all);
    for (const [label, matches, disabled] of [
      ['Есть кейсы', values.filter(value => used.has(value)), false],
      ['Пока нет кейсов', values.filter(value => !used.has(value)), true]
    ]) {
      if (!matches.length) continue;
      const group = document.createElement('optgroup');
      group.label = label;
      group.disabled = disabled;
      for (const value of matches) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        option.disabled = disabled;
        group.append(option);
      }
      select.append(group);
    }
  };

  const setupCountryFilter = (update, onChange = () => {}) => {
    const hidden = byId('filter-country');
    const trigger = byId('country-trigger');
    const panel = byId('country-panel');
    const search = byId('country-search');
    const options = byId('country-options');
    const usedCountries = new Set(data.cases.flatMap(item => item.countries));
    document.body.append(panel);
    const position = () => {
      if (panel.hidden) return;
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(360, window.innerWidth - 24);
      panel.style.width = `${width}px`;
      panel.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))}px`;
      const height = panel.offsetHeight;
      panel.style.top = `${window.innerHeight - rect.bottom >= Math.min(280,height)
        ? rect.bottom + 6 : Math.max(12, rect.top - height - 6)}px`;
    };
    const close = (focusTrigger = false) => {
      panel.hidden = true;
      trigger.setAttribute('aria-expanded','false');
      if (focusTrigger) trigger.focus();
    };
    const render = () => {
      const query = normalize(search.value.trim());
      const matches = data.countries.filter(country => normalize(country).includes(query));
      options.replaceChildren();
      for (const [label, countries, disabled] of [
        ['Есть кейсы', query ? matches.filter(country => usedCountries.has(country)) : ['Все',...matches.filter(country => usedCountries.has(country))], false],
        ['Пока нет кейсов', matches.filter(country => !usedCountries.has(country)), true]
      ]) {
        if (!countries.length) continue;
        const group = document.createElement('div');
        group.className = 'country-group';
        group.setAttribute('role','group');
        group.setAttribute('aria-label',label);
        group.append(text('div',label,'country-group-label'));
        for (const country of countries) {
          const button = text('button',country,'country-option');
          button.type = 'button';
          button.disabled = disabled;
          button.setAttribute('role','option');
          button.setAttribute('aria-selected',String(hidden.value === country || (!hidden.value && country === 'Все')));
          button.addEventListener('click',() => {
            hidden.value = country === 'Все' ? '' : country;
            trigger.textContent = country;
            onChange();
            close(true);
            update();
          });
          group.append(button);
        }
        options.append(group);
      }
      if (!matches.length) options.append(text('p','Страна не найдена','country-no-results'));
      position();
    };
    const sync = () => {trigger.textContent = hidden.value || 'Все'; render();};
    trigger.addEventListener('click',() => {
      if (!panel.hidden) {close();return;}
      panel.hidden = false;
      trigger.setAttribute('aria-expanded','true');
      search.value = '';
      render();
      position();
      search.focus();
    });
    search.addEventListener('input',render);
    search.addEventListener('keydown',event => {
      if (event.key === 'Escape') {event.preventDefault(); close(true);}
      if (event.key === 'ArrowDown') {event.preventDefault(); options.querySelector('.country-option:not(:disabled)')?.focus();}
      if (event.key === 'Enter') {event.preventDefault(); options.querySelector('.country-option:not(:disabled)')?.click();}
    });
    panel.addEventListener('keydown',event => {if (event.key === 'Escape') {event.preventDefault();close(true);}});
    document.addEventListener('click',event => {
      if (!panel.hidden && !panel.contains(event.target) && !trigger.contains(event.target)) close();
    });
    window.addEventListener('resize',position);
    document.addEventListener('scroll',position,true);
    return sync;
  };

  const setupCompanyFilter = update => {
    const hidden = byId('filter-company');
    const trigger = byId('company-trigger');
    const panel = byId('company-panel');
    const search = byId('company-search');
    const options = byId('company-options');
    const country = byId('filter-country');
    const allCompanies = [...new Set(data.cases.flatMap(item => item.companies || []))]
      .sort((a,b) => a.localeCompare(b, 'ru-RU'));
    document.body.append(panel);
    const position = () => {
      if (panel.hidden) return;
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(360, window.innerWidth - 24);
      panel.style.width = `${width}px`;
      panel.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))}px`;
      const height = panel.offsetHeight;
      panel.style.top = `${window.innerHeight - rect.bottom >= Math.min(280,height)
        ? rect.bottom + 6 : Math.max(12, rect.top - height - 6)}px`;
    };
    const close = (focusTrigger = false) => {
      panel.hidden = true;
      trigger.setAttribute('aria-expanded','false');
      if (focusTrigger) trigger.focus();
    };
    const companiesForCountry = () => {
      const matchingCases = data.cases.filter(item => !country.value || item.countries.includes(country.value));
      return [...new Set(matchingCases.flatMap(item => item.companies || []))]
        .sort((a,b) => a.localeCompare(b, 'ru-RU'));
    };
    const render = () => {
      const eligible = companiesForCountry();
      const query = normalize(search.value.trim());
      const matches = eligible.filter(company => normalize(company).includes(query));
      options.replaceChildren();
      const group = document.createElement('div');
      group.className = 'country-group';
      group.setAttribute('role','group');
      group.setAttribute('aria-label','Есть кейсы');
      group.append(text('div','Есть кейсы','country-group-label'));
      const values = query ? matches : ['Все',...matches];
      for (const company of values) {
        const button = text('button',company,'country-option');
        button.type = 'button';
        button.setAttribute('role','option');
        button.setAttribute('aria-selected',String(hidden.value === company || (!hidden.value && company === 'Все')));
        button.addEventListener('click',() => {
          hidden.value = company === 'Все' ? '' : company;
          trigger.textContent = company;
          close(true);
          update();
        });
        group.append(button);
      }
      if (values.length) options.append(group);
      if (!matches.length) options.append(text('p','Организация не найдена','country-no-results'));
      position();
    };
    const sync = () => {
      const eligible = companiesForCountry();
      if (hidden.value && !eligible.includes(hidden.value)) hidden.value = '';
      trigger.textContent = hidden.value || 'Все';
      render();
    };
    trigger.addEventListener('click',() => {
      if (!panel.hidden) {close();return;}
      panel.hidden = false;
      trigger.setAttribute('aria-expanded','true');
      search.value = '';
      render();
      position();
      search.focus();
    });
    search.addEventListener('input',render);
    search.addEventListener('keydown',event => {
      if (event.key === 'Escape') {event.preventDefault(); close(true);}
      if (event.key === 'ArrowDown') {event.preventDefault(); options.querySelector('.country-option')?.focus();}
      if (event.key === 'Enter') {event.preventDefault(); options.querySelector('.country-option')?.click();}
    });
    panel.addEventListener('keydown',event => {if (event.key === 'Escape') {event.preventDefault();close(true);}});
    document.addEventListener('click',event => {
      if (!panel.hidden && !panel.contains(event.target) && !trigger.contains(event.target)) close();
    });
    window.addEventListener('resize',position);
    document.addEventListener('scroll',position,true);
    return sync;
  };

  if (byId('case-filters')) {
    const organisation = byId('filter-organisation');
    const block = byId('filter-block');
    appendAvailabilityOptions(organisation, data.organisations,
      new Set(data.cases.flatMap(item => item.organisation)));
    const syncBlocks = () => {
      const current = block.value;
      const available = organisation.value ? data.blocksByOrganisation[organisation.value] : [];
      const used = new Set(data.cases
        .filter(item => item.organisation.includes(organisation.value))
        .flatMap(item => item.blocks));
      appendAvailabilityOptions(block, available, used,
        organisation.value === 'Другое' ? 'Нет доступных блоков' : 'Все');
      block.disabled = !organisation.value || organisation.value === 'Другое';
      block.value = used.has(current) ? current : '';
    };
    syncBlocks();
    const usedApplications = new Set(data.cases.flatMap(item => item.applications));
    for (const [group, options] of Object.entries(data.applications)) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = group;
      appendOptions(optgroup, options);
      for (const option of optgroup.querySelectorAll('option')) {
        option.disabled = !usedApplications.has(option.value);
      }
      byId('filter-application').append(optgroup);
    }
    appendAvailabilityOptions(byId('filter-action'), data.actions.map(([name]) => name),
      new Set(data.cases.flatMap(item => item.actions)));
    appendOptions(byId('filter-year'), [...new Set(data.cases.map(item => String(item.year)))].sort((a,b) => b.localeCompare(a)));
    const cards = byId('case-cards');
    data.cases.forEach((item, index) => {
      item.years = [String(item.year)];
      const card = document.createElement('a');
      card.className = `card ${item.style === 'sage' ? 'sage' : ''}`;
      card.href = `case.html?case=${encodeURIComponent(item.slug)}`;
      card.append(text('div', `${String(index + 1).padStart(2,'0')} / ${item.countries.join(', ')}`, 'card-meta'));
      card.append(text('h3', item.title));
      card.append(text('p', item.summary));
      const bottom = document.createElement('div');
      bottom.className = 'card-bottom';
      bottom.append(text('span', item.tag, 'tag'));
      card.append(bottom);
      cards.append(card);
      item.card = card;
      item.searchText = normalize([item.title,item.summary,item.text,...(item.paragraphs || []),item.source.title,item.source.site,
        ...(item.additionalSources || []).flatMap(source => [source.title, source.site]),
        item.year,...item.organisation,...item.companies,...item.countries,...item.blocks,...item.applications,...item.actions].join(' '));

    });

    const form = byId('case-filters');
    const selects = [...form.querySelectorAll('[data-case-filter]')];
    const sort = byId('case-sort');
    const search = byId('case-search');
    let query = '';
    const update = () => {
      const selected = selects.filter(select => select.value);
      const terms = normalize(query).trim().split(/\s+/u).filter(Boolean);
      const ordered = [...data.cases].sort((a,b) => sort.value === 'oldest'
        ? a.published.localeCompare(b.published) : b.published.localeCompare(a.published));
      cards.append(...ordered.map(item => item.card));
      let visible = 0;
      for (const item of data.cases) {
        const matches = selected.every(select => item[select.dataset.caseFilter].includes(select.value))
          && terms.every(term => item.searchText.includes(term));
        item.card.hidden = !matches;
        if (matches) visible++;
      }
      byId('case-count').textContent = selected.length || terms.length
        ? `Найдено: ${visible} из ${data.cases.length}` : `Кейсов: ${String(data.cases.length).padStart(2,'0')}`;
      byId('filter-empty').hidden = visible !== 0;
      byId('filter-reset').hidden = !selected.length && !terms.length && sort.value === 'newest';
    };
    const syncCompanies = setupCompanyFilter(update);
    const syncCountry = setupCountryFilter(update, syncCompanies);
    syncCompanies();
    syncCountry();
    form.addEventListener('change', event => {
      if (event.target === organisation) syncBlocks();
      update();
    });
    form.addEventListener('submit', event => {event.preventDefault(); query = search.value; update();});
    form.addEventListener('reset', () => {
      query = '';
      setTimeout(() => {
        byId('filter-country').value = '';
          byId('filter-company').value = '';
        syncBlocks();
        syncCountry();
        syncCompanies();
        update();
      },0);
    });
    search.addEventListener('input', () => {if (!search.value) {query = ''; update();}});
    update();
  }

  if (byId('case-article')) {
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = '';
    const slug = new URLSearchParams(location.search).get('case');
    const item = data.cases.find(entry => entry.slug === slug);
    const article = byId('case-article');
    if (!item) {
      article.append(text('h1','Кейс не найден'));
      document.title = 'Кейс не найден — AI finance';
      return;
    }
    document.title = `${item.title} — AI finance`;
    article.append(text('p', `${item.organisation.join(', ')} · ${item.countries.join(', ')} · ${item.source.dateLabel || date(item.published)}`, 'eyebrow'));
    article.append(text('h1', item.title));
    const body = document.createElement('div');
    body.className = 'article-body';
    const paragraphs = item.paragraphs || (item.text ? [item.text] : []);
    const narrative = document.createElement('div');
    narrative.className = 'case-copy';
    for (const paragraph of paragraphs) narrative.append(text('p', paragraph));
    body.append(narrative);
    if (item.metrics?.length) {
      const metrics = document.createElement('section');
      metrics.className = 'metric-grid';
      metrics.setAttribute('aria-label', 'Показатели кейса');
      for (const metric of item.metrics) {
        const card = document.createElement('div');
        card.className = 'metric-card';
        card.append(text('strong', metric.value, 'metric-value'));
        card.append(text('span', metric.label, 'metric-label'));
        if (metric.note) card.append(text('span', metric.note, 'metric-note'));
        metrics.append(card);
      }
      body.append(metrics);
      if (item.metricNote) body.append(text('p', item.metricNote, 'metric-footnote'));
    }
    if (item.tasks?.length) {
      body.append(text('h2', 'Решаемые задачи'));
      const tasks = document.createElement('ul');
      tasks.className = 'task-pills';
      for (const task of item.tasks) tasks.append(text('li', task));
      body.append(tasks);
    }
    body.append(text('h2', 'Классификация'));
    for (const [name, values] of [
      ['Фин.организации',item.organisation],['Страны',item.countries],['Название организации',item.companies || []],['Блоки организации',item.blocks],
      ['Область применения',item.applications],['Что делает',item.actions],['Год кейса',[String(item.year)]]
    ]) {
      const p = document.createElement('p');
      p.append(text('strong', `${name}: `), document.createTextNode(values.join(', ')));
      body.append(p);
    }
    const panel = document.createElement('section');
    panel.className = 'source-panel';
    panel.append(text('h2','Первоисточник'));
    const sources = [item.source, ...(item.additionalSources || [])];
    const links = document.createElement('div');
    links.className = 'source-links';
    for (const source of sources) {
      panel.append(text('p', `${source.title} · ${source.site} · ${source.dateLabel || date(item.published)} · ${source.language}`));
      const link = text('a','Читать оригинал');
      link.className = 'button';
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      links.append(link);
    }
    panel.append(links);
    body.append(panel);
    article.append(body);
  }
})();




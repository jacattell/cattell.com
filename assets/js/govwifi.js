(() => {
  const input = document.querySelector('#wifi-search');
  const normalise = text => text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  const areas = Array.from(document.querySelectorAll('.wifi-area'), section => {
    const name = section.querySelector('h3').textContent;
    const link = document.querySelector('a[href="#' + section.id + '"]');
    const rows = Array.from(section.querySelectorAll('li'), item => ({
      item, text: normalise(name + ' ' + item.textContent)
    }));
    return { section, name, link, rows };
  });

  function filter() {
    const words = normalise(input.value).split(' ');
    let total = 0;
    for (const { section, name, link, rows } of areas) {
      let count = 0;
      for (const { item, text } of rows) {
        item.hidden = !words.every(word => text.includes(word));
        if (!item.hidden) count++;
      }
      total += count;
      section.hidden = !count;
      const label = link.querySelector('text');
      if (label) {
        label.textContent = name + ' (' + count + ')';
        link.setAttribute('aria-label', label.textContent);
        link.toggleAttribute('data-empty', !count);
      } else {
        link.parentElement.hidden = !count;
      }
    }
    document.querySelector('#wifi-count').textContent = total + (total === 1 ? ' entry' : ' entries');
    document.querySelector('#wifi-empty').hidden = total !== 0;
  }

  function reset() {
    input.value = '';
    filter();
  }
  for (const { link, section } of areas) {
    link.addEventListener('click', () => {
      if (section.hidden) reset();
    });
  }
  input.addEventListener('input', filter);
  document.querySelector('#wifi-reset').addEventListener('click', () => {
    reset();
    input.focus();
  });
  filter();
  document.querySelector('#wifi-tools').hidden = false;
})();

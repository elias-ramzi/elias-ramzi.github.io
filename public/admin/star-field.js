// "star" field type for Sveltia CMS: a star button that toggles a boolean.
// Used by the publications' `selected` field (see config.yml). Loaded right
// after the CMS script, before the CMS starts (it waits for DOMContentLoaded).
(() => {
  const { React } = window.CMS;
  const h = React.createElement;

  const STAR =
    'M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z';

  function StarControl({ value, onChange, forID, field }) {
    const on = value === true || value === 'true';
    // A fixed label with aria-pressed: the star shows the state.
    const text = field.get('button_label') ?? 'Selected';
    return h(
      'button',
      {
        type: 'button',
        id: forID,
        'aria-pressed': on,
        onClick: () => onChange(!on),
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5em',
          padding: '0.4em 0.6em',
          border: 'none',
          borderRadius: '6px',
          background: 'transparent',
          color: 'inherit',
          font: 'inherit',
          cursor: 'pointer',
        },
      },
      h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: 28,
          height: 28,
          'aria-hidden': true,
          style: { color: on ? '#e3a008' : 'currentColor', flex: 'none' },
        },
        h('path', {
          d: STAR,
          fill: on ? 'currentColor' : 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
      ),
      h('span', null, text),
    );
  }

  window.CMS.registerFieldType({
    name: 'star',
    controlComponent: StarControl,
    previewComponent: ({ value }) => h('span', null, value === true ? '★' : '☆'),
  });
})();

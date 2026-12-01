/**
 * Bootstrap 5.3 markup → the shadcn `data-slot` contract. One table for both consumers:
 *
 *  - scripts/build-ui.mjs adds each `match` / axis selector to the compiled `[data-slot]` rule, so a
 *    Bootstrap page has the Vue components' geometry on first paint, before any script runs;
 *  - the runtime bridge (src/runtime/bootstrap.ts) writes `data-slot`, `data-variant`, `data-size` on the
 *    same elements, so state rules (`data-[state=…]`) and the motion modules apply too.
 *
 * axes: [value, bootstrap selector][] — the first selector an element matches wins. An element that
 * matches none gets the axis value 'bootstrap', which no shadcn rule uses: it keeps the base geometry and
 * Bootstrap's own colour (e.g. .btn-success). `reset: false` keeps Bootstrap's margins / float layout
 * (form-check inputs sit in the .form-check padding).
 */
export const BOOTSTRAP_SLOTS = [
  {
    slot: 'button',
    match: '.btn, .page-link',
    axes: {
      variant: [
        ['default', '.btn-primary'],
        ['destructive', '.btn-danger'],
        ['outline', '.btn-outline-primary, .btn-outline-secondary, .btn-outline-dark, .page-item.active > .page-link'],
        ['secondary', '.btn-secondary, .btn-light'],
        ['ghost', '.btn-ghost, .page-item:not(.active) > .page-link'],
        ['link', '.btn-link'],
      ],
      size: [
        ['sm', '.btn-sm'],
        ['lg', '.btn-lg'],
        ['icon', '.btn-icon, .page-link'],
        ['default', '.btn:not(.btn-sm, .btn-lg, .btn-icon)'],
      ],
    },
  },
  {
    slot: 'badge',
    match: '.badge',
    axes: {
      variant: [
        ['default', '.badge.text-bg-primary, .badge.bg-primary'],
        ['secondary', '.badge.text-bg-secondary, .badge.text-bg-light, .badge.bg-secondary'],
        ['destructive', '.badge.text-bg-danger, .badge.bg-danger'],
        ['outline', '.badge.border:not([class*="bg-"])'],
      ],
    },
  },
  { slot: 'card', match: '.card' },
  { slot: 'card-header', match: '.card-header' },
  { slot: 'card-title', match: '.card-title' },
  { slot: 'card-description', match: '.card-subtitle' },
  { slot: 'card-content', match: '.card-body' },
  { slot: 'card-footer', match: '.card-footer' },

  { slot: 'input', match: '.form-control:not(textarea, [type="range"], [type="color"], [type="file"])' },
  { slot: 'textarea', match: 'textarea.form-control' },
  { slot: 'native-select', match: '.form-select' },
  { slot: 'checkbox', match: '.form-check-input[type="checkbox"]:not([role="switch"]):not(.form-switch > *)', reset: false },
  { slot: 'switch', match: '.form-check-input[role="switch"], .form-switch > .form-check-input', reset: false },
  { slot: 'radio-group-item', match: '.form-check-input[type="radio"]', reset: false },
  { slot: 'label', match: '.form-label, .form-check-label', reset: false },

  { slot: 'table-container', match: '.table-responsive' },
  { slot: 'table', match: '.table' },
  { slot: 'table-header', match: '.table > thead' },
  { slot: 'table-body', match: '.table > tbody' },
  { slot: 'table-footer', match: '.table > tfoot' },
  { slot: 'table-row', match: '.table > * > tr' },
  { slot: 'table-head', match: '.table > * > tr > th' },
  { slot: 'table-cell', match: '.table > * > tr > td' },
  { slot: 'table-caption', match: '.table > caption' },

  { slot: 'tabs-list', match: '.nav-pills, .nav-tabs' },
  { slot: 'tabs-trigger', match: ':is(.nav-pills, .nav-tabs) .nav-link' },
  { slot: 'tabs-content', match: '.tab-content > .tab-pane' },

  { slot: 'dropdown-menu-content', match: '.dropdown-menu' },
  { slot: 'dropdown-menu-item', match: '.dropdown-item' },
  { slot: 'dropdown-menu-separator', match: '.dropdown-divider' },
  { slot: 'dropdown-menu-label', match: '.dropdown-header' },

  { slot: 'dialog-content', match: '.modal-content' },
  { slot: 'dialog-header', match: '.modal-header' },
  { slot: 'dialog-footer', match: '.modal-footer' },
  { slot: 'dialog-title', match: '.modal-title' },
  { slot: 'dialog-overlay', match: '.modal-backdrop' },
  { slot: 'dialog-close', match: '.modal .btn-close' },

  { slot: 'sheet-content', match: '.offcanvas', axes: { side: [['right', '.offcanvas-end'], ['left', '.offcanvas-start'], ['top', '.offcanvas-top'], ['bottom', '.offcanvas-bottom']] } },
  { slot: 'sheet-header', match: '.offcanvas-header' },
  { slot: 'sheet-title', match: '.offcanvas-title' },
  { slot: 'sheet-overlay', match: '.offcanvas-backdrop' },
  { slot: 'sheet-close', match: '.offcanvas .btn-close' },

  { slot: 'tooltip-content', match: '.tooltip-inner' },
  { slot: 'popover-content', match: '.popover' },

  { slot: 'progress', match: '.progress' },
  { slot: 'progress-indicator', match: '.progress-bar' },

  { slot: 'breadcrumb-list', match: '.breadcrumb' },
  { slot: 'breadcrumb-item', match: '.breadcrumb-item' },
  { slot: 'breadcrumb-link', match: '.breadcrumb-item > a' },
  { slot: 'breadcrumb-page', match: '.breadcrumb-item.active' },

  { slot: 'pagination-content', match: '.pagination' },
  { slot: 'pagination-item', match: '.page-item' },

  { slot: 'accordion-item', match: '.accordion-item' },
  { slot: 'accordion-trigger', match: '.accordion-button' },
  { slot: 'accordion-content', match: '.accordion-collapse' },
  { slot: 'accordion-content-inner', match: '.accordion-body' },

  { slot: 'collapsible-content', match: '.collapse:not(.accordion-collapse, .navbar-collapse)' },
  { slot: 'separator', match: 'hr' },
  { slot: 'skeleton', match: '.placeholder' },
]

/**
 * Classes that live on a component's inner tag without a data-slot of its own (the padded div inside
 * AccordionContent). build-ui reads them from the named source file, so they follow shadcn updates,
 * and the build fails if the tag disappears.
 */
export const SLOT_EXTRAS = [
  { slot: 'accordion-content-inner', file: 'accordion/AccordionContent.vue', tag: 'div' },
]

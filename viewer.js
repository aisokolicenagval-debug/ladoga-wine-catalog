(() => {
  'use strict';

  const { products } = window.LADOGA_CATALOG;
  const byId = id => document.getElementById(id);
  const presentation = byId('presentation');
  const dialog = document.querySelector('.product-dialog');
  const detailPage = dialog.querySelector('.detail-page');
  const close = byId('close-product');
  const contentsToggle = byId('contents-toggle');
  const contents = byId('header-contents');
  const subsectionButtons = contents.querySelectorAll('.contents-subtoggle');
  const desktopContentsHead = contents.querySelector('.contents-panel-head');
  const disclosure = byId('contents-disclosure');
  const header = disclosure.closest('.catalog-header');
  const headerLocation = byId('header-location');
  const headerLocationBranch = byId('header-location-branch');
  const headerLocationSeparator = byId('header-location-separator');
  const headerLocationLabel = byId('header-location-label');
  const coverLabel = headerLocationLabel.textContent;
  const chapterDock = byId('chapter-dock');
  const chapterControls = Array.from(presentation.querySelectorAll('.chapter'), chapter => ({
    chapter,
    control: chapter.querySelector('[data-open-contents]')
  }));
  const order = byId('slide-43');
  const download = document.querySelector('.header-download');
  const compactHeader = matchMedia('(max-width: 1049px)');
  const contentsEntries = Array.from(contents.querySelectorAll('a'), link => ({
    link,
    section: byId(link.hash.slice(1)),
    branch: link.closest('.contents-subsections')?.parentElement.querySelector(':scope > a')
  }));
  const productPrefix = '#product/';
  let currentProduct = null;
  let contentsTrigger = contentsToggle;
  let dockedControl = null;
  let navigationFrame = 0;
  let currentEntry = null;

  function arrangeHeader() {
    if (compactHeader.matches) disclosure.before(download);
    else disclosure.after(download);
  }

  compactHeader.addEventListener('change', arrangeHeader);
  arrangeHeader();

  function updateChapterDock(boundary, atBottom) {
    let controlToDock = null;
    if (!compactHeader.matches && !atBottom && order.getBoundingClientRect().top > boundary) {
      for (let index = chapterControls.length - 1; index >= 0; index--) {
        const { chapter, control } = chapterControls[index];
        const bounds = chapter.getBoundingClientRect();
        if (bounds.top > boundary) continue;
        if (bounds.bottom <= boundary || control.getBoundingClientRect().top <= boundary) controlToDock = control;
        break;
      }
    }
    if (controlToDock === dockedControl) return;

    dockedControl?.removeAttribute('data-docked');
    const focused = document.activeElement;
    dockedControl = controlToDock;
    dockedControl?.setAttribute('data-docked', '');
    chapterDock.hidden = !dockedControl;

    if (focused === dockedControl) {
      const nextFocus = chapterDock.getClientRects().length ? chapterDock : contentsToggle;
      nextFocus.focus({ preventScroll: true });
    } else if (!dockedControl && focused === chapterDock) {
      contentsToggle.focus({ preventScroll: true });
    }
  }

  function updateContentsLocation(boundary, atBottom) {
    const active = atBottom
      ? contentsEntries.at(-1)
      : contentsEntries.findLast(({ section }) => section.getBoundingClientRect().top <= boundary) ?? null;
    if (active === currentEntry) return;
    currentEntry?.link.removeAttribute('aria-current');
    currentEntry?.branch?.removeAttribute('data-current-branch');
    currentEntry = active;
    currentEntry?.link.setAttribute('aria-current', 'location');
    currentEntry?.branch?.setAttribute('data-current-branch', '');
    const branchName = currentEntry?.branch?.textContent.trim() ?? '';
    const sectionName = currentEntry?.link.textContent.trim() ?? coverLabel;
    headerLocationBranch.textContent = branchName;
    headerLocationBranch.hidden = !branchName;
    headerLocationSeparator.hidden = !branchName;
    headerLocationLabel.textContent = sectionName;
    headerLocation.title = branchName ? `${branchName} / ${sectionName}` : sectionName;
  }

  function scheduleScrollNavigation() {
    if (navigationFrame) return;
    navigationFrame = requestAnimationFrame(() => {
      navigationFrame = 0;
      const boundary = header.offsetHeight + 1;
      const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
      updateChapterDock(boundary, atBottom);
      updateContentsLocation(boundary + 20, atBottom);
    });
  }

  const observer = new ResizeObserver(entries => {
    for (const { target, contentRect } of entries) {
      if (contentRect.width === 0) continue;
      const scale = contentRect.width / 1440;
      target.style.setProperty(target === presentation ? '--panel-scale' : '--detail-scale', scale);
      if (target === presentation) {
        const pixels = window.devicePixelRatio;
        target.style.setProperty('--chapter-icon-gap', Math.round(7.5 * scale * pixels) / pixels + 'px');
      }
    }
    scheduleScrollNavigation();
  });
  observer.observe(presentation);
  observer.observe(detailPage);
  window.addEventListener('scroll', scheduleScrollNavigation, { passive: true });
  window.addEventListener('resize', scheduleScrollNavigation);

  function setContentsOpen(open, trigger = contentsToggle) {
    if (open) contentsTrigger = trigger;
    contents.hidden = !open;
    if (open && compactHeader.matches) {
      for (const button of subsectionButtons) button.setAttribute('aria-expanded', 'false');
      contents.scrollTop = 0;
    }
    contentsToggle.setAttribute('aria-expanded', String(open));
    chapterDock.setAttribute('aria-expanded', String(open));
    header.toggleAttribute('data-contents-left', open && trigger !== contentsToggle);
    if (open && currentEntry && !desktopContentsHead.contains(currentEntry.link)) {
      const activeLink = compactHeader.matches ? currentEntry.branch ?? currentEntry.link : currentEntry.link;
      const active = activeLink.getBoundingClientRect();
      const menu = contents.getBoundingClientRect();
      const visibleTop = menu.top + desktopContentsHead.offsetHeight;
      if (active.top < visibleTop) contents.scrollTop -= visibleTop - active.top + 6;
      else if (active.bottom > menu.bottom) contents.scrollTop += active.bottom - menu.bottom + 6;
    }
  }

  function toggleContents(trigger) {
    const open = contents.hidden || contentsTrigger !== trigger;
    setContentsOpen(open, trigger);
    if (open && trigger !== contentsToggle) {
      const link = currentEntry?.link ?? contents.querySelector('.contents-sections a');
      link.focus({ preventScroll: true });
    }
  }

  function dismissContents() {
    setContentsOpen(false);
    const trigger = contentsTrigger.getClientRects().length && getComputedStyle(contentsTrigger).visibility === 'visible'
      ? contentsTrigger
      : contentsToggle;
    trigger.focus({ preventScroll: true });
  }

  contentsToggle.addEventListener('click', () => toggleContents(contentsToggle));
  chapterDock.addEventListener('click', () => toggleContents(chapterDock));
  byId('close-contents').addEventListener('click', dismissContents);
  for (const button of subsectionButtons) {
    button.addEventListener('click', () => {
      const expand = button.getAttribute('aria-expanded') === 'false';
      for (const toggle of subsectionButtons) toggle.setAttribute('aria-expanded', String(toggle === button && expand));
    });
  }
  contents.addEventListener('click', event => {
    if (!event.target.closest('a')) return;
    setContentsOpen(false);
    contentsToggle.focus({ preventScroll: true });
  });
  document.addEventListener('pointerdown', event => {
    if (!contents.hidden && !event.target.closest('#contents-disclosure, #chapter-dock, [data-open-contents]')) {
      setContentsOpen(false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !contents.hidden) dismissContents();
  });

  // Chromium opens a PDF link inline from file:// even when it has a download attribute.
  let localPdf;
  function loadLocalPdf() {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'assets/catalog-pdf.js';
      script.onerror = () => {
        script.remove();
        reject(new Error('Local PDF payload is unavailable'));
      };
      script.onload = () => {
        script.remove();
        try {
          const encoded = window.LADOGA_PDF_BASE64;
          delete window.LADOGA_PDF_BASE64;
          const binary = atob(encoded);
          const bytes = new Uint8Array(binary.length);
          for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
          resolve(new Blob([bytes], { type: 'application/pdf' }));
        } catch (error) {
          reject(error);
        }
      };
      document.head.append(script);
    });
  }

  download.addEventListener('click', async event => {
    if (location.protocol !== 'file:') return;
    event.preventDefault();
    if (download.getAttribute('aria-busy') === 'true') return;
    download.setAttribute('aria-busy', 'true');
    try {
      localPdf ??= loadLocalPdf();
      const url = URL.createObjectURL(await localPdf);
      const link = document.createElement('a');
      link.href = url;
      link.download = download.download;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      localPdf = undefined;
      location.assign(download.href);
    } finally {
      download.removeAttribute('aria-busy');
    }
  });

  function renderProduct(sku, product) {
    currentProduct = sku;
    byId('product-section').textContent = product.section;
    byId('product-code').textContent = sku;
    byId('product-origin').textContent = product.region;
    const name = byId('product-name');
    name.textContent = product.name;
    const photo = byId('product-image');
    photo.alt = product.name;
    photo.src = product.detailImage || product.figmaImage;

    byId('product-specs').replaceChildren(...product.specs.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    const details = byId('product-details');
    details.replaceChildren(...Object.entries(product.details).map(([label, paragraphs]) => {
      const section = document.createElement('section');
      const title = document.createElement('h2');
      title.textContent = label;
      section.append(title);
      for (const text of paragraphs) {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        section.append(paragraph);
      }
      return section;
    }));

    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    details.scrollTop = 0;
    const specs = byId('product-specs');
    const descriptionTop = Math.max(401, specs.offsetParent.offsetTop + specs.offsetTop + specs.offsetHeight + 40);
    details.style.setProperty('--description-top', descriptionTop + 'px');
    details.style.setProperty('--description-height', (771 - descriptionTop) + 'px');
  }

  function syncRoute() {
    let sku = '';
    if (location.hash.startsWith(productPrefix)) {
      try {
        sku = decodeURIComponent(location.hash.slice(productPrefix.length));
      } catch {
        // Malformed fragments leave the catalogue visible.
      }
    }
    if (Object.hasOwn(products, sku)) {
      if (sku === currentProduct && dialog.open) return;
      if (!history.state?.catalogProduct) byId('card-' + sku).scrollIntoView({ block: 'center' });
      renderProduct(sku, products[sku]);
    } else if (dialog.open) {
      const card = byId('card-' + currentProduct);
      dialog.close();
      currentProduct = null;
      card?.focus({ preventScroll: true });
    }
    if (location.hash === '#slide-03') setContentsOpen(true);
  }

  function closeProduct() {
    if (history.state?.catalogProduct) {
      history.back();
    } else {
      const page = String(products[currentProduct].slide).padStart(2, '0');
      history.replaceState(null, '', '#slide-' + page);
      syncRoute();
    }
  }

  presentation.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const chapterControl = event.target.closest('[data-open-contents]');
    if (chapterControl) {
      event.preventDefault();
      toggleContents(chapterControl);
      return;
    }
    const card = event.target.closest('[data-product-link]');
    if (!card) return;
    event.preventDefault();
    history.pushState({ catalogProduct: true }, '', card.hash);
    syncRoute();
  });

  close.addEventListener('click', closeProduct);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeProduct();
  });
  window.addEventListener('hashchange', syncRoute);

  const allowMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  presentation.addEventListener('pointermove', event => {
    const photo = event.target.closest('[data-photo]');
    if (!allowMotion.matches || !photo || event.pointerType === 'touch') return;
    const bounds = photo.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    photo.style.setProperty('--move-x', (x * 22).toFixed(1) + 'px');
    photo.style.setProperty('--move-y', (-12 + y * 14).toFixed(1) + 'px');
    photo.style.setProperty('--tilt', (x * 14).toFixed(1) + 'deg');
  });

  syncRoute();
  scheduleScrollNavigation();
})();

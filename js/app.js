const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const galleryDialog = document.querySelector('.gallery-dialog');

if (galleryDialog) {
  const track = galleryDialog.querySelector('.gallery-track');
  const closeButton = galleryDialog.querySelector('.gallery-close');
  const thumbnails = document.querySelectorAll('.gallery-item img');
  const viewfinder = galleryDialog.querySelector('.viewfinder');
  const focusTarget = galleryDialog.querySelector('.focus-target');
  const light = galleryDialog.querySelector('#light');
  const focusSize = galleryDialog.querySelector('#focus-size');
  const lightValue = galleryDialog.querySelector('#light-value');
  const focusValue = galleryDialog.querySelector('#focus-value');
  const counter = galleryDialog.querySelector('.gallery-count');
  let focusX = 50;
  let focusY = 50;
  let currentIndex = 0;
  let pendingPhoto;
  let slide;

  function createPhoto(index) {
    const photo = thumbnails[index].cloneNode();
    photo.loading = 'eager';
    return photo;
  }

  function createFrame(photo) {
    const frame = document.createElement('div');
    frame.className = 'gallery-frame';
    // Маска оставляет исходный снимок резким вокруг выбранной точки.
    const blur = photo.cloneNode();
    blur.className = 'focus-blur';
    blur.alt = '';
    frame.append(photo, blur);
    counter.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(thumbnails.length).padStart(2, '0')}`;
    return frame;
  }

  function updateCamera() {
    const ev = light.valueAsNumber;
    const radius = focusSize.valueAsNumber;
    viewfinder.style.setProperty('--light', 2 ** ev);
    viewfinder.style.setProperty('--focus-x', `${focusX}%`);
    viewfinder.style.setProperty('--focus-y', `${focusY}%`);
    viewfinder.style.setProperty('--radius', `${radius}%`);
    viewfinder.classList.toggle('focused', radius < 100);
    lightValue.textContent = `${ev > 0 ? '+' : ''}${ev.toFixed(1).replace('.', ',')} EV`;
    focusValue.textContent = radius === 100 ? 'Весь кадр' : `${radius}%`;
    light.setAttribute('aria-valuetext', lightValue.textContent);
    focusSize.setAttribute('aria-valuetext', focusValue.textContent);
  }

  function resetCamera() {
    light.value = light.defaultValue;
    focusSize.value = focusSize.defaultValue;
    focusX = focusY = 50;
    updateCamera();
  }

  function setFocusPoint(x, y) {
    focusX = Math.max(0, Math.min(100, x));
    focusY = Math.max(0, Math.min(100, y));
    if (focusSize.valueAsNumber === 100) focusSize.value = 25;
    updateCamera();
  }

  light.addEventListener('input', updateCamera);
  focusSize.addEventListener('input', updateCamera);
  galleryDialog.querySelector('.camera-reset').addEventListener('click', resetCamera);
  function focusAtPointer(event) {
    const rect = focusTarget.getBoundingClientRect();
    setFocusPoint((event.clientX - rect.left) / rect.width * 100, (event.clientY - rect.top) / rect.height * 100);
  }

  focusTarget.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    focusTarget.setPointerCapture(event.pointerId);
    focusAtPointer(event);
  });
  focusTarget.addEventListener('pointermove', (event) => {
    if (event.isPrimary && focusTarget.hasPointerCapture(event.pointerId)) focusAtPointer(event);
  });
  focusTarget.addEventListener('click', (event) => {
    if (event.detail === 0) setFocusPoint(50, 50);
    else focusAtPointer(event);
  });
  focusTarget.addEventListener('keydown', (event) => {
    const moves = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
    if (!moves[event.key] || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const [dx, dy] = moves[event.key];
    setFocusPoint(focusX + dx, focusY + dy);
  });

  async function changePhoto(direction) {
    currentIndex = (currentIndex + direction + thumbnails.length) % thumbnails.length;
    const photo = createPhoto(currentIndex);
    pendingPhoto = photo;

    // При быстрых нажатиях дожидаемся конца движения и показываем последний выбранный кадр.
    try {
      await photo.decode();
    } catch {
      // Если фотография недоступна, браузер покажет её описание.
    }
    if (slide) await slide.finished;
    if (pendingPhoto !== photo || !galleryDialog.open) return;

    const previous = track.firstElementChild;
    if (previous.querySelector('img').src === photo.src) return;
    const frame = createFrame(photo);
    if (reducedMotion.matches) {
      track.replaceChildren(frame);
      return;
    }

    previous.setAttribute('aria-hidden', 'true');
    const forward = direction > 0;
    if (forward) track.append(frame);
    else track.prepend(frame);

    slide = track.animate({
      transform: forward ? ['translateX(0)', 'translateX(-100%)'] : ['translateX(-100%)', 'translateX(0)']
    }, { duration: 360, easing: 'cubic-bezier(.22, .61, .36, 1)' });
    await slide.finished;
    previous.remove();
    slide = null;
  }

  thumbnails.forEach((thumbnail, index) => {
    const item = thumbnail.closest('.gallery-item');
    item.addEventListener('click', () => {
      pendingPhoto = null;
      slide?.finish();
      currentIndex = index;
      resetCamera();
      track.replaceChildren(createFrame(createPhoto(index)));
      galleryDialog.showModal();
    });
  });

  galleryDialog.querySelector('.gallery-prev').addEventListener('click', () => changePhoto(-1));
  galleryDialog.querySelector('.gallery-next').addEventListener('click', () => changePhoto(1));
  galleryDialog.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.target.matches('input')) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    changePhoto(event.key === 'ArrowLeft' ? -1 : 1);
  });

  closeButton.addEventListener('click', () => galleryDialog.close());
  galleryDialog.addEventListener('click', (event) => {
    if (event.target === galleryDialog) galleryDialog.close();
  });
}

const reviewList = document.querySelector('#review-list');

if (reviewList && reviewList.children.length > 1) {
  const reviews = [...reviewList.children];
  const controls = document.querySelector('.review-controls');
  const count = controls.querySelector('.review-count');
  let reviewIndex = 0;
  let requestedIndex = 0;
  let direction = 1;
  let sliding = false;

  function showReview(index) {
    reviewIndex = (index + reviews.length) % reviews.length;
    reviews.forEach((review, i) => review.setAttribute('aria-hidden', i !== reviewIndex));
    count.textContent = `${String(reviewIndex + 1).padStart(2, '0')} / ${String(reviews.length).padStart(2, '0')}`;
  }

  async function changeReview(step) {
    requestedIndex = (requestedIndex + step + reviews.length) % reviews.length;
    direction = step;
    if (sliding) return;

    // При быстрых кликах пропускаем промежуточные отзывы после текущего перехода.
    sliding = true;
    while (reviewIndex !== requestedIndex) {
      const previous = reviews[reviewIndex];
      showReview(requestedIndex);
      if (reducedMotion.matches) break;

      const timing = { duration: 460, easing: 'cubic-bezier(.4, 0, .2, 1)' };
      previous.animate([
        { transform: 'translateX(0)', visibility: 'visible' },
        { transform: `translateX(${-direction * 100}%)`, visibility: 'visible' }
      ], timing);
      const incoming = reviews[reviewIndex].animate([
        { transform: `translateX(${direction * 100}%)` },
        { transform: 'translateX(0)' }
      ], timing);
      await incoming.finished;
    }
    sliding = false;
  }

  controls.querySelector('.review-prev').addEventListener('click', () => changeReview(-1));
  controls.querySelector('.review-next').addEventListener('click', () => changeReview(1));
  showReview(0);
  controls.hidden = false;
}

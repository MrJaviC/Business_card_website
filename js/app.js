const galleryDialog = document.querySelector('.gallery-dialog');

if (galleryDialog) {
  const enlargedImage = galleryDialog.querySelector('img');
  const closeButton = galleryDialog.querySelector('.gallery-close');

  document.querySelectorAll('.gallery-item').forEach((item) => {
    item.addEventListener('click', () => {
      const thumbnail = item.querySelector('img');
      enlargedImage.src = thumbnail.src;
      enlargedImage.alt = thumbnail.alt;
      galleryDialog.showModal();
    });
  });

  closeButton.addEventListener('click', () => galleryDialog.close());
  galleryDialog.addEventListener('click', (event) => {
    if (event.target === galleryDialog) galleryDialog.close();
  });
}

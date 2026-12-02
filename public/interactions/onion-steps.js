const figure = document.querySelector('.onion-build');

if (figure) {
  const steps = [...figure.querySelectorAll('input[name="onion-ring"]')];
  const controls = figure.querySelector('.onion-step-controls');
  const status = controls.querySelector('.onion-step-status');
  const buttons = [...controls.querySelectorAll('[data-onion-step]')];
  const currentIndex = () => steps.findIndex(step => step.checked);

  function updateControls() {
    const index = currentIndex();
    status.textContent = `Step ${index + 1} of ${steps.length}`;
    for (const button of buttons) {
      const target = index + Number(button.dataset.onionStep);
      button.setAttribute('aria-disabled', String(!steps[target]));
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const target = steps[currentIndex() + Number(button.dataset.onionStep)];
      if (!target) return;
      target.checked = true;
      updateControls();
    });
  }

  figure.addEventListener('change', updateControls);
  updateControls();
  controls.hidden = false;
}

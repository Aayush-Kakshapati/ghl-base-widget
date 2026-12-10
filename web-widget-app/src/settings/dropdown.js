import { h } from "./dom.js";

let closeActiveDropdown = null;

const chevron = `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
  <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd"/>
</svg>`;

const checkmark = `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
  <path fill-rule="evenodd" d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.42 0l-3.25-3.25a1 1 0 111.42-1.42l2.54 2.54 6.54-6.54a1 1 0 011.42 0z" clip-rule="evenodd"/>
</svg>`;

export function createDropdown({
  id,
  label,
  className = "",
  options = [],
  value = "",
  disabled = false,
  onChange,
}) {
  const root = h("div", `custom-select ${className}`.trim());
  const trigger = h("button", "custom-select-trigger");
  trigger.type = "button";
  trigger.id = id;
  trigger.setAttribute("aria-label", label);
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");

  const selectedLabel = h("span", "custom-select-value");
  const arrow = h("span", "custom-select-arrow");
  arrow.innerHTML = chevron;
  trigger.append(selectedLabel, arrow);

  const menu = h("div", "custom-select-menu");
  menu.id = `${id}-options`;
  menu.setAttribute("role", "listbox");
  menu.setAttribute("aria-label", label);
  trigger.setAttribute("aria-controls", menu.id);

  let currentOptions = [];
  let selectedValue = value;
  let activeIndex = -1;

  function closeDropdown(restoreFocus = false) {
    menu.hidden = true;
    menu.remove();
    root.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
    if (closeActiveDropdown === closeDropdown) {
      closeActiveDropdown = null;
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
      document.removeEventListener("scroll", positionMenu, true);
      window.removeEventListener("resize", positionMenu);
    }
    if (restoreFocus) trigger.focus();
  }

  function handleOutsidePointerDown(event) {
    if (!root.contains(event.target) && !menu.contains(event.target)) {
      closeDropdown();
    }
  }

  function positionMenu() {
    if (menu.hidden || !menu.isConnected) return;

    const triggerRect = trigger.getBoundingClientRect();
    const gap = 5;
    const viewportPadding = 8;
    const spaceBelow =
      window.innerHeight - triggerRect.bottom - gap - viewportPadding;
    const spaceAbove = triggerRect.top - gap - viewportPadding;
    const openAbove =
      spaceBelow < Math.min(menu.scrollHeight, 220) &&
      spaceAbove > spaceBelow;
    const availableHeight = Math.max(0, openAbove ? spaceAbove : spaceBelow);

    menu.style.maxHeight = `${Math.min(220, availableHeight)}px`;
    menu.style.width = `${triggerRect.width}px`;
    menu.style.left = `${Math.max(
      viewportPadding,
      Math.min(
        triggerRect.left,
        window.innerWidth - triggerRect.width - viewportPadding,
      ),
    )}px`;

    if (openAbove) {
      menu.style.top = `${Math.max(
        viewportPadding,
        triggerRect.top - gap - menu.offsetHeight,
      )}px`;
    } else {
      menu.style.top = `${Math.min(
        window.innerHeight - viewportPadding,
        triggerRect.bottom + gap,
      )}px`;
    }
  }

  function focusOption(index) {
    if (!currentOptions.length) return;
    activeIndex = (index + currentOptions.length) % currentOptions.length;
    menu.children[activeIndex]?.focus();
  }

  function handleMenuKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusOption(activeIndex + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusOption(event.key === "Home" ? 0 : currentOptions.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeDropdown(true);
    } else if (event.key === "Tab") {
      closeDropdown();
    }
  }

  function openDropdown() {
    closeActiveDropdown?.();
    closeActiveDropdown = closeDropdown;
    root.classList.add("is-open");
    menu.hidden = false;
    document.body.append(menu);
    trigger.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    document.addEventListener("scroll", positionMenu, true);
    window.addEventListener("resize", positionMenu);
    positionMenu();
    const selectedIndex = currentOptions.findIndex(
      ({ option }) => String(option.value) === String(selectedValue),
    );
    focusOption(selectedIndex >= 0 ? selectedIndex : 0);
  }

  function setValue(nextValue, notify = false) {
    selectedValue = nextValue;
    const selectedEntry = currentOptions.find(
      ({ option }) => String(option.value) === String(selectedValue),
    );
    selectedLabel.textContent = selectedEntry?.option.label ?? "";
    currentOptions.forEach(({ option, item }, index) => {
      const isSelected = String(option.value) === String(selectedValue);
      item.setAttribute("aria-selected", String(isSelected));
      item.classList.toggle("is-selected", isSelected);
      item.querySelector(".custom-select-check").hidden = !isSelected;
      if (isSelected) activeIndex = index;
    });

    if (notify && selectedEntry) {
      onChange?.(selectedEntry.option.value, selectedEntry.option);
    }
  }

  function setOptions(nextOptions) {
    closeDropdown();
    menu.replaceChildren();
    currentOptions = nextOptions.map((option) => {
      const item = h("button", "custom-select-option");
      item.type = "button";
      item.setAttribute("role", "option");

      const text = h("span", "custom-select-option-label", option.label);
      const check = h("span", "custom-select-check");
      check.innerHTML = checkmark;
      check.hidden = true;
      item.append(text, check);
      item.addEventListener("click", () => {
        setValue(option.value, true);
        closeDropdown();
        trigger.focus();
      });
      item.addEventListener("keydown", handleMenuKeyDown);
      menu.append(item);
      return { option, item };
    });

    setValue(selectedValue);
    if (
      !currentOptions.some(
        ({ option }) => String(option.value) === String(selectedValue),
      )
    ) {
      setValue(currentOptions[0]?.option.value ?? "");
    }
  }

  trigger.addEventListener("click", () => {
    if (trigger.disabled) return;
    if (menu.hidden) openDropdown();
    else closeDropdown();
  });
  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (menu.hidden) openDropdown();
      else focusOption(activeIndex + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Escape" && !menu.hidden) {
      closeDropdown();
    }
  });

  menu.hidden = true;
  root.append(trigger, menu);
  trigger.disabled = disabled;
  root.classList.toggle("is-disabled", disabled);
  setOptions(options);

  return {
    el: root,
    trigger,
    get value() {
      return selectedValue;
    },
    setValue,
    setOptions,
    setDisabled(nextDisabled) {
      trigger.disabled = Boolean(nextDisabled);
      root.classList.toggle("is-disabled", Boolean(nextDisabled));
      if (nextDisabled) closeDropdown();
    },
  };
}

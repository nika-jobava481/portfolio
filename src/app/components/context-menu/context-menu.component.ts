import { ChangeDetectorRef, Component, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { PROFILE } from '../../profile';
import { IconComponent, IconName } from '../../shared/icon.component';
import { scrollToSection } from '../../shared/smooth-scroll';

interface MenuItem {
  label: string;
  icon?: IconName;
  active?: boolean;
  disabled?: boolean;
  run: () => unknown;
}
interface Menu {
  title: string;
  browserRow: boolean; // back / forward / reload
  groups: MenuItem[][];
}

const SECTIONS = [
  { id: 'hero', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'play', label: 'Play' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' },
];

/**
 * Site-wide replacement for the browser context menu; contents depend on what was right-clicked.
 * Shift + right-click still opens the native menu.
 */
@Component({
  selector: 'app-context-menu',
  imports: [IconComponent],
  templateUrl: './context-menu.component.html',
  styleUrl: './context-menu.component.scss',
})
export class ContextMenuComponent {
  @ViewChild('menu') menuEl?: ElementRef<HTMLElement>;
  menu: Menu | null = null;
  x = 0;
  y = 0;
  toast = '';
  private toastTimer?: ReturnType<typeof setTimeout>;
  private cdr = inject(ChangeDetectorRef);

  @HostListener('document:contextmenu', ['$event'])
  onContextMenu(e: MouseEvent) {
    if (e.shiftKey) return;
    e.preventDefault();
    if (this.menuEl?.nativeElement.contains(e.target as Node)) return; // right-click inside the menu itself
    this.menu = this.build(e.target as HTMLElement);
    this.x = e.clientX;
    this.y = e.clientY;

    // render now, measure, and clamp inside the viewport before the browser paints
    this.cdr.detectChanges();
    const el = this.menuEl?.nativeElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    this.x = Math.max(8, Math.min(this.x, innerWidth - r.width - 8));
    this.y = Math.max(8, Math.min(this.y, innerHeight - r.height - 8));
    this.cdr.detectChanges();
    el.querySelector<HTMLElement>('[role=menuitem]:not([disabled])')?.focus({ preventScroll: true });
  }

  @HostListener('document:pointerdown', ['$event'])
  onPointerDown(e: PointerEvent) {
    if (this.menu && !this.menuEl?.nativeElement.contains(e.target as Node)) this.close();
  }

  @HostListener('document:keydown.escape')
  @HostListener('window:resize')
  @HostListener('window:blur')
  @HostListener('window:scroll')
  close() { this.menu = null; }

  onKey(e: KeyboardEvent) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const items = [...this.menuEl!.nativeElement.querySelectorAll<HTMLElement>('[role=menuitem]:not([disabled])')];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
      : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next].focus();
  }

  select(item: MenuItem) {
    this.close();
    item.run();
  }

  browser(action: 'back' | 'forward' | 'reload') {
    this.close();
    if (action === 'back') history.back();
    else if (action === 'forward') history.forward();
    else location.reload();
  }

  // ---------- menu contents per target ----------

  private build(target: HTMLElement): Menu {
    const field = target.closest<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
    if (field) return this.fieldMenu(field);

    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (link) return this.linkMenu(link);

    const button = target.closest<HTMLButtonElement>('button');
    if (button) return this.buttonMenu(button);

    const chip = target.closest<HTMLElement>('.chip');
    if (chip) return this.copyMenu('Tag', chip.innerText.trim());

    const card = target.closest<HTMLElement>('.card, .stop, .fact');
    if (card) {
      const heading = card.querySelector('h3, h4, .fact-label')?.textContent?.trim();
      return this.copyMenu(heading ? `Card · ${heading}` : 'Card', this.cardText(card));
    }

    return { title: 'Navigate', browserRow: true, groups: [this.sectionItems()] };
  }

  private fieldMenu(field: HTMLInputElement | HTMLTextAreaElement): Menu {
    const label = field.labels?.[0]?.textContent?.trim() ?? 'Field';
    const hasSel = (field.selectionStart ?? 0) !== (field.selectionEnd ?? 0);
    const selected = () => field.value.slice(field.selectionStart ?? 0, field.selectionEnd ?? 0);
    const form = field.closest('form');
    return {
      title: `Field · ${label}`,
      browserRow: false,
      groups: [
        [
          { label: 'Cut', icon: 'scissors', disabled: !hasSel, run: async () => { await this.copy(selected(), 'Cut'); this.insert(field, ''); } },
          { label: 'Copy', icon: 'copy', disabled: !hasSel, run: () => this.copy(selected(), 'Copied') },
          { label: 'Paste', icon: 'clipboard', run: () => this.paste(field) },
          { label: 'Select all', icon: 'select-all', disabled: !field.value, run: () => { field.focus(); field.select(); } },
        ],
        [
          { label: 'Clear field', icon: 'x', disabled: !field.value, run: () => { field.focus(); field.select(); this.insert(field, ''); } },
          ...(form ? [{ label: 'Send message', icon: 'send' as IconName, run: () => form.requestSubmit() }] : []),
        ],
      ],
    };
  }

  private linkMenu(a: HTMLAnchorElement): Menu {
    const raw = a.getAttribute('href') ?? '';
    if (raw.startsWith('#')) {
      const id = raw.slice(1);
      const name = SECTIONS.find(s => s.id === id)?.label ?? id;
      return {
        title: `Section · ${name}`,
        browserRow: false,
        groups: [[
          { label: `Go to ${name}`, icon: 'arrow-down', run: () => this.goTo(id) },
          { label: 'Copy link to section', icon: 'link', run: () => this.copy(this.pageUrl() + raw, 'Section link copied') },
        ], this.sectionItems()],
      };
    }
    if (a.protocol === 'mailto:') {
      const email = a.href.replace(/^mailto:/, '');
      return {
        title: 'Email', browserRow: false,
        groups: [[
          { label: 'Write an email', icon: 'mail', run: () => (location.href = a.href) },
          { label: 'Copy email address', icon: 'copy', run: () => this.copy(email, 'Email copied') },
        ]],
      };
    }
    if (a.protocol === 'tel:') {
      return {
        title: 'Phone', browserRow: false,
        groups: [[
          { label: 'Call', icon: 'phone', run: () => (location.href = a.href) },
          { label: 'Copy number', icon: 'copy', run: () => this.copy(PROFILE.phone, 'Number copied') },
        ]],
      };
    }
    if (a.hasAttribute('download')) {
      return {
        title: 'Download', browserRow: false,
        groups: [[
          { label: 'Download CV', icon: 'download', run: () => a.click() },
          { label: 'Open in new tab', icon: 'arrow-up-right', run: () => window.open(a.href, '_blank', 'noopener') },
          { label: 'Copy link address', icon: 'link', run: () => this.copy(a.href, 'Link copied') },
        ]],
      };
    }
    const host = a.hostname.replace(/^www\./, '');
    return {
      title: `Link · ${host}`, browserRow: false,
      groups: [[
        { label: 'Open link', icon: 'pointer', run: () => a.click() },
        { label: 'Open in new tab', icon: 'arrow-up-right', run: () => window.open(a.href, '_blank', 'noopener') },
        { label: 'Copy link address', icon: 'link', run: () => this.copy(a.href, 'Link copied') },
      ]],
    };
  }

  private buttonMenu(button: HTMLButtonElement): Menu {
    const label = (button.getAttribute('aria-label') || button.innerText).trim() || 'Button';
    return {
      title: `Button · ${label}`,
      browserRow: false,
      groups: [
        [{ label, icon: 'pointer', disabled: button.disabled, run: () => button.click() }],
        this.sectionItems(),
      ],
    };
  }

  private copyMenu(title: string, text: string): Menu {
    return {
      title,
      browserRow: false,
      groups: [
        [{ label: text.length < 40 ? `Copy “${text}”` : 'Copy text', icon: 'copy', run: () => this.copy(text, 'Copied') }],
        this.sectionItems(),
      ],
    };
  }

  private sectionItems(): MenuItem[] {
    const current = this.currentSection();
    return SECTIONS.map(s => ({
      label: s.label,
      active: s.id === current,
      run: () => this.goTo(s.id),
    }));
  }

  // ---------- helpers ----------

  private currentSection(): string {
    const mid = innerHeight / 2;
    return SECTIONS.find(s => {
      const r = document.getElementById(s.id)?.getBoundingClientRect();
      return r && r.top <= mid && r.bottom > mid;
    })?.id ?? '';
  }

  private goTo(id: string) { scrollToSection(id); }

  private pageUrl() { return location.origin + location.pathname; }

  private cardText(card: HTMLElement): string {
    // innerText keeps line breaks; collapse the blank lines layout adds
    return card.innerText.replace(/\n{2,}/g, '\n').trim();
  }

  /** Replace the field's selection and notify Angular forms. */
  private insert(field: HTMLInputElement | HTMLTextAreaElement, text: string) {
    field.focus();
    field.setRangeText(text, field.selectionStart ?? field.value.length, field.selectionEnd ?? field.value.length, 'end');
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }

  private async paste(field: HTMLInputElement | HTMLTextAreaElement) {
    try {
      this.insert(field, await navigator.clipboard.readText());
    } catch {
      field.focus();
      this.showToast('Press Ctrl+V to paste'); // clipboard read blocked or unsupported (e.g. Firefox)
    }
  }

  private async copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      this.showToast(message);
    } catch {
      this.showToast('Couldn\'t access the clipboard');
    }
  }

  private showToast(message: string) {
    this.toast = message;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toast = ''), 1800);
  }
}

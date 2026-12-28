import type { CommonDbUser } from '@gen-epix/api-commondb';
import { EventBusAbstract } from '@gen-epix/ui-core/classes/abstracts/EventBusAbstract';
import { WindowService } from '@gen-epix/ui-core/classes/services/WindowService';
import {
  inject,
  singleton,
} from 'tsyringe';

import { CONFIG_TOKEN } from '../../../constants/config.constants';
import type { ConfigBase } from '../../../models/config.models';

type EpiEvent = {
  changePage: Page;
  changeUser: CommonDbUser | undefined;
  click: {
    context?: string;
    label: string;
    page?: Page;
    type: 'button' | 'link' | 'table-row-index' | 'table-row';
  };
  error: Error;
};

type Page = {
  location: Location;
  pageName: string | undefined;
};

@singleton()
export class PageEventBusService extends EventBusAbstract<EpiEvent> {
  private lastPageEventPayload: null | string | undefined = null;
  private readonly windowService: WindowService;

  public constructor(
    @inject(CONFIG_TOKEN) config: ConfigBase,
    @inject(WindowService) windowService: WindowService,
  ) {
    super();
    this.windowService = windowService;
    this.setupClickEventListener(config.enablePageEvents);
  }


  public emit<TEventName extends keyof EpiEvent>(eventName: TEventName, payload?: EpiEvent[TEventName]): void {
    if (eventName === 'changePage') {
      if (this.lastPageEventPayload === (payload as EpiEvent['changePage']).pageName) {
        return;
      }
      this.lastPageEventPayload = (payload as EpiEvent['changePage']).pageName;
    }

    if (eventName === 'click' && !(payload as EpiEvent['click']).page) {
      (payload as EpiEvent['click']).page = this.getPage();
    }

    super.emit(eventName, payload);
  }

  public getPage(): Page {
    return {
      location: this.windowService.window.location,
      pageName: document.querySelector<HTMLElement>('[data-page-container]')?.dataset.testid,
    };
  }

  private getClickLabel(element: HTMLElement): string | undefined {
    const ariaLabel = element.getAttribute('aria-label') ?? element.getAttribute('title');
    if (ariaLabel) {
      return ariaLabel;
    }

    const childTextNode = this.traverseDom(element, child => child.nodeType === Node.TEXT_NODE);
    if (childTextNode?.nodeValue) {
      return childTextNode.nodeValue;
    }

    const nodeWithText = this.traverseDom(element, child => !!child.innerText);
    return nodeWithText?.innerText.split('\n')[0];
  }

  private setupClickEventListener(enablePageEvents: boolean): void {
    if (!enablePageEvents) {
      return;
    }
    this.windowService.window.addEventListener('click', (event: Event): void => {
      if (!(event.target instanceof Element)) {
        return;
      }

      const closestButton = event.target.closest('button');
      const closestLink = event.target.closest('a');
      const clickableElement = closestButton ?? closestLink;
      if (!clickableElement) {
        return;
      }

      const label = this.getClickLabel(clickableElement);
      if (label === undefined) {
        return;
      }

      this.emit('click', {
        context: clickableElement.closest<HTMLElement>('[data-testid]')?.dataset.testid ?? '',
        label,
        type: closestButton ? 'button' : 'link',
      });
    });
  }

  private traverseDom(element: HTMLElement, predicate: (element: HTMLElement) => boolean): HTMLElement | null {
    if (predicate(element)) {
      return element;
    }
    for (const child of Array.from(element.childNodes)) {
      const found = this.traverseDom(child as HTMLElement, predicate);
      if (found) {
        return found;
      }
    }
    return null;
  }
}

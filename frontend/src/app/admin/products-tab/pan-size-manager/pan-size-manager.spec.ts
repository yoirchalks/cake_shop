import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../../shared/api';
import { PanSize } from '../../../shared/pan-sizes';
import { PanSizeManager } from './pan-size-manager';

const URL = `${API_BASE_URL}/admin/pan-sizes`;

const round: PanSize = {
  id: 'round-24',
  name: { en: 'Round 24 cm', he: 'עגולה 24 ס״מ' },
  shape: 'round',
  widthCm: 24,
  lengthCm: 24,
  heightCm: 6,
  label: 'Ø24×6 cm',
};

describe('PanSizeManager', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanSizeManager],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function render() {
    const fixture = TestBed.createComponent(PanSizeManager);
    fixture.componentRef.setInput('pans', [round]);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const type = (selector: string, value: string) => {
      const input = element.querySelector(selector) as HTMLInputElement | HTMLSelectElement;
      input.value = value;
      input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
      fixture.detectChanges();
    };
    return { fixture, element, type };
  }

  function fillRectangle(type: (selector: string, value: string) => void) {
    type('.pan-form label:nth-of-type(1) input', ' Loaf ');
    type('.pan-form label:nth-of-type(2) input', 'אינגליש');
    type('.pan-form select', 'rect');
    type('.pan-form label:nth-of-type(4) input', '11');
    type('.pan-form label:nth-of-type(5) input', '25');
    type('.pan-form label:nth-of-type(6) input', '7');
  }

  it('lists pans with their size labels', () => {
    const { element } = render();
    expect(element.textContent).toContain('Round 24 cm');
    expect(element.textContent).toContain('Ø24×6 cm');
  });

  it('adds a rectangular pan with trimmed names and emits it', () => {
    const { fixture, element, type } = render();
    const added: PanSize[] = [];
    fixture.componentInstance.added.subscribe((pan) => added.push(pan));
    fillRectangle(type);
    expect(element.querySelector('app-pan-diagram')).not.toBeNull();

    (element.querySelector('.pan-form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const request = http.expectOne({ url: URL, method: 'POST' });
    expect(request.request.body).toEqual({
      nameEn: 'Loaf',
      nameHe: 'אינגליש',
      shape: 'rect',
      widthCm: 11,
      lengthCm: 25,
      heightCm: 7,
    });
    const created = { ...round, id: 'p2', shape: 'rect' as const, label: '25×11×7 cm' };
    request.flush(created);
    expect(added).toEqual([created]);
  });

  it('does not send a pan with missing dimensions', () => {
    const { element, type } = render();
    type('.pan-form label:nth-of-type(1) input', 'Loaf');
    type('.pan-form label:nth-of-type(2) input', 'אינגליש');

    (element.querySelector('.pan-form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    http.expectNone(URL);
    expect(element.querySelector('.pan-form .error')).not.toBeNull();
  });

  it('deletes a pan after confirmation and emits it', () => {
    const { fixture, element } = render();
    const removed: PanSize[] = [];
    fixture.componentInstance.removed.subscribe((pan) => removed.push(pan));
    spyOn(window, 'confirm').and.returnValue(true);

    (element.querySelector('.pan-list button') as HTMLButtonElement).click();
    http.expectOne({ url: `${URL}/round-24`, method: 'DELETE' }).flush(null);
    expect(removed).toEqual([round]);
  });

  it('explains when a product still uses the pan', () => {
    const { fixture, element } = render();
    spyOn(window, 'confirm').and.returnValue(true);

    (element.querySelector('.pan-list button') as HTMLButtonElement).click();
    http
      .expectOne({ url: `${URL}/round-24`, method: 'DELETE' })
      .flush({ code: 'PAN_SIZE_IN_USE' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(element.querySelector('.pan-list .error')?.textContent).toContain(
      'ADMIN.ERRORS.PAN_SIZE_IN_USE',
    );
  });
});

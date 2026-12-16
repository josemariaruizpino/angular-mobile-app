import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
  });

  it('should show a toast message and auto-dismiss after timeout', fakeAsync(() => {
    expect(service.current()).toBeNull();

    service.show('games.mustSelectToast', 'warning', 1000);
    expect(service.current()?.messageKey).toBe('games.mustSelectToast');
    expect(service.current()?.tone).toBe('warning');

    tick(1000);
    expect(service.current()).toBeNull();
  }));

  it('should dismiss immediately when dismiss() is called', () => {
    service.show('games.mustSelectToast', 'warning', 5000);
    expect(service.current()).not.toBeNull();

    service.dismiss();
    expect(service.current()).toBeNull();
  });
});

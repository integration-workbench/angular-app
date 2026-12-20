import {TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {of} from 'rxjs';
import {App} from './app';
import {routes} from './app.routes';
import {ContactService} from './contacts/contact-service';

describe('App', () => {
  it('shows the contact list at the root URL', async () => {
    const emptyPage = {contacts: [], length: 0, pageIndex: 0, pageSize: 5};
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {provide: ContactService, useValue: {getContacts: () => of(emptyPage)}},
      ],
    });
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Contacts');
  });
});

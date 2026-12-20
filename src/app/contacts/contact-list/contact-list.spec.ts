import {HttpErrorResponse} from '@angular/common/http';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of, Subject, throwError} from 'rxjs';
import {ContactListComponent} from './contact-list';
import {ContactService} from '../contact-service';
import {Contact, ContactResponse} from '../contact';

const ada: Contact = {id: 1, firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', version: 3};
const alan: Contact = {id: 2, firstName: 'Alan', lastName: 'Turing', email: 'alan@example.com', version: 0};

describe('ContactListComponent', () => {
  let fixture: ComponentFixture<ContactListComponent>;
  let page: HTMLElement;
  const service = {getContacts: vi.fn(), getContact: vi.fn(), updateContact: vi.fn(), importContacts: vi.fn()};

  beforeEach(async () => {
    vi.resetAllMocks();
    // length is the total across all pages, so 12 gives the paginator a next page
    service.getContacts.mockReturnValue(of({contacts: [ada, alan], length: 12, pageIndex: 0, pageSize: 5}));

    TestBed.configureTestingModule({
      providers: [{provide: ContactService, useValue: service}],
    });
    fixture = TestBed.createComponent(ContactListComponent);
    page = fixture.nativeElement;
    await fixture.whenStable();
  });

  // Finds the first button with this text, so 'Edit' is the first row that isn't being edited
  function button(text: string): HTMLButtonElement {
    const match = [...page.querySelectorAll('button')].find(b => b.textContent?.trim() === text);
    if (!match) throw new Error(`No "${text}" button on the page`);
    return match;
  }

  function input(label: string): HTMLInputElement {
    const match = page.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
    if (!match) throw new Error(`No "${label}" input on the page`);
    return match;
  }

  async function click(text: string): Promise<void> {
    button(text).click();
    await fixture.whenStable();
  }

  async function type(label: string, value: string): Promise<void> {
    input(label).value = value;
    input(label).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function rowText(index: number): string {
    return page.querySelectorAll('tr[mat-row]')[index].textContent ?? '';
  }

  // The snackbar is added to the document body, outside the component
  function toastText(): string {
    return document.querySelector('mat-snack-bar-container')?.textContent ?? '';
  }

  describe('loading', () => {
    it('shows a spinner during the first load, until the contacts arrive', async () => {
      const response = new Subject<ContactResponse>(); // lets the test decide when the server replies
      service.getContacts.mockReturnValueOnce(response);
      // beforeEach has already finished a load, so start again with a new component
      fixture = TestBed.createComponent(ContactListComponent);
      page = fixture.nativeElement;
      await fixture.whenStable();

      expect(page.querySelector('mat-spinner')).not.toBeNull();
      expect(page.textContent).not.toContain('No contacts yet');

      response.next({contacts: [ada], length: 1, pageIndex: 0, pageSize: 5});
      response.complete(); // finalize only runs once the request completes
      await fixture.whenStable();

      expect(page.querySelector('mat-spinner')).toBeNull();
      expect(rowText(0)).toContain('Ada');
    });

    it('shows a message when there are no contacts', async () => {
      service.getContacts.mockReturnValueOnce(of({contacts: [], length: 0, pageIndex: 0, pageSize: 5}));
      fixture = TestBed.createComponent(ContactListComponent);
      page = fixture.nativeElement;
      await fixture.whenStable();

      expect(page.textContent).toContain('No contacts yet');
      expect(page.querySelector('table')).toBeNull();
    });

    it('shows the first page of contacts', () => {
      expect(service.getContacts).toHaveBeenCalledWith(0, 5);
      expect(rowText(0)).toContain('Ada');
      expect(rowText(1)).toContain('Alan');
    });

    it('requests the next page when the user changes page', async () => {
      page.querySelector<HTMLButtonElement>('button[aria-label="Next page"]')!.click();
      await fixture.whenStable();

      expect(service.getContacts).toHaveBeenLastCalledWith(1, 5);
    });

    it('shows an error when a page fails to load, and retries that same page', async () => {
      // Fails once; later calls go back to the successful response from beforeEach
      service.getContacts.mockReturnValueOnce(throwError(() => new HttpErrorResponse({status: 500})));
      page.querySelector<HTMLButtonElement>('button[aria-label="Next page"]')!.click();
      await fixture.whenStable();

      expect(page.querySelector('[role="alert"]')?.textContent).toContain('Could not load contacts');

      await click('Retry');

      expect(service.getContacts).toHaveBeenCalledTimes(3); // first load, failed page, retry
      expect(service.getContacts).toHaveBeenLastCalledWith(1, 5);
      expect(page.querySelector('[role="alert"]')).toBeNull();
      expect(rowText(0)).toContain('Ada');
    })
  });

  describe('editing', () => {
    it('turns only the clicked row into inputs, filled with its values', async () => {
      await click('Edit');

      expect(input('First Name').value).toBe('Ada');
      expect(input('Last Name').value).toBe('Lovelace');
      expect(input('Email').value).toBe('ada@example.com');
      expect(page.querySelectorAll('form input').length).toBe(3);
      expect(rowText(1)).toContain('Alan');
    });

    it('restores the original values on cancel without saving', async () => {
      await click('Edit');
      await type('First Name', 'Grace');
      await click('Cancel');

      expect(page.querySelectorAll('form input').length).toBe(0);
      expect(rowText(0)).toContain('Ada');
      expect(service.updateContact).not.toHaveBeenCalled();

      await click('Edit');
      expect(input('First Name').value).toBe('Ada');
    });
  });

  describe('validation', () => {
    it('shows an error and does not save when the email is invalid', async () => {
      await click('Edit');
      await type('Email', 'not-an-email');
      await click('Save');

      expect(rowText(0)).toContain('Enter a valid email');
      expect(service.updateContact).not.toHaveBeenCalled();
    });

    // Runs the same test once for each value
    it.each([
      ['empty', ''],
      ['only spaces', '   '],
    ])('requires at least one name or email when the names are %s', async (_description, value) => {
      await click('Edit');
      await type('First Name', value);
      await type('Last Name', value);
      await type('Email', '');
      await click('Save');

      expect(page.querySelector('[role="alert"]')?.textContent)
        .toContain('Enter a first name, last name, or email');
      expect(service.updateContact).not.toHaveBeenCalled();
    });
  });

  describe('saving', () => {
    it('saves the edited contact with its current version when the form is submitted', async () => {
      service.updateContact.mockReturnValue(of(ada));
      await click('Edit');
      await type('First Name', 'Grace');
      // Pressing Enter in a browser submits the form, just like clicking Save
      page.querySelector('form')!.dispatchEvent(new Event('submit'));

      expect(service.updateContact).toHaveBeenCalledExactlyOnceWith({...ada, firstName: 'Grace'}, 3);
    });

    it('shows the saved contact and a message, and leaves edit mode', async () => {
      // The server's answer differs from what was typed, to prove the row shows the server's version
      service.updateContact.mockReturnValue(of({...ada, firstName: 'Grace (saved)', version: 4}));
      await click('Edit');
      await type('First Name', 'Grace');
      await click('Save');

      expect(page.querySelectorAll('form input').length).toBe(0);
      expect(rowText(0)).toContain('Grace (saved)');
      expect(rowText(1)).toContain('Alan');
      expect(toastText()).toContain('Contact saved locally');
    });

    it('sends the new version when the same contact is saved again', async () => {
      service.updateContact.mockReturnValueOnce(of({...ada, firstName: 'Grace', version: 4}));
      await click('Edit');
      await type('First Name', 'Grace');
      await click('Save');

      service.updateContact.mockReturnValueOnce(of({...ada, firstName: 'Joan', version: 5}));
      await click('Edit');
      await type('First Name', 'Joan');
      await click('Save');

      expect(service.updateContact).toHaveBeenCalledTimes(2);
      expect(service.updateContact).toHaveBeenLastCalledWith({...ada, firstName: 'Joan', version: 4}, 4);
    });

    it('disables Save while saving and enables it again after a failure', async () => {
      const response = new Subject<Contact>(); // lets the test decide when the server replies
      service.updateContact.mockReturnValue(response);
      await click('Edit');
      await click('Save');

      expect(button('Save').disabled).toBe(true);

      response.error(new HttpErrorResponse({status: 500}));
      await fixture.whenStable();

      expect(button('Save').disabled).toBe(false);
    });

    it.each([
      [409, 'This contact changed since you loaded it'],
      [500, 'Could not save the contact'],
    ])('keeps the edits and explains the problem after a %i error', async (status, message) => {
      service.updateContact.mockReturnValue(throwError(() => new HttpErrorResponse({status})));
      await click('Edit');
      await type('First Name', 'Grace');
      await click('Save');

      expect(toastText()).toContain(message);
      expect(input('First Name').value).toBe('Grace');
    });
  });

  describe('version conflicts', () => {
    const latest: Contact = {...ada, email: 'new@example.com', version: 4};

    beforeEach(async () => {
      service.updateContact.mockReturnValueOnce(throwError(() => new HttpErrorResponse({status: 409})));
      await click('Edit');
      await type('First Name', 'Grace');
      await click('Save');
    });

    it('keeps the edits until the user loads the latest version, then saves', async () => {
      expect(input('First Name').value).toBe('Grace');
      expect(service.getContact).not.toHaveBeenCalled();

      service.getContact.mockReturnValue(of(latest));
      await click('Reload');
      expect(service.getContact).toHaveBeenCalledWith(1);
      expect(page.querySelectorAll('form input').length).toBe(0);
      expect(rowText(0)).toContain('Ada');
      expect(rowText(0)).toContain('new@example.com');

      service.updateContact.mockReturnValueOnce(of({...latest, firstName: 'Grace', version: 5}));
      await click('Edit');
      await type('First Name', 'Grace');
      await click('Save');
      expect(service.updateContact).toHaveBeenLastCalledWith({...latest, firstName: 'Grace'}, 4);
      expect(page.querySelectorAll('form input').length).toBe(0);
    });

    it('keeps the edits when the latest version fails to load', async () => {
      service.getContact.mockReturnValue(throwError(() => new HttpErrorResponse({status: 500})));
      await click('Reload');

      expect(input('First Name').value).toBe('Grace');
      expect(button('Reload').disabled).toBe(false);
      await vi.waitFor(() =>
        expect(document.body.textContent).toContain('Could not load the latest version'));
    });
  });

  describe('importing', () => {
    it('shows an error and enables the import buttons again after a failure', async () => {
      service.importContacts.mockReturnValue(throwError(() => new HttpErrorResponse({status: 502})));
      await click('Import HubSpot');

      expect(toastText()).toContain('Something went wrong with the HubSpot import');
      expect(button('Import HubSpot').disabled).toBe(false);
      expect(button('Import Salesforce').disabled).toBe(false);
    });
  });

  describe('theme', () => {
    it('switches the whole page between light and dark when the theme button is clicked', async () => {
      expect(page.getAttribute('data-theme')).toBe('light');

      await click('Theme: light');
      expect(page.getAttribute('data-theme')).toBe('dark');

      await click('Theme: dark');
      expect(page.getAttribute('data-theme')).toBe('light');
    });
  });
});

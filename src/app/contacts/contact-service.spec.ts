import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import {ContactService} from './contact-service';
import {Contact, ContactResponse} from './contact';

const ada: Contact = {id: 1, firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', version: 3};
const firstPage: ContactResponse = {contacts: [ada], length: 1, pageIndex: 0, pageSize: 5};

describe('ContactService', () => {
  let service: ContactService;
  let http: HttpTestingController; // stands in for the server

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ContactService);
    http = TestBed.inject(HttpTestingController);
  });

  // Fails the test if the service made a request we didn't expect
  afterEach(() => http.verify());

  it('requests the given page of contacts', () => {
    let result: ContactResponse | undefined;
    service.getContacts(2, 10).subscribe(response => result = response);

    const request = http.expectOne({method: 'GET', url: '/contacts?page=2&size=10'});
    request.flush(firstPage);

    expect(result).toEqual(firstPage);
  });

  it('sends the contact and its expected version when updating', () => {
    const saved = {...ada, version: 4};
    let result: Contact | undefined;
    service.updateContact(ada, 3).subscribe(contact => result = contact);

    const request = http.expectOne({method: 'PUT', url: '/contacts/1?expectedVersion=3'});
    expect(request.request.body).toEqual(ada);
    request.flush(saved);

    expect(result).toEqual(saved);
  });

  it('loads the first page after an import finishes', () => {
    let result: ContactResponse | undefined;
    service.importContacts('HUBSPOT').subscribe(response => result = response);

    // The contacts must not be requested until the import finishes
    const importRequest = http.expectOne({method: 'POST', url: '/contacts/imports?source=HUBSPOT'});
    http.expectNone('/contacts?page=0&size=5');
    importRequest.flush({});

    http.expectOne({method: 'GET', url: '/contacts?page=0&size=5'}).flush(firstPage);
    expect(result).toEqual(firstPage);
  });

  it('requests a single contact by id', () => {
    let result: Contact | undefined;
    service.getContact(1).subscribe(contact => result = contact);

    http.expectOne({method: 'GET', url: '/contacts/1'}).flush(ada);

    expect(result).toEqual(ada);
  });
});

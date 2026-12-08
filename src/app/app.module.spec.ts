import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpClientXsrfModule } from '@angular/common/http';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { AppModule } from './app.module';

describe('AppModule XSRF protection', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        HttpClientXsrfModule.withOptions({
          cookieName: 'XSRF-TOKEN',
          headerName: 'X-XSRF-TOKEN',
        }),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    document.cookie = 'XSRF-TOKEN=test-token; path=/';
  });

  afterEach(() => {
    httpMock.verify();
    document.cookie =
      'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('imports HttpClientXsrfModule with the XSRF-TOKEN / X-XSRF-TOKEN names', () => {
    const flatten = (list: any[]): any[] =>
      list.reduce(
        (acc: any[], i: any) => acc.concat(Array.isArray(i) ? flatten(i) : i),
        [],
      );
    const imports: any[] = flatten((AppModule as any).ɵinj.imports);
    const xsrf = imports.find(
      (i: any) => i && i.ngModule === HttpClientXsrfModule,
    );
    expect(xsrf).toBeDefined();
    const values = (xsrf.providers as any[])
      .map((p: any) => p && p.useValue)
      .filter((v: any) => typeof v === 'string');
    expect(values).toContain('XSRF-TOKEN');
    expect(values).toContain('X-XSRF-TOKEN');
  });

  it('adds X-XSRF-TOKEN to a relative-URL POST when the cookie exists', () => {
    http.post('/api/x', {}).subscribe();
    const req = httpMock.expectOne('/api/x');
    expect(req.request.headers.get('X-XSRF-TOKEN')).toBe('test-token');
    req.flush({});
  });

  it('does not add the header to a GET', () => {
    http.get('/api/x').subscribe();
    const req = httpMock.expectOne('/api/x');
    expect(req.request.headers.has('X-XSRF-TOKEN')).toBeFalse();
    req.flush({});
  });

  it('does not add the header to an absolute-URL POST (known limitation)', () => {
    http.post('https://api.example.org/x', {}).subscribe();
    const req = httpMock.expectOne('https://api.example.org/x');
    expect(req.request.headers.has('X-XSRF-TOKEN')).toBeFalse();
    req.flush({});
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from '../tokens/api-base-url.token';
import { TagsApiService } from './tags-api.service';

describe('TagsApiService', () => {
  let service: TagsApiService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        TagsApiService,
        { provide: API_BASE_URL, useValue: 'https://api.test' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(TagsApiService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('lists tag names', () => {
    const response = [{ name: 'vegan' }, { name: 'quick' }];

    service.listTagNames().subscribe((tags) => {
      expect(tags).toEqual(['vegan', 'quick']);
    });

    const request = httpTestingController.expectOne('https://api.test/tags');
    expect(request.request.method).toBe('GET');
    request.flush(response);
  });
});

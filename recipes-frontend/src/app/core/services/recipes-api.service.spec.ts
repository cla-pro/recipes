import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Recipe, RecipeSearchRequest, UpsertRecipeRequest } from '../models/recipe.model';
import { API_BASE_URL } from '../tokens/api-base-url.token';
import { RecipesApiService } from './recipes-api.service';

describe('RecipesApiService', () => {
  let service: RecipesApiService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        RecipesApiService,
        { provide: API_BASE_URL, useValue: 'https://api.test' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(RecipesApiService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('searches recipes without chunkStart', () => {
    const requestPayload: RecipeSearchRequest = { filter: 'pie', size: 20 };
    const expected: Recipe[] = [{ id: 1, name: 'Apple pie', tags: ['dessert'] }];

    service.searchRecipes(requestPayload).subscribe((recipes) => {
      expect(recipes).toEqual(expected);
    });

    const request = httpTestingController.expectOne((req) => {
      return req.method === 'GET'
        && req.url === 'https://api.test/recipes'
        && req.params.get('filter') === 'pie'
        && req.params.get('size') === '20'
        && req.params.has('chunkStart') === false;
    });
    request.flush(expected);
  });

  it('searches recipes with chunkStart', () => {
    const requestPayload: RecipeSearchRequest = { filter: 'cake', size: 10, chunkStart: 5 };
    const expected: Recipe[] = [{ id: 2, name: 'Carrot cake', tags: ['dessert'] }];

    service.searchRecipes(requestPayload).subscribe((recipes) => {
      expect(recipes).toEqual(expected);
    });

    const request = httpTestingController.expectOne((req) => {
      return req.method === 'GET'
        && req.url === 'https://api.test/recipes'
        && req.params.get('filter') === 'cake'
        && req.params.get('size') === '10'
        && req.params.get('chunkStart') === '5';
    });
    request.flush(expected);
  });

  it('gets a recipe by id', () => {
    const expected: Recipe = { id: 7, name: 'Lasagna', tags: ['italian'] };

    service.getRecipe(7).subscribe((recipe) => {
      expect(recipe).toEqual(expected);
    });

    const request = httpTestingController.expectOne('https://api.test/recipes/7');
    expect(request.request.method).toBe('GET');
    request.flush(expected);
  });

  it('creates a recipe with multipart form data', () => {
    const payload: UpsertRecipeRequest = { name: 'Soup', tags: ['easy'] };
    const file = new File(['content'], 'soup.txt', { type: 'text/plain' });
    const expected: Recipe = { id: 11, name: 'Soup', tags: ['easy'], filename: 'soup.txt' };

    service.createRecipe(payload, file).subscribe((recipe) => {
      expect(recipe).toEqual(expected);
    });

    const request = httpTestingController.expectOne('https://api.test/recipes');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    const body = request.request.body as FormData;
    expect(body.get('recipe')).toBe(JSON.stringify(payload));
    expect(body.get('file')).toBe(file);
    request.flush(expected);
  });

  it('updates a recipe', () => {
    const payload: UpsertRecipeRequest = { id: 9, name: 'Updated soup', tags: ['easy'] };
    const expected: Recipe = { id: 9, name: 'Updated soup', tags: ['easy'] };

    service.updateRecipe(payload).subscribe((recipe) => {
      expect(recipe).toEqual(expected);
    });

    const request = httpTestingController.expectOne('https://api.test/recipes/9');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(payload);
    request.flush(expected);
  });

  it('uploads a recipe file', () => {
    const file = new File(['new-content'], 'recipe.pdf', { type: 'application/pdf' });
    let wasCalled = false;

    service.uploadRecipeFile(4, file).subscribe(() => {
      wasCalled = true;
    });

    const request = httpTestingController.expectOne('https://api.test/recipes/4/file');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    const body = request.request.body as FormData;
    expect(body.get('file')).toBe(file);
    request.flush(null);

    expect(wasCalled).toBe(true);
  });

  it('deletes a recipe', () => {
    let wasCalled = false;

    service.deleteRecipe(12).subscribe(() => {
      wasCalled = true;
    });

    const request = httpTestingController.expectOne('https://api.test/recipes/12');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    expect(wasCalled).toBe(true);
  });

  it('builds recipe file url', () => {
    expect(service.buildRecipeFileUrl(3)).toBe('https://api.test/recipes/file/3');
  });

  it('builds recipe pdf url', () => {
    expect(service.buildRecipePdfUrl(3)).toBe('https://api.test/recipes/pdf/3');
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { Recipe } from '../../core/models/recipe.model';
import { RecipesApiService } from '../../core/services/recipes-api.service';
import { SearchPageComponent } from './search-page.component';

describe('SearchPageComponent', () => {
  function setup(options?: {
    initialQuery?: string | null;
    searchRecipesMock?: ReturnType<typeof vi.fn>;
    searchResults?: Recipe[] | Error;
  }): {
    fixture: ComponentFixture<SearchPageComponent>;
    component: SearchPageComponent;
    recipesApi: {
      searchRecipes: ReturnType<typeof vi.fn>;
    };
    router: {
      navigate: ReturnType<typeof vi.fn>;
    };
    emitQuery: (query: string | null) => void;
  } {
    const initialQuery = options?.initialQuery ?? null;
    const queryParamMap$ = new BehaviorSubject(convertToParamMap({ query: initialQuery }));

    const recipesApi = {
      searchRecipes: options?.searchRecipesMock ?? vi.fn(),
    };
    const router = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    if (!options?.searchRecipesMock) {
      const searchResults = options?.searchResults ?? [];
      if (searchResults instanceof Error) {
        recipesApi.searchRecipes.mockReturnValue(throwError(() => searchResults));
      } else {
        recipesApi.searchRecipes.mockReturnValue(of(searchResults));
      }
    }

    TestBed.configureTestingModule({
      imports: [SearchPageComponent],
      providers: [
        { provide: RecipesApiService, useValue: recipesApi },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { queryParamMap: queryParamMap$.asObservable() } },
      ],
    });

    const fixture = TestBed.createComponent(SearchPageComponent);
    fixture.detectChanges();

    return {
      fixture,
      component: fixture.componentInstance,
      recipesApi,
      router,
      emitQuery: (query: string | null) => {
        queryParamMap$.next(convertToParamMap({ query }));
        fixture.detectChanges();
      },
    };
  }

  it('runs search on init when query param is present', () => {
    const recipes: Recipe[] = [{ id: 10, name: 'Cake', tags: ['dessert'] }];
    const { component, recipesApi } = setup({ initialQuery: 'cake', searchResults: recipes });

    expect(component.queryControl.value).toBe('cake');
    expect(recipesApi.searchRecipes).toHaveBeenCalledWith({
      filter: 'cake',
      size: 50,
      chunkStart: undefined,
    });
    expect(component.recipes()).toEqual(recipes);
    expect(component.message()).toBe('');
    expect(component.loading()).toBe(false);
  });

  it('clears list and message when query param becomes empty', () => {
    const recipes: Recipe[] = [{ id: 10, name: 'Cake', tags: ['dessert'] }];
    const { component, recipesApi, emitQuery } = setup({ initialQuery: 'cake', searchResults: recipes });

    emitQuery(null);

    expect(recipesApi.searchRecipes).toHaveBeenCalledTimes(1);
    expect(component.queryControl.value).toBe('');
    expect(component.recipes()).toEqual([]);
    expect(component.message()).toBe('');
  });

  it('navigates with current query on submit', () => {
    const { component, router } = setup();

    component.queryControl.setValue('soup');
    component.submitSearch();

    expect(router.navigate).toHaveBeenCalledWith(['/search'], {
      queryParams: { query: 'soup' },
    });
  });

  it('navigates with null query when search box is empty', () => {
    const { component, router } = setup();

    component.queryControl.setValue('');
    component.submitSearch();

    expect(router.navigate).toHaveBeenCalledWith(['/search'], {
      queryParams: { query: null },
    });
  });

  it('loads more recipes using chunkStart from last recipe id', () => {
    const firstBatch = Array.from({ length: 50 }, (_, i) => ({
      id: i + 1,
      name: `Recipe ${i + 1}`,
      tags: [],
    }));
    const secondBatch: Recipe[] = [{ id: 51, name: 'Recipe 51', tags: [] }];

    const searchRecipesMock = vi
      .fn()
      .mockReturnValueOnce(of(firstBatch))
      .mockReturnValueOnce(of(secondBatch));
    const { component, recipesApi } = setup({
      initialQuery: 'r',
      searchRecipesMock,
    });

    component.loadMore();

    expect(recipesApi.searchRecipes).toHaveBeenNthCalledWith(1, {
      filter: 'r',
      size: 50,
      chunkStart: undefined,
    });
    expect(recipesApi.searchRecipes).toHaveBeenNthCalledWith(2, {
      filter: 'r',
      size: 50,
      chunkStart: 50,
    });
    expect(component.recipes()).toHaveLength(51);
  });

  it('shows backend error message when search fails', () => {
    const searchRecipesMock = vi
      .fn()
      .mockReturnValue(throwError(() => ({ error: { message: 'Backend unavailable' } })));
    const { component } = setup({
      initialQuery: 'pizza',
      searchRecipesMock,
    });

    expect(component.message()).toBe('Backend unavailable');
    expect(component.loading()).toBe(false);
  });

  it('renders result list and hides message when recipes exist', () => {
    const recipes: Recipe[] = [{ id: 10, name: 'Cake', tags: ['dessert'] }];
    const { fixture } = setup({ initialQuery: 'cake', searchResults: recipes });
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.result-list')).not.toBeNull();
    expect(element.querySelector('.message')).toBeNull();
  });

  it('renders not-found message and hides results when search returns nothing', () => {
    const { fixture } = setup({ initialQuery: 'unknown', searchResults: [] });
    const element = fixture.nativeElement as HTMLElement;
    const message = element.querySelector('.message');

    expect(message).not.toBeNull();
    expect(message?.textContent).toContain('Pas de recette trouvée');
    expect(element.querySelector('.result-list')).toBeNull();
  });
});
